// Multi-device Cloud Sync Engine (GitHub Pages frontend <-> Cloudflare Worker + D1)
// Faithfully follows nihongo-2327: 24-char personal sync code (SHA-256 stored in D1),
// optimistic locking + 409 Conflict field-level 3-Way Merge, 550ms debounce, 20s polling,
// offline pending cache, and JSON backup import/export.
window.CO_SYNC = (function () {
  // Default production Cloudflare Worker API (updated on deployment; auto-switches to local wrangler on localhost)
  const DEFAULT_PROD_API = 'https://co-review-sync.yimingdong16.workers.dev';
  const STORAGE_KEY = 'co_review_2026_state';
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

  // Exact nihongo-2327 3-Way Field-Level Merge with mock restart guard
  function merge(baseVal, localVal, remoteVal, path = '') {
    if (same(localVal, baseVal)) return remoteVal;
    if (same(remoteVal, baseVal) || same(localVal, remoteVal)) return localVal;
    if (isDict(localVal) && isDict(remoteVal)) {
      // Restarting a timed mock paper must never resurrect answers from an earlier attempt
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

  let auth = null; // { id, code }
  let state = blank();
  let base = blank();
  let version = 0;
  let timer = null;
  let flight = null;
  let touched = 0;
  let checkedAt = nowHm();
  let netError = '';
  let onRemoteChange = () => {};

  function loadLocal() {
    try {
      const a = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      if (a && a.id && a.code) auth = a;
    } catch {}
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (validState(s)) state = full(clone(s));
    } catch {}
    if (auth) {
      try {
        const pend = JSON.parse(localStorage.getItem(PENDING_PREFIX + auth.id) || 'null');
        if (pend && validState(pend.base) && validState(pend.state)) {
          base = full(clone(pend.base));
          state = full(clone(pend.state));
          version = Number.isInteger(pend.version) ? pend.version : 0;
          return;
        }
      } catch {}
    }
    base = clone(state);
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (auth) {
        if (dirty()) {
          localStorage.setItem(PENDING_PREFIX + auth.id, JSON.stringify({ base, state, version }));
        } else {
          localStorage.removeItem(PENDING_PREFIX + auth.id);
        }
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
      lbl.textContent = '云同步';
      if (dlgStatus) dlgStatus.textContent = '当前仅保存在本机浏览器（点击下方一键开启跨端云同步）';
      return;
    }
    if (netError) {
      btn.dataset.state = 'bad';
      lbl.textContent = dirty() ? '待同步' : '离线';
      if (dlgStatus) dlgStatus.textContent = netError;
    } else if (dirty()) {
      btn.dataset.state = 'syncing';
      lbl.textContent = '保存中';
      if (dlgStatus) dlgStatus.textContent = '正在将本次改动同步到 Cloudflare D1…';
    } else {
      btn.dataset.state = 'ok';
      lbl.textContent = '已同步';
      if (dlgStatus) dlgStatus.textContent = `已与云端同步（v${version} · ${checkedAt}）`;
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
        throw new Error(data.error || `云端同步失败 (${res.status})`);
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

  async function createProfile() {
    const res = await api('create', { state: clone(state) });
    auth = { id: res.id, code: res.code };
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    version = res.version || 0;
    base = clone(state);
    checkedAt = nowHm();
    netError = '';
    persistLocal();
    updateCloudUI();
    return auth;
  }

  async function loginWithCode(rawCode) {
    const res = await api('login', { code: rawCode });
    auth = { id: res.id, code: res.code };
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    const remote = full(res.state);
    // Merge any unsynced local work done before login into the remote profile!
    const old = clone(state);
    const localHasWork = !same(old, blank());
    base = clone(remote);
    version = res.version || 0;
    state = localHasWork ? full(clone(merge(blank(), old, remote))) : clone(remote);
    checkedAt = nowHm();
    netError = '';
    persistLocal();
    updateCloudUI();
    if (dirty()) await flush();
    onRemoteChange(old, state);
    return auth;
  }

  async function disconnect() {
    if (auth && dirty()) await flush();
    if (auth) localStorage.removeItem(PENDING_PREFIX + auth.id);
    auth = null;
    localStorage.removeItem(AUTH_KEY);
    netError = '';
    updateCloudUI();
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ app: 'co-final-review', exportedAt: new Date().toISOString(), state }, null, 2)], {
      type: 'application/json',
    });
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

  function init(callback) {
    onRemoteChange = callback || (() => {});
    loadLocal();
    updateCloudUI();
    if (auth) {
      // Pull latest state from cloud immediately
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
    getVersion: () => version,
    getApiBase,
    touch,
    flush,
    syncNow,
    createProfile,
    loginWithCode,
    disconnect,
    exportBackup,
    importBackup,
    updateCloudUI,
    merge,
  };
})();
