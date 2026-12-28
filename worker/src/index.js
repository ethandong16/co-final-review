// Cloudflare Worker + D1 multi-user isolated progress sync backend for CO Final Review.
// - Invite-only onboarding: 12-char single/limited-use invite codes managed by admin
// - Per-user isolation: 24-char personal sync code (only SHA-256 stored in D1)
// - Optimistic locking (version + 409 conflict payload for client 3-way merge)
// - Strict CORS allowlist for GitHub Pages + localhost development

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
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-Study, X-Sync-Code, X-Admin-Secret';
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

function randomCode(len) {
  return Array.from(crypto.getRandomValues(new Uint8Array(len)), (b) => ALPHABET[b & 31]).join('');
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

function validSyncCode(code) {
  return code.length === 24 && Array.from(code).every((c) => ALPHABET.includes(c));
}

function validInviteCode(code) {
  return code.length === 12 && Array.from(code).every((c) => ALPHABET.includes(c));
}

function cleanText(raw, maxLen) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

async function fingerprint(code) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', UTF8.encode(code)));
  return btoa(String.fromCharCode(...hash));
}

function progressRow(row) {
  return {
    id: row.id,
    role: row.role || 'member',
    label: row.label || '',
    version: row.version,
    state: JSON.parse(row.payload || '{}'),
  };
}

