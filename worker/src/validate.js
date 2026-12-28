// Shared state schema validation for both browser (docs/) and Cloudflare Worker (worker/).
// Rejects prototype pollution, oversized objects, and malformed payloads.

export const ALLOWED_TOP_KEYS = new Set([
  'theme',
  'tasks',
  'mastery',
  'quiz',
  'big',
  'mock',
]);

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function hasBadKey(obj) {
  for (const k of Object.keys(obj)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
    if (k.length > 80) return true;
  }
  return false;
}

export function validState(state) {
  if (!isPlainObject(state) || hasBadKey(state)) return false;
  for (const k of Object.keys(state)) {
    if (!ALLOWED_TOP_KEYS.has(k)) return false;
  }

  if (state.theme !== undefined && state.theme !== 'light' && state.theme !== 'dark') {
    return false;
  }

  if (state.tasks !== undefined) {
    if (!isPlainObject(state.tasks) || hasBadKey(state.tasks)) return false;
    const entries = Object.entries(state.tasks);
    if (entries.length > 200) return false;
    for (const [, v] of entries) {
      if (typeof v !== 'boolean') return false;
    }
  }

  if (state.mastery !== undefined) {
    if (!isPlainObject(state.mastery) || hasBadKey(state.mastery)) return false;
    const entries = Object.entries(state.mastery);
    if (entries.length > 200) return false;
    for (const [, v] of entries) {
      if (v !== 0 && v !== 1 && v !== 2) return false;
    }
  }

  if (state.quiz !== undefined) {
    if (!isPlainObject(state.quiz) || hasBadKey(state.quiz)) return false;
    const entries = Object.entries(state.quiz);
    if (entries.length > 600) return false;
    for (const [, rec] of entries) {
      if (!isPlainObject(rec) || hasBadKey(rec)) return false;
      if (rec.ans !== undefined && (typeof rec.ans !== 'string' || rec.ans.length > 1200)) return false;
      if (rec.ok !== undefined && rec.ok !== null && typeof rec.ok !== 'boolean') return false;
      if (rec.wrong !== undefined && typeof rec.wrong !== 'boolean') return false;
      if (rec.tries !== undefined && (!Number.isInteger(rec.tries) || rec.tries < 0 || rec.tries > 9999)) return false;
      if (rec.ts !== undefined && (!Number.isFinite(rec.ts) || rec.ts < 0)) return false;
    }
  }

  if (state.big !== undefined) {
    if (!isPlainObject(state.big) || hasBadKey(state.big)) return false;
    const entries = Object.entries(state.big);
    if (entries.length > 100) return false;
    for (const [, rec] of entries) {
      if (!isPlainObject(rec) || hasBadKey(rec)) return false;
      if (rec.done !== undefined && typeof rec.done !== 'boolean') return false;
      if (rec.note !== undefined && (typeof rec.note !== 'string' || rec.note.length > 2000)) return false;
      if (rec.steps !== undefined) {
        if (!isPlainObject(rec.steps) || hasBadKey(rec.steps)) return false;
        for (const [, sv] of Object.entries(rec.steps)) {
          if (typeof sv !== 'boolean') return false;
        }
      }
    }
  }

  if (state.mock !== undefined) {
    if (!isPlainObject(state.mock) || hasBadKey(state.mock)) return false;
    for (const [k, rec] of Object.entries(state.mock)) {
      if (k !== 'A' && k !== 'B') return false;
      if (!isPlainObject(rec) || hasBadKey(rec)) return false;
      if (rec.started !== undefined && (!Number.isFinite(rec.started) || rec.started < 0)) return false;
      if (rec.end !== undefined && (!Number.isFinite(rec.end) || rec.end < 0)) return false;
      if (rec.done !== undefined && typeof rec.done !== 'boolean') return false;
      if (rec.scores !== undefined) {
        if (!isPlainObject(rec.scores) || hasBadKey(rec.scores)) return false;
        for (const [, sv] of Object.entries(rec.scores)) {
          if (typeof sv !== 'number' || !Number.isFinite(sv) || sv < 0 || sv > 100) return false;
        }
      }
      if (rec.ans !== undefined) {
        if (!isPlainObject(rec.ans) || hasBadKey(rec.ans)) return false;
        for (const [, av] of Object.entries(rec.ans)) {
          if (typeof av !== 'string' || av.length > 1500) return false;
        }
      }
    }
  }

  return true;
}
