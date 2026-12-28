// Multi-user Isolated Cloud Sync Engine (GitHub Pages frontend <-> Cloudflare Worker + D1)
// - Invite-only onboarding via 12-char invite code / invite link
// - Per-user localStorage isolation (co_review_2026_state_<id>) + D1 SHA-256 digest isolation
// - Optimistic locking + 409 Conflict field-level 3-Way Merge, 550ms debounce, 20s polling
// - Admin invite & member management APIs
window.CO_SYNC = (function () {
  const DEFAULT_PROD_API = 'https://co-review-sync.yimingdong16.workers.dev';
  const LEGACY_STORAGE_KEY = 'co_review_2026_state';
  const STATE_PREFIX = 'co_review_2026_state_';
  const AUTH_KEY = 'co_review_2026_auth';
  const PENDING_PREFIX = 'co_review_2026_pending_';
  const ALLOWED_TOP = new Set(['theme', 'tasks', 'mastery', 'quiz', 'big', 'mock']);

  function getApiBase() {
    const qp = new URLSearchParams(location.search).get('api');
    if (qp) return qp.replace(/\/+$/, '');
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
      return localStorage.getItem('co_review_dev_api') || 'http://127.0.0.1:8787';
    }
    return DEFAULT_PROD_API;
  }

  function buildInviteUrl(code) {
    const u = new URL(location.href);
    u.hash = '';
    u.search = '';
    u.searchParams.set('invite', code);
    return u.toString();
  }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const isDict = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const blank = () => ({ theme: 'light', tasks: {}, mastery: {}, quiz: {}, big: {}, mock: {} });
  const full = (s) => ({ ...blank(), ...(isDict(s) ? s : {}) });
  const nowHm = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

  function validState(s) {
    if (!isDict(s)) return false;
    for (const k of Object.keys(s)) {
      if (!ALLOWED_TOP.has(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
    }
    return true;
  }

  // 3-Way Field-Level Merge with mock restart guard
  function merge(baseVal, localVal, remoteVal, path = '') {
    if (same(localVal, baseVal)) return remoteVal;
    if (same(remoteVal, baseVal) || same(localVal, remoteVal)) return localVal;
    if (isDict(localVal) && isDict(remoteVal)) {
      if (/^mock\.[AB]$/.test(path) && localVal.end !== remoteVal.end) {
        if (baseVal && baseVal.end === localVal.end) return remoteVal;
        if (baseVal && baseVal.end === remoteVal.end) return localVal;
        return (localVal.end || 0) >= (remoteVal.end || 0) ? localVal : remoteVal;
      }
      const out = {};
      for (const key of new Set([...Object.keys(remoteVal), ...Object.keys(localVal)])) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        const merged = merge(baseVal ? baseVal[key] : undefined, localVal[key], remoteVal[key], path ? path + '.' + key : key);
        if (merged !== undefined) out[key] = merged;
      }
      return out;
    }
    return localVal;
  }

  let auth = null; // { id, code, role, label }
  let state = blank();
  let base = blank();
  let version = 0;
  let timer = null;
  let flight = null;
  let touched = 0;
  let checkedAt = nowHm();
  let netError = '';
  let onRemoteChange = () => {};
  let onAuthChange = () => {};

  const stateKey = (id) => STATE_PREFIX + id;
  const pendingKey = (id) => PENDING_PREFIX + id;

  function saveAuth(nextAuth) {
    auth = nextAuth;
    try {
      if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
      else localStorage.removeItem(AUTH_KEY);
    } catch {}
  }

  function loadLocal() {
    state = blank();
    base = blank();
    version = 0;
    try {
      const a = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      if (a && a.id && a.code) {
        auth = { id: a.id, code: a.code, role: a.role || 'member', label: a.label || '' };
      } else {
        auth = null;
      }
    } catch {
      auth = null;
    }
    if (!auth) return;

    // One-time migration from legacy global key into this user's isolated namespace
    try {
      if (!localStorage.getItem(stateKey(auth.id))) {
        const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          const parsed = JSON.parse(legacy);
          if (validState(parsed)) {
            localStorage.setItem(stateKey(auth.id), JSON.stringify(full(parsed)));
          }
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
      }
    } catch {}

    try {
      const s = JSON.parse(localStorage.getItem(stateKey(auth.id)) || 'null');
      if (validState(s)) state = full(clone(s));
    } catch {}

    try {
      const pend = JSON.parse(localStorage.getItem(pendingKey(auth.id)) || 'null');
      if (pend && validState(pend.base) && validState(pend.state)) {
        base = full(clone(pend.base));
        state = full(clone(pend.state));
        version = Number.isInteger(pend.version) ? pend.version : 0;
        return;
      }
    } catch {}
    base = clone(state);
  }

  function persistLocal() {
    if (!auth) return;
    try {
      localStorage.setItem(stateKey(auth.id), JSON.stringify(state));
      if (dirty()) {
        localStorage.setItem(pendingKey(auth.id), JSON.stringify({ base, state, version }));
      } else {
        localStorage.removeItem(pendingKey(auth.id));
      }
    } catch {}
  }

  const dirty = () => !same(state, base);
  const visible = () => document.visibilityState === 'visible';

  function updateCloudUI() {
    const btn = document.getElementById('cloudBtn');
    const lbl = document.getElementById('cloudLabel');
    const dlgStatus = document.getElementById('syncStatusText');
    if (!btn || !lbl) return;
    if (!auth) {
      btn.dataset.state = 'local';
      lbl.textContent = '未登录';
      if (dlgStatus) dlgStatus.textContent = '尚未登录专属空间';
      return;
    }
    const who = auth.label ? `${auth.label}` : `档案 ${auth.id.slice(0, 4).toUpperCase()}`;
    const roleTag = auth.role === 'admin' ? ' · 管理员' : '';
    if (netError) {
      btn.dataset.state = 'bad';
      lbl.textContent = dirty() ? '待同步' : '离线';
      if (dlgStatus) dlgStatus.textContent = netError;
    } else if (dirty()) {
      btn.dataset.state = 'syncing';
      lbl.textContent = '保存中';
      if (dlgStatus) dlgStatus.textContent = `${who}${roleTag} · 正在同步到 Cloudflare D1…`;
    } else {
      btn.dataset.state = 'ok';
      lbl.textContent = auth.label ? auth.label.slice(0, 6) : '已同步';
      if (dlgStatus) dlgStatus.textContent = `${who}${roleTag} · 已与云端隔离同步（v${version} · ${checkedAt}）`;
    }
  }

  async function api(action, payload = {}, keepalive = false) {
    const headers = { 'Content-Type': 'application/json', 'X-Study': '1' };
    if (auth && auth.code) headers['X-Sync-Code'] = auth.code;
    const body = JSON.stringify(payload);
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(`${getApiBase()}/api/${action}`, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        headers,
        body,
        keepalive: keepalive && new Blob([body]).size < 60000,
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && action === 'push' && data.id) {
        return { ...data, conflict: true };
      }
      if (!res.ok) {
        const err = new Error(data.error || `云端请求失败 (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(to);
    }
  }

  function scheduleSync(ms = 550) {
    clearTimeout(timer);
    if (!auth) return;
    timer = setTimeout(() => syncNow(false), ms);
  }

  async function exchange(keepalive) {
    if (!auth) return false;
    const send = dirty();
    const snapshot = send ? clone(state) : null;
    touched = 0;
    try {
      const reply = await api(
        send ? 'push' : 'pull',
        send ? { id: auth.id, version, state: snapshot } : { id: auth.id, version },
        keepalive
      );
      // Keep role / label fresh from server
      if (reply.role && (reply.role !== auth.role || (reply.label !== undefined && reply.label !== auth.label))) {
        saveAuth({
          ...auth,
          role: reply.role,
          label: reply.label !== undefined ? reply.label : auth.label,
        });
      }
      if (reply.state) {
        if (!validState(reply.state)) throw new Error('云端数据格式异常，请先导出本地备份。');
        const old = clone(state);
        const remote = full(reply.state);
        state = full(clone(merge(base, old, remote)));
        base = clone(remote);
        version = reply.version;
        persistLocal();
        if (!same(old, state)) onRemoteChange(old, state);
      } else {
        if (send) base = snapshot;
        if (Number.isInteger(reply.version)) version = reply.version;
        persistLocal();
      }
      checkedAt = nowHm();
      netError = '';
      updateCloudUI();
      if (dirty()) scheduleSync(reply.conflict ? 120 : 400);
      return true;
    } catch (e) {
      if (e.status === 401) {
        const msg = e.message || '登录状态已失效，请重新输入同步码。';
        clearTimeout(timer);
        if (auth) localStorage.removeItem(pendingKey(auth.id));
        saveAuth(null);
        state = blank();
        base = blank();
        version = 0;
        netError = '';
        updateCloudUI();
        onAuthChange(null, msg);
        return false;
      }
      netError =
        e.name === 'AbortError' || e instanceof TypeError
          ? dirty()
            ? '网络不可达，进度已暂存本机，恢复联网自动补传。'
            : '暂时连不上云端，本机进度不受影响。'
          : e.message;
      updateCloudUI();
      if (dirty() && visible()) scheduleSync(10000);
      return false;
    }
  }

  function syncNow(keepalive = false) {
    clearTimeout(timer);
    if (!auth) return Promise.resolve(false);
    if (!flight) flight = exchange(keepalive).finally(() => (flight = null));
    return flight;
  }

  async function flush() {
    for (let i = 0; i < 5; i++) {
      if (!(await syncNow(false))) return false;
      if (!dirty()) return true;
    }
    return false;
  }

  function touch() {
    persistLocal();
    updateCloudUI();
    if (auth && dirty()) {
      if (!touched) touched = Date.now();
      scheduleSync(Math.max(0, Math.min(550, 3000 - (Date.now() - touched))));
    }
  }

  async function redeemInvite(inviteCode, label = '') {
    const res = await api('redeem', { inviteCode, label });
    const nextAuth = {
      id: res.id,
      code: res.code,
      role: res.role || 'member',
      label: res.label || '',
    };
    saveAuth(nextAuth);
    state = full(res.state || {});
    base = clone(state);
    version = res.version || 0;
    checkedAt = nowHm();
    netError = '';
    persistLocal();
    updateCloudUI();
    onAuthChange(nextAuth);
    return nextAuth;
  }

  async function loginWithCode(rawCode) {
    const res = await api('login', { code: rawCode });
    const nextAuth = {
      id: res.id,
      code: res.code,
      role: res.role || 'member',
      label: res.label || '',
    };
    saveAuth(nextAuth);
    const remote = full(res.state);
    // Strict per-user isolation: ONLY merge pending cache belonging to THIS exact user id
    let nextState = clone(remote);
    try {
      const pend = JSON.parse(localStorage.getItem(pendingKey(nextAuth.id)) || 'null');
      if (pend && validState(pend.base) && validState(pend.state)) {
        nextState = full(clone(merge(full(pend.base), full(pend.state), remote)));
      }
    } catch {}
    base = clone(remote);
    state = nextState;
    version = res.version || 0;
    checkedAt = nowHm();
    netError = '';
    persistLocal();
    updateCloudUI();
    if (dirty()) await flush();
    onAuthChange(nextAuth);
    return nextAuth;
  }

  async function disconnect() {
    clearTimeout(timer);
    if (auth && dirty()) await flush();
    if (auth) localStorage.removeItem(pendingKey(auth.id));
    saveAuth(null);
    state = blank();
    base = blank();
    version = 0;
    netError = '';
    updateCloudUI();
    onAuthChange(null);
  }

  async function updateLabel(label) {
    if (!auth) throw new Error('未登录。');
    const res = await api('profile/label', { label });
    saveAuth({ ...auth, label: res.label || '' });
    updateCloudUI();
    return auth;
  }

  async function listInvites() {
    return api('admin/invites/list', {});
  }

  async function createInvite({ note = '', maxUses = 1, expiresInDays = null } = {}) {
    return api('admin/invites/create', { note, maxUses, expiresInDays });
  }

  async function revokeInvite(id) {
    return api('admin/invites/revoke', { id });
  }

  async function deleteProfile(id) {
    return api('admin/profiles/delete', { id });
  }

  function exportBackup() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: 'co-final-review',
            profileId: auth ? auth.id : null,
            label: auth ? auth.label : '',
            exportedAt: new Date().toISOString(),
            state,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `co-review-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function importBackup(text) {
    const parsed = JSON.parse(text);
    const incoming = parsed && parsed.state ? parsed.state : parsed;
    if (!validState(incoming)) throw new Error('备份文件格式不匹配。');
    const old = clone(state);
    state = full(incoming);
    touch();
    onRemoteChange(old, state);
  }

  function init(remoteCb, authCb) {
    onRemoteChange = remoteCb || (() => {});
    onAuthChange = authCb || (() => {});
    loadLocal();
    updateCloudUI();
    if (auth) {
      setTimeout(() => syncNow(false), 150);
    }
    window.addEventListener('online', () => syncNow(false));
    window.addEventListener('offline', () => {
      if (auth) {
        netError = '已离线，改动暂存本机，联网后自动补传。';
        updateCloudUI();
      }
    });
    window.addEventListener('focus', () => {
      if (visible() && auth) syncNow(false);
    });
    window.addEventListener('pagehide', () => {
      if (auth && dirty()) syncNow(true);
    });
    document.addEventListener('visibilitychange', () => {
      if (auth && (visible() || dirty())) syncNow(!visible());
    });
    setInterval(() => {
      if (auth && visible() && navigator.onLine) syncNow(false);
    }, 20000);
  }

  return {
    init,
    getState: () => state,
    getAuth: () => auth,
    isAdmin: () => Boolean(auth && auth.role === 'admin'),
    getVersion: () => version,
    getApiBase,
    buildInviteUrl,
    touch,
    flush,
    syncNow,
    redeemInvite,
    loginWithCode,
    disconnect,
    updateLabel,
    listInvites,
    createInvite,
    revokeInvite,
    deleteProfile,
    exportBackup,
    importBackup,
    updateCloudUI,
    merge,
  };
})();