function inviteRow(row) {
  return {
    id: row.id,
    code: prettyCode(row.code),
    note: row.note || '',
    maxUses: row.max_uses,
    usedCount: row.used_count,
    revoked: Boolean(row.revoked),
    expiresAt: row.expires_at || null,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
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
  db.prepare('SELECT id, role, label, version, payload FROM profiles WHERE digest = ?').bind(hash).first();

async function requireAdmin(request, env, db) {
  // Optional fallback via env.ADMIN_SECRET for CLI/automation
  const adminSecret = request.headers.get('X-Admin-Secret');
  if (env.ADMIN_SECRET && adminSecret && adminSecret === env.ADMIN_SECRET) {
    return { id: 'admin-secret', role: 'admin', label: 'Admin' };
  }
  const secret = normalizeCode(request.headers.get('X-Sync-Code'));
  if (!validSyncCode(secret)) return null;
  const row = await db
    .prepare('SELECT id, role, label FROM profiles WHERE digest = ?')
    .bind(await fingerprint(secret))
    .first();
  if (!row || row.role !== 'admin') return null;
  return row;
}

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
      return json({ ok: true, service: 'co-review-sync', inviteOnly: true }, 200, corsOrigin);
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
      // Legacy open creation is now disabled in favor of invite-only onboarding
      if (action === 'create') {
        return err(403, '本站已开启邀请制，请凭邀请码或邀请链接注册专属空间。', corsOrigin);
      }

      // 1. Redeem an invite code to create a brand-new isolated user profile
      if (action === 'redeem') {
        const inviteCode = normalizeCode(body.inviteCode || body.invite);
        if (!validInviteCode(inviteCode)) {
          return err(400, '邀请码格式不正确（应为 12 位字母数字）。', corsOrigin);
        }

        const existing = await db
          .prepare('SELECT id, note, max_uses, used_count, revoked, expires_at FROM invites WHERE code = ?')
          .bind(inviteCode)
          .first();
        if (!existing) {
          return err(404, '邀请码不存在，请检查是否抄错或向管理员索取新链接。', corsOrigin);
        }
        if (existing.revoked) {
          return err(403, '该邀请码已被管理员吊销。', corsOrigin);
        }
        const now = Math.floor(Date.now() / 1000);
        if (existing.expires_at && existing.expires_at <= now) {
          return err(403, '该邀请码已过期，请联系管理员重新生成。', corsOrigin);
        }
        if (existing.used_count >= existing.max_uses) {
          return err(403, '该邀请码使用次数已达上限。', corsOrigin);
        }

        // Atomically consume one slot
        const claimed = await db
          .prepare(
            `UPDATE invites
             SET used_count = used_count + 1
             WHERE id = ?
               AND revoked = 0
               AND used_count < max_uses
               AND (expires_at IS NULL OR expires_at > unixepoch())
             RETURNING id, note`
          )
          .bind(existing.id)
          .first();
        if (!claimed) {
          return err(409, '该邀请码刚刚已被用完或失效，请向管理员索取新邀请码。', corsOrigin);
        }

        const label = cleanText(body.label, 24) || cleanText(claimed.note, 24);
        const secret = randomCode(24);
        const id = crypto.randomUUID();
        const hash = await fingerprint(secret);
        try {
          await db
            .prepare(
              'INSERT INTO profiles (id, digest, role, label, invite_id, version, payload) VALUES (?, ?, ?, ?, ?, 0, ?)'
            )
            .bind(id, hash, 'member', label, claimed.id, '{}')
            .run();
        } catch (insertErr) {
          // Best-effort rollback of invite usage count
          await db
            .prepare('UPDATE invites SET used_count = MAX(0, used_count - 1) WHERE id = ?')
            .bind(claimed.id)
            .run();
          throw insertErr;
        }

        return json(
          {
            id,
            code: prettyCode(secret),
            role: 'member',
            label,
            version: 0,
            state: {},
          },
          201,
          corsOrigin
        );
      }

      // 2. Login on any device with 24-char personal sync code
      if (action === 'login') {
        const secret = normalizeCode(body.code);
        if (!validSyncCode(secret)) {
          return err(401, '同步码格式不正确（应为 24 位字母数字）。', corsOrigin);
        }
        const row = await findUser(db, await fingerprint(secret));
        if (!row) {
          return err(401, '未找到该同步码对应的云端档案，请检查是否抄错。', corsOrigin);
        }
        return json({ ...progressRow(row), code: prettyCode(secret) }, 200, corsOrigin);
      }

      // 3. Admin invite & member management endpoints
      if (action.startsWith('admin/')) {
        const admin = await requireAdmin(request, env, db);
        if (!admin) {
          return err(403, '仅管理员可操作邀请管理。', corsOrigin);
        }

        if (action === 'admin/invites/list') {
          const invRes = await db
            .prepare(
              'SELECT id, code, note, max_uses, used_count, revoked, expires_at, created_by, created_at FROM invites ORDER BY created_at DESC LIMIT 200'
            )
            .all();
          const profRes = await db
            .prepare(
              'SELECT id, role, label, invite_id, version, created, updated FROM profiles ORDER BY updated DESC LIMIT 200'
            )
            .all();
          return json(
            {
              invites: (invRes.results || []).map(inviteRow),
              profiles: (profRes.results || []).map((p) => ({
                id: p.id,
                role: p.role || 'member',
                label: p.label || '',
                inviteId: p.invite_id || null,
                version: p.version,
                created: p.created,
                updated: p.updated,
              })),
            },
            200,
            corsOrigin
          );
        }

        if (action === 'admin/invites/create') {
          const note = cleanText(body.note, 40);
          const maxUses = body.maxUses === undefined ? 1 : Number(body.maxUses);
          if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 100) {
            return err(400, '可用次数须为 1 ~ 100 之间的整数。', corsOrigin);
          }
          let expiresAt = null;
          if (body.expiresInDays !== undefined && body.expiresInDays !== null && body.expiresInDays !== '') {
            const days = Number(body.expiresInDays);
            if (!Number.isFinite(days) || days <= 0 || days > 365) {
              return err(400, '有效期须为 1 ~ 365 天。', corsOrigin);
            }
            expiresAt = Math.floor(Date.now() / 1000) + Math.round(days * 86400);
          }
          const id = crypto.randomUUID();
          const code = randomCode(12);
          const createdAt = Math.floor(Date.now() / 1000);
          await db
            .prepare(
              'INSERT INTO invites (id, code, note, max_uses, used_count, revoked, expires_at, created_by, created_at) VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?)'
            )
            .bind(id, code, note, maxUses, expiresAt, admin.id, createdAt)
            .run();
          return json(
            {
              invite: inviteRow({
                id,
                code,
                note,
                max_uses: maxUses,
                used_count: 0,
                revoked: 0,
                expires_at: expiresAt,
                created_by: admin.id,
                created_at: createdAt,
              }),
            },
            201,
            corsOrigin
          );
        }

        if (action === 'admin/invites/revoke') {
          const id = typeof body.id === 'string' ? body.id.trim() : '';
          if (!id) return err(400, '缺少邀请码 ID。', corsOrigin);
          const updated = await db
            .prepare('UPDATE invites SET revoked = 1 WHERE id = ? RETURNING id')
            .bind(id)
            .first();
          if (!updated) return err(404, '未找到该邀请码。', corsOrigin);
          return json({ ok: true, id }, 200, corsOrigin);
        }

        if (action === 'admin/profiles/delete') {
          const id = typeof body.id === 'string' ? body.id.trim() : '';
          if (!id) return err(400, '缺少成员档案 ID。', corsOrigin);
          const target = await db.prepare('SELECT id, role FROM profiles WHERE id = ?').bind(id).first();
          if (!target) return err(404, '未找到该成员档案。', corsOrigin);
          if (target.role === 'admin' || target.id === admin.id) {
            return err(403, '不能删除管理员档案。', corsOrigin);
          }
          await db.prepare('DELETE FROM profiles WHERE id = ?').bind(id).run();
          return json({ ok: true, id }, 200, corsOrigin);
        }

        return err(404, '未知管理接口。', corsOrigin);
      }

      // 4. Authenticated user actions: pull / push / profile/label
      const secret = normalizeCode(request.headers.get('X-Sync-Code') || body.code);
      if (!validSyncCode(secret)) {
        return err(401, '同步码无效或未登录，请重新登录。', corsOrigin);
      }
      const hash = await fingerprint(secret);

      if (action === 'profile/label') {
        const label = cleanText(body.label, 24);
        const saved = await db
          .prepare('UPDATE profiles SET label = ?, updated = unixepoch() WHERE digest = ? RETURNING id, label')
          .bind(label, hash)
          .first();
        if (!saved) return err(401, '云端档案不存在，请重新登录。', corsOrigin);
        return json({ ok: true, label: saved.label }, 200, corsOrigin);
      }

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
            'SELECT id, role, label, version, CASE WHEN version = ? THEN NULL ELSE payload END AS payload FROM profiles WHERE digest = ?'
          )
          .bind(knownVersion, hash)
          .first();
        if (!row) return err(401, '云端档案不存在，请重新登录。', corsOrigin);
        if (typeof body.id === 'string' && body.id && row.id !== body.id) {
          return err(403, '档案标识不匹配，请重新登录。', corsOrigin);
        }
        if (row.payload === null) {
          return json({ id: row.id, role: row.role || 'member', label: row.label || '', version: row.version }, 200, corsOrigin);
        }
        return json(progressRow(row), 200, corsOrigin);
      }

      return err(404, '未知接口。', corsOrigin);
    } catch (e) {
      return err(503, '暂时连不上云端数据库，本地进度已暂存，稍后自动重试。', corsOrigin);
    }
  },
};
