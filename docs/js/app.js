// Main SPA Controller for Computer Organization 90+ Study Workbench
window.CO_APP = (function () {
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CH_LABELS = {
    ch1: '第1章 概述',
    ch2: '第2章 运算',
    ch3: '第3章 总线',
    ch4: '第4章 存储',
    ch5: '第5章 指令',
    ch6: '第6章 I/O',
  };
  const TYPE_LABELS = {
    choice: '单选题',
    multi: '多选题',
    tf: '判断题',
    fill: '填空题',
    short: '简答题',
  };

  let curRoute = 'overview';
  let curParams = new URLSearchParams();
  let mockTimer = null;
  let activeMockId = null;

  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function renderMath(el) {
    if (!el || typeof renderMathInElement !== 'function') return;
    try {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        throwOnError: false,
      });
    } catch {}
  }

  function S() {
    return window.CO_SYNC.getState();
  }

  function applyTheme() {
    const theme = S().theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function updateCountdown() {
    const target = new Date(window.CO_PLAN.examDate).getTime();
    const diff = target - Date.now();
    const days = Math.max(0, Math.ceil(diff / 86400000));
    const el = document.getElementById('countdownText');
    if (el) el.textContent = days > 0 ? `距 1.8 考试 ${days} 天` : '1.8 考试冲刺日';
  }

  function updateBadges() {
    const st = S();
    // Tasks + chapter sections + big problems progress
    const allTasks = window.CO_PLAN.days.flatMap((d) => d.tasks);
    const doneTasks = allTasks.filter((t) => st.tasks[t.id]).length;

    let totalSections = 0;
    let masteredSections = 0;
    for (const [cid, ch] of Object.entries(window.CO_CHAPTERS)) {
      const secs = ch.sections.filter((x) => !x.collapsible);
      const m = secs.filter((x) => st.mastery[x.id] === 2).length;
      const any = secs.some((x) => (st.mastery[x.id] || 0) > 0);
      totalSections += secs.length;
      masteredSections += m;
      const dot = document.querySelector(`[data-ch-dot="${cid}"]`);
      if (dot) {
        dot.className = 'check-dot ' + (m === secs.length && secs.length > 0 ? 'done' : any ? 'partial' : '');
      }
    }

    const allBig = window.CO_BIG.modules.flatMap((m) => m.problems);
    const doneBig = allBig.filter((p) => st.big[p.id] && st.big[p.id].done).length;
    const bigB = document.getElementById('bigBadge');
    if (bigB) bigB.textContent = `${doneBig}/${allBig.length}`;

    const totalQ = window.CO_BANK.length;
    let okQ = 0;
    let wrongQ = 0;
    for (const q of window.CO_BANK) {
      const r = st.quiz[q.id];
      if (r && r.ok === true) okQ++;
      if (r && r.wrong) wrongQ++;
    }
    const bankB = document.getElementById('bankBadge');
    if (bankB) bankB.textContent = `${okQ}/${totalQ}`;
    const wrongB = document.getElementById('wrongBadge');
    if (wrongB) wrongB.textContent = String(wrongQ);

    const pct = Math.round(((doneTasks + masteredSections + doneBig) / Math.max(1, allTasks.length + totalSections + allBig.length)) * 100);
    const pt = document.getElementById('globalProgressText');
    const pf = document.getElementById('globalProgressFill');
    if (pt) pt.textContent = pct + '%';
    if (pf) pf.style.width = pct + '%';
  }

  function setNavActive(routeKey) {
    document.querySelectorAll('.nav-item').forEach((a) => {
      const r = a.dataset.route;
      const match =
        routeKey === 'bank' && curParams.get('onlyWrong') === '1'
          ? r === 'wrong'
          : r === routeKey;
      a.classList.toggle('active', match);
    });
  }

  function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('backdrop')?.classList.remove('show');
  }

  function navigate(hash) {
    const clean = (hash || '#overview').replace(/^#/, '');
    const [path, qs] = clean.split('?');
    curRoute = path || 'overview';
    curParams = new URLSearchParams(qs || '');
    clearInterval(mockTimer);
    mockTimer = null;
    activeMockId = null;
    setNavActive(curRoute);
    closeSidebar();

    const main = document.getElementById('mainContent');
    if (curRoute === 'overview') renderOverview(main);
    else if (curRoute === 'cheatsheet') renderCheatSheet(main);
    else if (curRoute === 'tools') {
      window.CO_TOOLS.mount(main, curParams.get('tab') || 'mul', window._pendingToolPreset || null);
      window._pendingToolPreset = null;
    } else if (window.CO_CHAPTERS[curRoute]) renderChapter(main, window.CO_CHAPTERS[curRoute]);
    else if (curRoute === 'big') renderBig(main);
    else if (curRoute === 'bank') renderBank(main);
    else if (curRoute === 'mocks') renderMocks(main);
    else renderOverview(main);

    updateBadges();
    renderMath(main);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== VIEW: OVERVIEW ====================
  function renderOverview(main) {
    const st = S();
    const allTasks = window.CO_PLAN.days.flatMap((d) => d.tasks);
    const doneTasks = allTasks.filter((t) => st.tasks[t.id]).length;
    const okQ = window.CO_BANK.filter((q) => st.quiz[q.id]?.ok === true).length;
    const wrongQ = window.CO_BANK.filter((q) => st.quiz[q.id]?.wrong).length;
    const allBig = window.CO_BIG.modules.flatMap((m) => m.problems);
    const doneBig = allBig.filter((p) => st.big[p.id]?.done).length;

    main.innerHTML = `
      <div class="page-head">
        <h1>计算机组成原理 · 11 天冲 90+ 作战总控台</h1>
        <div class="page-meta">
          <span class="pill hot">1 月 8 日闭卷</span>
          <span class="pill primary">每天 1~2h 碎片化推进</span>
          <span class="pill">主线：71 页复习 PPT + 223 题全解析</span>
          <span class="pill green">已确认：第七章 CPU 流水线未讲授</span>
        </div>
      </div>

      <div class="grid-3">
        <div class="stat-card clickable" onclick="location.hash='#bank'">
          <span class="stat-label">223 题库已做对</span>
          <span class="stat-num">${okQ} <small style="font-size:14px;color:var(--text-muted)">/ ${window.CO_BANK.length}</small></span>
          <span class="stat-label">当前个人错题本：<strong>${wrongQ}</strong> 题</span>
        </div>
        <div class="stat-card clickable" onclick="location.hash='#big'">
          <span class="stat-label">5 大王牌母题/变式已通关</span>
          <span class="stat-num">${doneBig} <small style="font-size:14px;color:var(--text-muted)">/ ${allBig.length}</small></span>
          <span class="stat-label">含老师点名的定点乘 · 浮点加 · 74LS138</span>
        </div>
        <div class="stat-card clickable" onclick="location.hash='#tools'">
          <span class="stat-label">11 天碎片微任务进度</span>
          <span class="stat-num">${doneTasks} <small style="font-size:14px;color:var(--text-muted)">/ ${allTasks.length}</small></span>
          <span class="stat-label">打开「6 合 1 步进演算器」随时手算核对 →</span>
        </div>
      </div>

      <div class="grid-3">
        ${window.CO_PLAN.highlights
          .map(
            (h) => `
          <div class="card" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <span class="pill ${h.tone}" style="margin-bottom:8px">${h.badge}</span>
              <h3>${h.title}</h3>
              <p style="font-size:13.5px;color:var(--text-muted);margin:6px 0 12px">${h.desc}</p>
            </div>
            <div><a class="btn sm primary" href="#${h.route}">立即进入 →</a></div>
          </div>`
          )
          .join('')}
      </div>

      <h2 style="margin:22px 0 12px;font-size:18px">📅 11 天碎片化作战路线（12/28 → 1/8，每卡 20~45 分钟）</h2>
      ${window.CO_PLAN.days
        .map((d) => {
          const done = d.tasks.filter((t) => st.tasks[t.id]).length;
          return `
            <div class="day-card">
              <div class="day-head">
                <div class="day-title">
                  <span class="pill ${done === d.tasks.length ? 'green' : 'primary'}">${d.day} · ${d.date}</span>
                  <span>${d.focus}</span>
                </div>
                <span class="pill">${d.duration} · ${done}/${d.tasks.length}</span>
              </div>
              ${d.tasks
                .map((t) => {
                  const ck = !!st.tasks[t.id];
                  return `
                    <label class="task-item ${ck ? 'done' : ''}">
                      <input type="checkbox" data-task="${t.id}" ${ck ? 'checked' : ''} />
                      <span class="task-text">${t.title}</span>
                      <span class="task-meta">
                        <span class="pill">${t.mins}m</span>
                        <a class="btn sm ghost" href="#${t.route}">前往 →</a>
                      </span>
                    </label>`;
                })
                .join('')}
            </div>`;
        })
        .join('')}
    `;

    main.querySelectorAll('[data-task]').forEach((cb) =>
      cb.addEventListener('change', () => {
        S().tasks[cb.dataset.task] = cb.checked;
        cb.closest('.task-item').classList.toggle('done', cb.checked);
        window.CO_SYNC.touch();
        updateBadges();
      })
    );
  }

  // ==================== VIEW: CHEATSHEET ====================
  function renderCheatSheet(main) {
    main.innerHTML = `
      <div class="page-head">
        <h1>⚡ 考前 15 分钟急救总表</h1>
        <div class="page-meta">
          <span>6 张最高频易混对比表，支持 Ctrl+P 打印或手机随时速览</span>
          <button class="btn sm" onclick="window.print()">打印本页</button>
        </div>
      </div>
      ${window.CO_PLAN.cheatSheets
        .map(
          (cs) => `
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <h2 style="margin:0">${cs.title}</h2>
            <span class="pill primary">${cs.tag}</span>
          </div>
          <div class="table-wrap"><table>
            <thead><tr>${cs.table.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>${cs.table.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>
          <div class="trap-box">${cs.tip}</div>
        </div>`
        )
        .join('')}
    `;
  }

  // ==================== VIEW: CHAPTER NOTES ====================
  function renderChapter(main, ch) {
    const st = S();
    const order = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'];
    const idx = order.indexOf(ch.id);
    const prev = idx > 0 ? order[idx - 1] : null;
    const next = idx < order.length - 1 ? order[idx + 1] : null;

    main.innerHTML = `
      <div class="page-head">
        <div class="page-meta" style="margin-bottom:6px">
          <span class="pill primary">${ch.num}</span>
          <span class="pill hot">${ch.weight}</span>
          <span>${ch.pptRef}</span>
        </div>
        <h1>${ch.title}</h1>
        <p style="margin:6px 0 12px;color:var(--text-muted)">${ch.summary}</p>
        <div class="btn-row">
          <a class="btn sm primary" href="#bank?ch=${ch.id}">🎯 刷本章题库 →</a>
          ${ch.id === 'ch2' ? '<a class="btn sm" href="#tools?tab=mul">🧮 原码一位乘演算器</a><a class="btn sm" href="#tools?tab=fp">🧮 补码浮点演算器</a>' : ''}
          ${ch.id === 'ch4' ? '<a class="btn sm" href="#tools?tab=mem">🧮 74LS138 连接器</a><a class="btn sm" href="#tools?tab=cache">🧮 Cache 计算器</a>' : ''}
          ${ch.id === 'ch5' ? '<a class="btn sm" href="#tools?tab=isa">🧮 扩展操作码 &amp; 相对寻址工具</a>' : ''}
        </div>
      </div>

      ${ch.sections
        .map((sec) => {
          const m = st.mastery[sec.id] || 0;
          const bodyHtml = `
            <div class="why-box"><strong class="label">底层直觉（Why）：</strong>${sec.why}</div>
            <ul class="point-list">${sec.points.map((p) => `<li>${p}</li>`).join('')}</ul>
            ${sec.svg ? `<div class="diagram-wrap">${sec.svg}</div>` : ''}
            <div class="trap-box"><strong>⚠️ 考场易错点：</strong>${sec.trap}</div>`;
          if (sec.collapsible) {
            return `
              <div class="card">
                <details class="fold" style="margin-top:0;background:transparent;border:0;padding:0">
                  <summary style="font-size:16px">${sec.title} <span class="pill purple" style="margin-left:8px">${sec.badge}</span></summary>
                  <div style="margin-top:12px">${bodyHtml}</div>
                </details>
              </div>`;
          }
          return `
            <div class="card">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <h2 style="margin:0">${sec.title}</h2>
                  <span class="pill ${sec.badge.includes('必考') ? 'hot' : 'primary'}">${sec.badge}</span>
                </div>
                <div class="mastery-bar" data-sec="${sec.id}">
                  <button data-v="0" class="${m === 0 ? 'on-0' : ''}">未看</button>
                  <button data-v="1" class="${m === 1 ? 'on-1' : ''}">需复盘</button>
                  <button data-v="2" class="${m === 2 ? 'on-2' : ''}">已掌握</button>
                </div>
              </div>
              ${bodyHtml}
            </div>`;
        })
        .join('')}

      <div class="btn-row" style="justify-content:space-between;margin-top:20px">
        ${prev ? `<a class="btn" href="#${prev}">← 上一章：${CH_LABELS[prev]}</a>` : '<span></span>'}
        <a class="btn primary" href="#bank?ch=${ch.id}">刷完本章题目检验掌握度 →</a>
        ${next ? `<a class="btn" href="#${next}">下一章：${CH_LABELS[next]} →</a>` : '<a class="btn" href="#big">进入 5 大王牌大题 →</a>'}
      </div>
    `;

    main.querySelectorAll('.mastery-bar').forEach((bar) => {
      bar.querySelectorAll('button').forEach((btn) =>
        btn.addEventListener('click', () => {
          const v = Number(btn.dataset.v);
          S().mastery[bar.dataset.sec] = v;
          bar.querySelectorAll('button').forEach((b) => (b.className = Number(b.dataset.v) === v ? `on-${v}` : ''));
          window.CO_SYNC.touch();
          updateBadges();
        })
      );
    });
  }

  // ==================== VIEW: 5 BIG PROBLEMS ====================
  function renderBig(main) {
    const st = S();
    const focus = curParams.get('focus') || '';
    main.innerHTML = `
      <div class="page-head">
        <h1>🔥 5 大王牌计算 / 画图大题（SOP 模板 + 母题 + 变式）</h1>
        <div class="page-meta">
          <span class="pill hot">复习题库里没有大题，拉分 80 → 90+ 全靠这里！</span>
          <span>建议拿草稿纸闭卷算完再展开解析，可一键跳转到对应步进演算器核对。</span>
        </div>
      </div>

      ${window.CO_BIG.modules
        .map(
          (mod) => `
        <div class="card" id="mod-${mod.id}">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="pill ${mod.hot ? 'hot' : 'primary'}">${mod.tag}</span>
              <h2 style="margin:0">${mod.title}</h2>
            </div>
            <div class="btn-row">
              <a class="btn sm" href="#${mod.chapter}">回看原理</a>
              <a class="btn sm primary" href="#tools?tab=${mod.toolTab}">🧮 打开演算器</a>
            </div>
          </div>

          <div class="why-box">
            <strong class="label">标准化答题 SOP（做题逐项自检）：</strong>
            <ul class="sop-list">
              ${mod.sop
                .map((line, i) => {
                  const rec = st.big[mod.id] || {};
                  const ck = !!(rec.steps && rec.steps[i]);
                  return `<li><input type="checkbox" data-sop="${mod.id}:${i}" ${ck ? 'checked' : ''} /><span>${line}</span></li>`;
                })
                .join('')}
            </ul>
          </div>

          <div class="trap-box" style="margin-bottom:14px">
            <strong>⚠️ 高频踩坑红榜：</strong>
            <ul class="point-list" style="margin:4px 0 0">${mod.traps.map((t) => `<li>${t}</li>`).join('')}</ul>
          </div>

          ${mod.problems
            .map((p) => {
              const rec = st.big[p.id] || {};
              const inner = `
                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
                  <span class="pill ${p.collapsible ? 'purple' : 'primary'}">${p.source}</span>
                  <div class="btn-row">
                    ${p.preset ? `<button class="btn sm" data-open-preset='${esc(JSON.stringify(p.preset))}'>🧮 载入演算器核对</button>` : ''}
                    <button class="btn sm ${rec.done ? 'ok' : ''}" data-big-done="${p.id}">${rec.done ? '✓ 已手算通关' : '标记手算通关'}</button>
                  </div>
                </div>
                <div class="q-stem">${p.title}</div>
                <details class="fold">
                  <summary>展开分步标准解析与验算</summary>
                  <ol class="point-list" style="margin-top:10px">${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
                </details>`;
              if (p.collapsible) {
                return `<details class="fold" style="margin-top:12px"><summary>【选学防冷门】${p.source}</summary><div style="margin-top:12px">${inner}</div></details>`;
              }
              return `<div class="q-card ${rec.done ? 'is-ok' : ''}" style="margin-top:12px">${inner}</div>`;
            })
            .join('')}
        </div>`
        )
        .join('')}
    `;

    main.querySelectorAll('[data-sop]').forEach((cb) =>
      cb.addEventListener('change', () => {
        const [mid, idx] = cb.dataset.sop.split(':');
        if (!S().big[mid]) S().big[mid] = { steps: {}, done: false };
        if (!S().big[mid].steps) S().big[mid].steps = {};
        S().big[mid].steps[idx] = cb.checked;
        window.CO_SYNC.touch();
      })
    );
    main.querySelectorAll('[data-big-done]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pid = btn.dataset.bigDone;
        if (!S().big[pid]) S().big[pid] = { done: false };
        S().big[pid].done = !S().big[pid].done;
        window.CO_SYNC.touch();
        renderBig(main);
        renderMath(main);
        updateBadges();
      })
    );
    main.querySelectorAll('[data-open-preset]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = JSON.parse(btn.dataset.openPreset);
        window._pendingToolPreset = p;
        location.hash = `#tools?tab=${p.tool}`;
      })
    );
    if (focus) {
      setTimeout(() => document.getElementById(`mod-${focus}`)?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }

  // ==================== VIEW: 223 QUESTION BANK ====================
  function renderBank(main) {
    const ch = curParams.get('ch') || 'all';
    const type = curParams.get('type') || 'all';
    const onlyWrong = curParams.get('onlyWrong') === '1';
    const onlyUndo = curParams.get('onlyUndo') === '1';
    const kw = (curParams.get('q') || '').trim().toLowerCase();
    const st = S();

    const filtered = window.CO_BANK.filter((item) => {
      const rec = st.quiz[item.id];
      if (ch !== 'all' && item.ch !== ch) return false;
      if (type !== 'all' && item.type !== type) return false;
      if (onlyWrong && !(rec && rec.wrong)) return false;
      if (onlyUndo && rec && rec.ok === true) return false;
      if (kw && !item.q.toLowerCase().includes(kw) && !(item.exp || '').toLowerCase().includes(kw)) return false;
      return true;
    });

    const totalDone = filtered.filter((x) => st.quiz[x.id]?.ok === true).length;

    main.innerHTML = `
      <div class="page-head">
        <h1>${onlyWrong ? '📌 我的个人错题本' : '🎯 223 题全解析交互刷题库'}</h1>
        <div class="page-meta">
          <span class="pill primary">当前筛选：${filtered.length} 题（已答对 ${totalDone} 题）</span>
          <span>150 道期末复习题库 + 73 道雨课堂/章节测试精选（全补标准答案与原理级解析）</span>
        </div>
      </div>

      <div class="filter-bar">
        <select id="fCh">
          <option value="all" ${ch === 'all' ? 'selected' : ''}>全部章节 (6章)</option>
          ${Object.entries(CH_LABELS).map(([k, v]) => `<option value="${k}" ${ch === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <select id="fType">
          <option value="all" ${type === 'all' ? 'selected' : ''}>全部题型</option>
          ${Object.entries(TYPE_LABELS).map(([k, v]) => `<option value="${k}" ${type === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:13px;cursor:pointer">
          <input type="checkbox" id="fWrong" ${onlyWrong ? 'checked' : ''} /> 仅错题本
        </label>
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:13px;cursor:pointer">
          <input type="checkbox" id="fUndo" ${onlyUndo ? 'checked' : ''} /> 隐藏已答对
        </label>
        <input type="search" id="fSearch" placeholder="搜关键词（如 74LS138 / DMA / 补码）…" value="${esc(curParams.get('q') || '')}" />
        <button class="btn sm" id="fResetBtn">重置筛选</button>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card" style="text-align:center;padding:36px">
              <h3>${onlyWrong ? '🎉 错题本目前是空的！' : '没有符合条件的题目'}</h3>
              <p style="color:var(--text-muted)">${onlyWrong ? '做错的题目或手动收藏的题目会自动出现在这里，攻克后可移出。' : '试着切换章节或清空搜索关键词。'}</p>
              <a class="btn primary sm" href="#bank">查看全部 223 题</a>
            </div>`
          : filtered.map((q, i) => renderQuestionCard(q, i + 1, st.quiz[q.id])).join('')
      }
    `;

    const applyFilter = () => {
      const p = new URLSearchParams();
      const vCh = main.querySelector('#fCh').value;
      const vTy = main.querySelector('#fType').value;
      const vWr = main.querySelector('#fWrong').checked;
      const vUn = main.querySelector('#fUndo').checked;
      const vKw = main.querySelector('#fSearch').value.trim();
      if (vCh !== 'all') p.set('ch', vCh);
      if (vTy !== 'all') p.set('type', vTy);
      if (vWr) p.set('onlyWrong', '1');
      if (vUn) p.set('onlyUndo', '1');
      if (vKw) p.set('q', vKw);
      const qs = p.toString();
      location.hash = qs ? `#bank?${qs}` : '#bank';
    };

    main.querySelectorAll('#fCh,#fType,#fWrong,#fUndo').forEach((el) => el.addEventListener('change', applyFilter));
    let searchT = null;
    main.querySelector('#fSearch').addEventListener('input', () => {
      clearTimeout(searchT);
      searchT = setTimeout(applyFilter, 260);
    });
    main.querySelector('#fResetBtn').addEventListener('click', () => (location.hash = '#bank'));

    bindQuestionHandlers(main);
  }

  function renderQuestionCard(q, num, rec) {
    const answered = rec && rec.ok !== undefined && rec.ok !== null;
    const cls = answered ? (rec.ok ? 'is-ok' : 'is-wrong') : '';
    let body = '';

    if (q.type === 'choice') {
      body = `<div class="opt-list">
        ${q.opts
          .map((opt) => {
            const letter = opt.trim()[0];
            let oc = '';
            if (answered) {
              if (letter === q.ans) oc = 'right';
              else if (rec.ans === letter) oc = 'wrong';
            }
            return `<button class="opt-btn ${oc}" data-choice="${q.id}:${letter}">${esc(opt)}</button>`;
          })
          .join('')}
      </div>`;
    } else if (q.type === 'tf') {
      const tfOpts = [
        ['T', '√ 正确'],
        ['F', '× 错误'],
      ];
      body = `<div class="btn-row">
        ${tfOpts
          .map(([v, label]) => {
            let oc = '';
            if (answered) {
              if (v === q.ans) oc = 'right';
              else if (rec.ans === v) oc = 'wrong';
            }
            return `<button class="opt-btn ${oc}" style="width:auto;min-width:120px;justify-content:center" data-choice="${q.id}:${v}">${label}</button>`;
          })
          .join('')}
      </div>`;
    } else if (q.type === 'multi') {
      const picked = new Set((rec && rec.ans ? rec.ans : '').split(''));
      body = `<div class="opt-list">
        ${q.opts
          .map((opt) => {
            const letter = opt.trim()[0];
            let oc = picked.has(letter) ? 'picked' : '';
            if (answered) {
              if (q.ans.includes(letter)) oc = 'right';
              else if (picked.has(letter)) oc = 'wrong';
            }
            return `<button class="opt-btn ${oc}" data-multi-toggle="${q.id}:${letter}">${esc(opt)}</button>`;
          })
          .join('')}
      </div>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn sm primary" data-multi-submit="${q.id}">提交多选核对</button>
      </div>`;
    } else if (q.type === 'fill') {
      body = `
        <div class="btn-row">
          <input class="sync-code-box" style="margin:0;flex:1;min-width:200px" placeholder="输入答案（多空用空格或分号隔开）…" data-fill-input="${q.id}" value="${esc(rec?.ans || '')}" />
          <button class="btn sm primary" data-fill-check="${q.id}">核对答案</button>
          <button class="btn sm" data-self-ok="${q.id}:1">我写对了</button>
          <button class="btn sm danger" data-self-ok="${q.id}:0">记入错题</button>
        </div>`;
    } else if (q.type === 'short') {
      body = `
        <div class="field" style="margin-bottom:10px">
          <textarea data-short-note="${q.id}" placeholder="先自己口述或速记关键词（选填，支持多端同步）…">${esc(rec?.ans || '')}</textarea>
        </div>
        <details class="fold" ${answered ? 'open' : ''}>
          <summary>展开标准参考答案 &amp; 采分关键词</summary>
          <div style="margin-top:10px;line-height:1.75">${q.ans}</div>
          <div class="kw-chips">${(q.kw || []).map((k) => `<span class="kw-chip">✓ ${esc(k)}</span>`).join('')}</div>
          <div class="btn-row" style="margin-top:12px">
            <button class="btn sm ok" data-self-ok="${q.id}:1">✓ 要点全命中（已掌握）</button>
            <button class="btn sm danger" data-self-ok="${q.id}:0">✕ 有遗漏（加入错题本）</button>
          </div>
        </details>`;
    }

    const expHtml =
      answered && q.type !== 'short'
        ? `<div class="exp-box">
            <strong>${rec.ok ? '✅ 回答正确' : '❌ 回答有误'}</strong> · 标准答案：<strong>${esc(q.ans)}</strong>
            <div style="margin-top:5px">${q.exp}</div>
          </div>`
        : '';

    return `
      <div class="q-card ${cls}" id="card-${q.id}">
        <div class="q-top">
          <span class="pill primary">#${num}</span>
          <span class="pill">${CH_LABELS[q.ch]}</span>
          <span class="pill">${TYPE_LABELS[q.type]}</span>
          <span class="pill">${esc(q.src)}</span>
          <button class="btn sm ghost" style="margin-left:auto" data-toggle-wrong="${q.id}">
            ${rec && rec.wrong ? '📌 移出错题本' : '☆ 加入错题本'}
          </button>
        </div>
        <div class="q-stem">${esc(q.q)}</div>
        ${body}
        ${expHtml}
      </div>`;
  }

  function refreshSingleCard(qId) {
    const q = window.CO_BANK.find((x) => x.id === qId);
    const oldEl = document.getElementById(`card-${qId}`);
    if (!q || !oldEl) return;
    const num = oldEl.querySelector('.pill.primary')?.textContent.replace('#', '') || '1';
    const tmp = document.createElement('div');
    tmp.innerHTML = renderQuestionCard(q, num, S().quiz[qId]);
    const nextEl = tmp.firstElementChild;
    oldEl.replaceWith(nextEl);
    bindQuestionHandlers(nextEl.parentElement, nextEl);
    renderMath(nextEl);
    updateBadges();
  }

  function bindQuestionHandlers(root, scope) {
    const host = scope || root;
    host.querySelectorAll('[data-choice]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, pick] = btn.dataset.choice.split(':');
        const q = window.CO_BANK.find((x) => x.id === qid);
        const ok = pick === q.ans;
        const prev = S().quiz[qid] || {};
        S().quiz[qid] = {
          ans: pick,
          ok,
          wrong: ok ? !!prev.wrong : true,
          tries: (prev.tries || 0) + 1,
          ts: Date.now(),
        };
        window.CO_SYNC.touch();
        refreshSingleCard(qid);
      })
    );

    host.querySelectorAll('[data-multi-toggle]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, letter] = btn.dataset.multiToggle.split(':');
        const prev = S().quiz[qid] || { ans: '' };
        const set = new Set((prev.ans || '').split('').filter(Boolean));
        if (set.has(letter)) set.delete(letter);
        else set.add(letter);
        const nextAns = Array.from(set).sort().join('');
        S().quiz[qid] = { ...prev, ans: nextAns, ok: null };
        btn.classList.toggle('picked', set.has(letter));
      })
    );

    host.querySelectorAll('[data-multi-submit]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const qid = btn.dataset.multiSubmit;
        const q = window.CO_BANK.find((x) => x.id === qid);
        const prev = S().quiz[qid] || { ans: '' };
        const ok = (prev.ans || '') === q.ans;
        S().quiz[qid] = {
          ans: prev.ans || '',
          ok,
          wrong: ok ? !!prev.wrong : true,
          tries: (prev.tries || 0) + 1,
          ts: Date.now(),
        };
        window.CO_SYNC.touch();
        refreshSingleCard(qid);
      })
    );

    host.querySelectorAll('[data-fill-check]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const qid = btn.dataset.fillCheck;
        const q = window.CO_BANK.find((x) => x.id === qid);
        const inp = host.querySelector(`[data-fill-input="${qid}"]`);
        const raw = (inp?.value || '').trim();
        const norm = raw.toLowerCase().replace(/\s+/g, '');
        const kws = (q.kw || [q.ans]).map((x) => x.toLowerCase().replace(/\s+/g, ''));
        const ok = raw.length > 0 && kws.some((k) => norm.includes(k));
        const prev = S().quiz[qid] || {};
        S().quiz[qid] = {
          ans: raw,
          ok,
          wrong: ok ? !!prev.wrong : true,
          tries: (prev.tries || 0) + 1,
          ts: Date.now(),
        };
        window.CO_SYNC.touch();
        refreshSingleCard(qid);
      })
    );

    host.querySelectorAll('[data-self-ok]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, flag] = btn.dataset.selfOk.split(':');
        const ok = flag === '1';
        const prev = S().quiz[qid] || {};
        const noteEl = host.querySelector(`[data-short-note="${qid}"], [data-fill-input="${qid}"]`);
        S().quiz[qid] = {
          ans: noteEl ? noteEl.value : prev.ans || '',
          ok,
          wrong: !ok,
          tries: (prev.tries || 0) + 1,
          ts: Date.now(),
        };
        window.CO_SYNC.touch();
        refreshSingleCard(qid);
      })
    );

    host.querySelectorAll('[data-short-note]').forEach((ta) =>
      ta.addEventListener('input', () => {
        const qid = ta.dataset.shortNote;
        const prev = S().quiz[qid] || {};
        S().quiz[qid] = { ...prev, ans: ta.value, ts: Date.now() };
        window.CO_SYNC.touch();
      })
    );

    host.querySelectorAll('[data-toggle-wrong]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const qid = btn.dataset.toggleWrong;
        const prev = S().quiz[qid] || { ans: '', ok: null, tries: 0 };
        S().quiz[qid] = { ...prev, wrong: !prev.wrong, ts: Date.now() };
        window.CO_SYNC.touch();
        toast(S().quiz[qid].wrong ? '已加入错题本' : '已移出错题本');
        refreshSingleCard(qid);
      })
    );
  }

  // ==================== VIEW: CLOSED-BOOK MOCK EXAMS ====================
  function renderMocks(main) {
    const paperKey = curParams.get('paper');
    const st = S();

    if (!paperKey || !window.CO_BIG.mocks[paperKey]) {
      main.innerHTML = `
        <div class="page-head">
          <h1>⏱️ 闭卷全真仿真模拟卷（100 分钟 · 100 分）</h1>
          <div class="page-meta">严格贴合期末闭卷题型：选择 30 + 判断 10 + 填空 15 + 简答 15 + 三大计算/画图压轴 30</div>
        </div>
        <div class="grid-2">
          ${['A', 'B']
            .map((k) => {
              const m = window.CO_BIG.mocks[k];
              const rec = st.mock[k];
              const totalScore = rec && rec.done ? Object.values(rec.scores || {}).reduce((a, b) => a + b, 0) : null;
              return `
                <div class="card">
                  <span class="pill ${k === 'B' ? 'hot' : 'primary'}" style="margin-bottom:8px">满分 100 · 限时 100 分钟</span>
                  <h2>${m.title}</h2>
                  <p style="color:var(--text-muted);font-size:13.5px">${m.subtitle}</p>
                  ${
                    totalScore !== null
                      ? `<div class="why-box">最近交卷成绩：<strong>${totalScore} / 100 分</strong></div>`
                      : rec && !rec.done
                      ? `<div class="trap-box">正在作答中（进度已云端保存）</div>`
                      : ''
                  }
                  <div class="btn-row" style="margin-top:12px">
                    <a class="btn primary" href="#mocks?paper=${k}">${rec ? (rec.done ? '查看解析 / 复盘' : '继续作答') : '开始闭卷计时 →'}</a>
                  </div>
                </div>`;
            })
            .join('')}
        </div>`;
      return;
    }

    const paper = window.CO_BIG.mocks[paperKey];
    activeMockId = paperKey;
    if (!st.mock[paperKey]) {
      const now = Date.now();
      st.mock[paperKey] = { started: now, end: now + paper.durationMins * 60000, done: false, ans: {}, scores: {} };
      window.CO_SYNC.touch();
    }
    const rec = st.mock[paperKey];

    const fmtLeft = () => {
      if (rec.done) return '已交卷';
      const ms = Math.max(0, rec.end - Date.now());
      const mm = Math.floor(ms / 60000);
      const ss = Math.floor((ms % 60000) / 1000);
      return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    };

    const totalScore = Object.values(rec.scores || {}).reduce((a, b) => a + b, 0);

    main.innerHTML = `
      <div class="mock-bar">
        <div>
          <strong>${paper.title}</strong>
          <div style="font-size:12px;color:var(--text-muted)">${rec.done ? `当前核分总计：<strong>${totalScore} / 100</strong>（可微调主观题得分）` : '客观题自动判分；填空/简答/大题请在纸上写完后交卷对照采分点录分'}</div>
        </div>
        <div class="btn-row">
          <span class="timer-readout" id="mockClock">${fmtLeft()}</span>
          ${!rec.done ? `<button class="btn primary" id="mockSubmitBtn">交卷核分</button>` : `<button class="btn" id="mockRetryBtn">重新开考</button>`}
          <a class="btn ghost sm" href="#mocks">返回列表</a>
        </div>
      </div>

      ${paper.sections
        .map(
          (sec) => `
        <div class="card">
          <h2>${sec.name}</h2>
          ${sec.items
            .map((it, i) => {
              const userAns = (rec.ans && rec.ans[it.id]) || '';
              const sc = rec.scores && rec.scores[it.id] !== undefined ? rec.scores[it.id] : null;
              let inputHtml = '';
              if (sec.type === 'choice') {
                inputHtml = `<div class="opt-list">
                  ${it.opts
                    .map((o) => {
                      const l = o.trim()[0];
                      let cls = userAns === l ? 'picked' : '';
                      if (rec.done) {
                        if (l === it.ans) cls = 'right';
                        else if (userAns === l) cls = 'wrong';
                      }
                      return `<button class="opt-btn ${cls}" ${rec.done ? 'disabled' : ''} data-mans="${it.id}:${l}">${esc(o)}</button>`;
                    })
                    .join('')}
                </div>`;
              } else if (sec.type === 'tf') {
                inputHtml = `<div class="btn-row">
                  ${[
                    ['T', '√ 正确'],
                    ['F', '× 错误'],
                  ]
                    .map(([v, lb]) => {
                      let cls = userAns === v ? 'picked' : '';
                      if (rec.done) {
                        if (v === it.ans) cls = 'right';
                        else if (userAns === v) cls = 'wrong';
                      }
                      return `<button class="opt-btn ${cls}" style="width:auto;min-width:110px;justify-content:center" ${rec.done ? 'disabled' : ''} data-mans="${it.id}:${v}">${lb}</button>`;
                    })
                    .join('')}
                </div>`;
              } else {
                inputHtml = `<div class="field"><textarea data-mtxt="${it.id}" ${rec.done ? 'readonly' : ''} placeholder="纸上作答或在此记录关键结果…">${esc(userAns)}</textarea></div>`;
              }

              const reviewHtml = rec.done
                ? `<div class="exp-box">
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center">
                      <span><strong>标准答案：</strong>${esc(it.ans)}</span>
                      ${
                        sec.type === 'choice' || sec.type === 'tf'
                          ? `<span class="pill ${sc > 0 ? 'green' : 'red'}">得分：${sc ?? 0} / ${sec.pointsPer}</span>`
                          : `<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px">
                              自评得分：<input type="number" min="0" max="${sec.pointsPer}" step="0.5" value="${sc ?? 0}" data-mscore="${it.id}" style="width:70px;padding:4px 6px;border-radius:6px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text)" /> / ${sec.pointsPer}
                            </label>`
                      }
                    </div>
                    <div style="margin-top:6px;color:var(--text-muted)">${it.exp}</div>
                  </div>`
                : '';

              return `<div class="q-card" style="margin-bottom:12px">
                <div class="q-stem">${i + 1}. ${esc(it.q)}</div>
                ${inputHtml}
                ${reviewHtml}
              </div>`;
            })
            .join('')}
        </div>`
        )
        .join('')}
    `;

    if (!rec.done) {
      mockTimer = setInterval(() => {
        const el = document.getElementById('mockClock');
        if (el) el.textContent = fmtLeft();
      }, 1000);
    }

    main.querySelectorAll('[data-mans]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, val] = btn.dataset.mans.split(':');
        rec.ans[qid] = val;
        window.CO_SYNC.touch();
        btn.parentElement.querySelectorAll('.opt-btn').forEach((b) => b.classList.toggle('picked', b === btn));
      })
    );
    main.querySelectorAll('[data-mtxt]').forEach((ta) =>
      ta.addEventListener('input', () => {
        rec.ans[ta.dataset.mtxt] = ta.value;
        window.CO_SYNC.touch();
      })
    );
    main.querySelector('#mockSubmitBtn')?.addEventListener('click', () => {
      rec.done = true;
      rec.scores = {};
      for (const sec of paper.sections) {
        for (const it of sec.items) {
          if (sec.type === 'choice' || sec.type === 'tf') {
            rec.scores[it.id] = rec.ans[it.id] === it.ans ? sec.pointsPer : 0;
          } else {
            rec.scores[it.id] = 0;
          }
        }
      }
      window.CO_SYNC.touch();
      toast('客观题已自动判分！请核对下方填空/简答/大题并填入自评得分。');
      renderMocks(main);
      renderMath(main);
    });
    main.querySelector('#mockRetryBtn')?.addEventListener('click', () => {
      if (!confirm('确认重置本套模拟卷并重新开始 100 分钟倒计时？')) return;
      const now = Date.now();
      st.mock[paperKey] = { started: now, end: now + paper.durationMins * 60000, done: false, ans: {}, scores: {} };
      window.CO_SYNC.touch();
      renderMocks(main);
      renderMath(main);
    });
    main.querySelectorAll('[data-mscore]').forEach((inp) =>
      inp.addEventListener('input', () => {
        rec.scores[inp.dataset.mscore] = Math.max(0, Number(inp.value) || 0);
        window.CO_SYNC.touch();
        const tot = Object.values(rec.scores).reduce((a, b) => a + b, 0);
        const sub = main.querySelector('.mock-bar strong + div');
        if (sub) sub.innerHTML = `当前核分总计：<strong>${tot} / 100</strong>（可微调主观题得分）`;
      })
    );
  }

  // ==================== CLOUD SYNC DIALOG ====================
  function openCloudDialog() {
    const dlg = document.getElementById('cloudDlg');
    const auth = window.CO_SYNC.getAuth();
    dlg.innerHTML = `
      <div class="dlg-head">
        <h2>☁️ Cloudflare D1 多平台进度同步</h2>
        <button class="icon-btn" id="dlgClose" aria-label="关闭">✕</button>
      </div>
      <div class="dlg-body">
        <div id="syncStatusText" style="font-weight:600;color:var(--primary)"></div>
        ${
          auth
            ? `
          <div class="dlg-block">
            <h3>我的 24 位个人同步码（档案 ${esc(auth.id.slice(0, 6).toUpperCase())}）</h3>
            <p style="margin:0 0 6px;color:var(--text-muted)">在手机/平板/另一台电脑打开本站 → 点击右上角「云同步」→ 输入此同步码即可双向实时合并进度（D1 仅存 SHA-256 摘要）。</p>
            <input id="mySyncCode" class="sync-code-box" readonly value="${esc(auth.code)}" />
            <div class="btn-row">
              <button class="btn sm primary" id="copyCodeBtn">复制个人同步码</button>
              <button class="btn sm" id="syncNowBtn">立即同步核对</button>
              <button class="btn sm danger" id="disconnectBtn">退出云端同步</button>
            </div>
          </div>`
            : `
          <div class="dlg-block">
            <h3>方式一：首次开启多端同步（免注册）</h3>
            <p style="margin:0 0 10px;color:var(--text-muted)">一键生成 24 位个人同步码，并把当前本机已有进度自动上传到 Cloudflare D1。</p>
            <button class="btn primary" id="createProfileBtn">✨ 一键生成个人同步码并开启同步</button>
          </div>
          <div class="dlg-block">
            <h3>方式二：在其他设备登录已有进度</h3>
            <p style="margin:0 0 6px;color:var(--text-muted)">粘贴原设备的 24 位个人同步码（支持带连字符或空格）：</p>
            <input id="loginCodeInput" class="sync-code-box" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" />
            <button class="btn primary" id="loginCodeBtn">绑定并合并云端进度</button>
          </div>`
        }
        <div id="dlgMsg" style="font-size:13px;color:var(--amber)"></div>
        <div class="dlg-block">
          <h3>本地 JSON 备份（离线兜底）</h3>
          <div class="btn-row">
            <button class="btn sm" id="exportJsonBtn">导出进度备份 (.json)</button>
            <button class="btn sm" id="importJsonBtn">导入备份文件</button>
          </div>
        </div>
      </div>`;
    window.CO_SYNC.updateCloudUI();
    dlg.showModal();

    const setMsg = (m) => (dlg.querySelector('#dlgMsg').textContent = m);
    dlg.querySelector('#dlgClose').addEventListener('click', () => dlg.close());
    dlg.querySelector('#exportJsonBtn').addEventListener('click', () => {
      window.CO_SYNC.exportBackup();
      toast('已导出 JSON 备份');
    });
    dlg.querySelector('#importJsonBtn').addEventListener('click', () => {
      dlg.close();
      document.getElementById('importer').click();
    });

    dlg.querySelector('#createProfileBtn')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      setMsg('正在连接 Cloudflare D1 创建个人档案…');
      try {
        await window.CO_SYNC.createProfile();
        toast('已生成个人同步码并开启云端同步！');
        openCloudDialog();
      } catch (err) {
        e.target.disabled = false;
        setMsg(err.message);
      }
    });

    dlg.querySelector('#loginCodeBtn')?.addEventListener('click', async (e) => {
      const code = dlg.querySelector('#loginCodeInput').value.trim();
      if (!code) return setMsg('请先粘贴 24 位个人同步码。');
      e.target.disabled = true;
      setMsg('正在校验同步码并合并云端进度…');
      try {
        await window.CO_SYNC.loginWithCode(code);
        toast('已成功同步云端进度！');
        openCloudDialog();
      } catch (err) {
        e.target.disabled = false;
        setMsg(err.message);
      }
    });

    dlg.querySelector('#copyCodeBtn')?.addEventListener('click', async () => {
      const val = dlg.querySelector('#mySyncCode').value;
      try {
        await navigator.clipboard.writeText(val);
        setMsg('已复制到剪贴板，请妥善保存！');
      } catch {
        dlg.querySelector('#mySyncCode').select();
        setMsg('已选中，请按 Ctrl+C 复制。');
      }
    });

    dlg.querySelector('#syncNowBtn')?.addEventListener('click', async () => {
      setMsg('正在与云端核对…');
      const ok = await window.CO_SYNC.flush();
      setMsg(ok ? '✓ 已与云端完全一致。' : '暂时未连上云端，请稍后重试。');
    });

    dlg.querySelector('#disconnectBtn')?.addEventListener('click', async () => {
      if (!confirm('确认已保存好 24 位个人同步码？退出后此设备将停止同步（本机进度仍会保留）。')) return;
      await window.CO_SYNC.disconnect();
      toast('已退出云端同步');
      openCloudDialog();
    });
  }

  // ==================== BOOT ====================
  function boot() {
    window.CO_SYNC.init(() => {
      applyTheme();
      updateBadges();
      // Gently re-render active view when remote edits arrive and user isn't typing
      const activeEl = document.activeElement;
      if (!activeEl || !activeEl.matches('input, textarea, select')) {
        navigate(location.hash || '#overview');
      }
    });

    applyTheme();
    updateCountdown();
    updateBadges();

    document.getElementById('themeToggle').addEventListener('click', () => {
      S().theme = S().theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      window.CO_SYNC.touch();
    });
    document.getElementById('cloudBtn').addEventListener('click', openCloudDialog);
    document.getElementById('menuToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('backdrop').classList.toggle('show');
    });
    document.getElementById('backdrop').addEventListener('click', closeSidebar);
    document.getElementById('importer').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        window.CO_SYNC.importBackup(await f.text());
        toast('备份导入成功！');
      } catch (err) {
        toast('导入失败：' + err.message);
      }
      e.target.value = '';
    });

    window.addEventListener('hashchange', () => navigate(location.hash || '#overview'));
    navigate(location.hash || '#overview');
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { renderMath, toast, navigate };
})();
