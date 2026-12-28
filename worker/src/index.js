// Cloudflare Worker + D1 multi-device progress sync backend for CO Final Review.
// Adapted from nihongo-2327: 24-char sync code (only SHA-256 stored in D1),
// optimistic locking (version + 409 conflict payload for client 3-way merge),
// strict CORS allowlist for GitHub Pages + localhost development.

import { validState } from './validate.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const UTF8 = new TextEncoder();
const MAX_BYTES = 256 * 1024;

function allowedOrigin(origin, env) {
  if (!origin) return null;
  const configured = (env.ALLOWED_ORIGINS || 'https://ethandong16.github.io')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (configured.includes(origin)) return origin;
  if (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return origin;
  return null;
}

function baseHeaders(corsOrigin) {
  const h = {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin',
  };
  if (corsOrigin) {
    h['Access-Control-Allow-Origin'] = corsOrigin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-Study, X-Sync-Code';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

function json(body, status, corsOrigin) {
  return Response.json(body, { status, headers: baseHeaders(corsOrigin) });
}

function err(status, message, corsOrigin) {
  return json({ error: message }, status, corsOrigin);
}

function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => ALPHABET[b & 31]).join('');
}

function prettyCode(code) {
  return code.match(/.{4}/g).join('-');
}

function normalizeCode(raw) {
  return String(raw || '')
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[-\s]/g, '');
}

function validCode(code) {
  return code.length === 24 && Array.from(code).every((c) => ALPHABET.includes(c));
}

async function fingerprint(code) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', UTF8.encode(code)));
  return btoa(String.fromCharCode(...hash));
}

function progressRow(row) {
  return { id: row.id, version: row.version, state: JSON.parse(row.payload || '{}') };
}

async function parseBody(request) {
  const contentLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return {};
  const decoder = new TextDecoder();
  let txt = '';
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    txt += decoder.decode(value, { stream: true });
  }
  const full = txt + decoder.decode();
  if (!full.trim()) return {};
  try {
    return JSON.parse(full);
  } catch {
    return false;
  }
}

const findUser = (db, hash) =>
  db.prepare('SELECT id, version, payload FROM profiles WHERE digest = ?').bind(hash).first();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const corsOrigin = allowedOrigin(origin, env);

    if (request.method === 'OPTIONS') {
      if (!corsOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: baseHeaders(corsOrigin) });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'co-review-sync' }, 200, corsOrigin);
    }

    if (!url.pathname.startsWith('/api/')) {
      return err(404, '未找到接口。', corsOrigin);
    }

    if (request.method !== 'POST') {
      return err(405, '仅支持 POST。', corsOrigin);
    }

    if (origin && !corsOrigin) {
      return err(403, '不允许的来源域名。', null);
    }

    if (
      request.headers.get('X-Study') !== '1' ||
      request.headers.get('Content-Type')?.split(';')[0]?.trim() !== 'application/json'
    ) {
      return err(403, '请从复习作战站内发起同步请求。', corsOrigin);
    }

    const action = url.pathname.slice(5);
    const body = await parseBody(request);
    if (body === null) return err(413, '进度数据超过 256 KiB，请先导出备份。', corsOrigin);
    if (body === false || typeof body !== 'object' || Array.isArray(body)) {
      return err(400, '请求 JSON 格式有误。', corsOrigin);
    }

    const db = env.DB;

    try {
      // 1. One-click profile creation (no invite barrier, per user preference)
      if (action === 'create') {
        const initialState = body.state !== undefined ? body.state : {};
        if (!validState(initialState)) {
          return err(400, '初始进度格式无效。', corsOrigin);
        }
        const secret = newCode();
        const id = crypto.randomUUID();
        const hash = await fingerprint(secret);
        await db
          .prepare('INSERT INTO profiles (id, digest, version, payload) VALUES (?, ?, 0, ?)')
          .bind(id, hash, JSON.stringify(initialState))
          .run();
        return json({ id, code: prettyCode(secret), version: 0, state: initialState }, 201, corsOrigin);
      }

      // 2. Login on another device with 24-char personal sync code
      if (action === 'login') {
        const secret = normalizeCode(body.code);
        if (!validCode(secret)) {
          return err(401, '同步码格式不正确（应为 24 位字母数字）。', corsOrigin);
        }
        const row = await findUser(db, await fingerprint(secret));
        if (!row) {
          return err(401, '未找到该同步码对应的云端档案，请检查是否抄错。', corsOrigin);
        }
        return json({ ...progressRow(row), code: prettyCode(secret) }, 200, corsOrigin);
      }

      // 3. Authenticated actions: pull / push
      const secret = normalizeCode(request.headers.get('X-Sync-Code') || body.code);
      if (!validCode(secret)) {
        return err(401, '同步码无效或未登录，请重新绑定同步码。', corsOrigin);
      }
      const hash = await fingerprint(secret);

      if (action === 'push') {
        if (
          !Number.isSafeInteger(body.version) ||
          body.version < 0 ||
          typeof body.id !== 'string' ||
          !validState(body.state)
        ) {
          return err(400, '进度格式有误，请先本地导出备份。', corsOrigin);
        }
        const saved = await db
          .prepare(
            'UPDATE profiles SET payload = ?, version = version + 1, updated = unixepoch() WHERE digest = ? AND id = ? AND version = ? RETURNING version'
          )
          .bind(JSON.stringify(body.state), hash, body.id, body.version)
          .first();
        if (saved) return json({ version: saved.version }, 200, corsOrigin);

        const row = await findUser(db, hash);
        if (!row) return err(401, '云端档案不存在，请重新登录。', corsOrigin);
        if (row.id !== body.id) return err(403, '当前同步码对应的档案已变化，请刷新页面。', corsOrigin);
        // Optimistic lock conflict -> return server snapshot for client 3-way merge
        return json(progressRow(row), 409, corsOrigin);
      }

      if (action === 'pull') {
        const knownVersion = Number.isSafeInteger(body.version) ? body.version : -1;
        const row = await db
          .prepare(
            'SELECT id, version, CASE WHEN version = ? THEN NULL ELSE payload END AS payload FROM profiles WHERE digest = ?'
          )
          .bind(knownVersion, hash)
          .first();
        if (!row) return err(401, '云端档案不存在，请重新登录。', corsOrigin);
        if (typeof body.id === 'string' && body.id && row.id !== body.id) {
          return err(403, '档案标识不匹配，请重新登录。', corsOrigin);
        }
        if (row.payload === null) return json({ version: row.version }, 200, corsOrigin);
        return json(progressRow(row), 200, corsOrigin);
      }

      return err(404, '未知接口。', corsOrigin);
    } catch (e) {
      return err(503, '暂时连不上云端数据库，本地进度已暂存，稍后自动重试。', corsOrigin);
    }
  },
};
