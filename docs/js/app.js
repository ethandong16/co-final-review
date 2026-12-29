// Main SPA Controller — Warm Paper Editorial Handout Edition
// Preserves all routes, data files, 6-in-1 tools, mock exams, question bank, and CO_SYNC logic
window.CO_APP = (function () {
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Convert inline `code` snippets to <code>...</code> while leaving $...$ / $$...$$ math untouched
  function backticksOutsideMath(text) {
    const parts = String(text).split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
    return parts
      .map((part, idx) => (idx % 2 === 1 ? part : part.replace(/`([^`\n]+)`/g, '<code>$1</code>')))
      .join('');
  }

  // Plain text (stems / options): escape HTML + render inline backticks outside math
  function escRich(s) {
    return backticksOutsideMath(esc(s));
  }

  // Trusted data-file rich HTML: preserve standard formatting tags, escape all non-HTML < and >,
  // render inline backticks outside math, and strip decorative warning emoji noise
  const ALLOWED_TAG_RE = /<\/?(?:strong|b|em|i|code|br|small|span|sub|sup)(?:\s+[^<>]*)?\/?>/gi;
  function richHtml(raw) {
    if (raw == null) return '';
    const tokens = [];
    let s = String(raw).replace(/⚠️\s*/g, '');
    s = s.replace(ALLOWED_TAG_RE, (tag) => {
      const idx = tokens.length;
      tokens.push(tag);
      return `\u0000T${idx}\u0000`;
    });
    s = s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    s = backticksOutsideMath(s);
    return s.replace(/\u0000T(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  }

  const CARET_SVG =
    '<svg class="fold-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>';
  const CHEVRON_SVG =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>';

  function foldHtml(title, bodyHtml, { open = false, id = '', hint = '' } = {}) {
    const idAttr = id ? ` id="${esc(id)}"` : '';
    const openAttr = open ? ' open' : '';
    const hintHtml = hint ? `<span class="fold-hint">${esc(hint)}</span>` : '';
    return `<details class="fold"${idAttr}${openAttr}>
      <summary><span class="fold-summary-main">${CARET_SVG}<span>${title}</span></span>${hintHtml}</summary>
      <div class="fold-body">${bodyHtml}</div>
    </details>`;
  }

  const CH_LABELS = {
    ch1: '第1章 概述',
    ch2: '第2章 运算',
    ch3: '第3章 总线',
    ch4: '第4章 存储',
    ch5: '第5章 指令',
    ch6: '第6章 I/O',
  };
  const CH_SHORT = {
    ch1: '第一章 · 系统概述',
    ch2: '第二章 · 数据与运算',
    ch3: '第三章 · 系统总线',
    ch4: '第四章 · 存储系统',
    ch5: '第五章 · 指令系统',
    ch6: '第六章 · 输入输出',
  };
  const TYPE_LABELS = {
    choice: '单选题',
    multi: '多选题',
    tf: '判断题',
    fill: '填空题',
    short: '简答题',
  };
  const BIG_SHORT = {
    mul: '原码乘',
    fp: '浮点',
    mem: '主存',
    cache: 'Cache',
    isa: '指令',
  };
  const BIG_CHEAT_MAP = {
    mul: ['cs-codes', 'cs-fp'],
    fp: ['cs-fp'],
    mem: ['cs-mem'],
    cache: ['cs-mem'],
    isa: ['cs-isa'],
  };
  const CH_CHEAT_MAP = {
    ch1: [],
    ch2: ['cs-codes', 'cs-fp'],
    ch3: ['cs-bus'],
    ch4: ['cs-mem'],
    ch5: ['cs-isa'],
    ch6: ['cs-io'],
  };

  let curRoute = 'big';
  let curParams = new URLSearchParams();
  let lastTopHash = '#big';
  let backTargetHash = '#big';
  let mockTimer = null;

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

  function getDaysLeftText() {
    const target = new Date(window.CO_PLAN.examDate).getTime();
    const diff = target - Date.now();
    const days = Math.max(0, Math.ceil(diff / 86400000));
    return days > 0 ? `距 1.8 考试 ${days} 天` : '1.8 考试冲刺日';
  }

  function updateCountdown() {
    const txt = getDaysLeftText();
    const el = document.getElementById('countdownText');
    if (el) el.textContent = txt;
  }

  function updateBadges() {
    const st = S();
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

    const pct = Math.round(
      ((doneTasks + masteredSections + doneBig) / Math.max(1, allTasks.length + totalSections + allBig.length)) * 100
    );
    const pt = document.getElementById('globalProgressText');
    const pf = document.getElementById('globalProgressFill');
    if (pt) pt.textContent = pct + '%';
    if (pf) pf.style.width = pct + '%';

    // Sync mobile bottom drawer stats
    const sLine = document.getElementById('sheetStatusLine');
    if (sLine) sLine.textContent = `${getDaysLeftText()} · 综合进度 ${pct}%`;
    const sTask = document.getElementById('sheetTasksStat');
    if (sTask) sTask.textContent = `${doneTasks}/${allTasks.length}`;
    const sBank = document.getElementById('sheetBankStat');
    if (sBank) sBank.textContent = `${okQ}/${totalQ}`;
    const sWrong = document.getElementById('sheetWrongStat');
    if (sWrong) sWrong.textContent = `${wrongQ} 题`;
  }

  function closeMoreDrawer() {
    const drawer = document.getElementById('moreDrawer');
    const bd = document.getElementById('moreBackdrop');
    const btn = document.getElementById('moreTabBtn');
    if (drawer) drawer.hidden = true;
    if (bd) bd.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function toggleMoreDrawer(force) {
    const drawer = document.getElementById('moreDrawer');
    const bd = document.getElementById('moreBackdrop');
    const btn = document.getElementById('moreTabBtn');
    if (!drawer || !bd || !btn) return;
    const willOpen = force !== undefined ? force : drawer.hidden;
    drawer.hidden = !willOpen;
    bd.hidden = !willOpen;
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function updateTopbarAndNav(routeKey) {
    // Sidebar active state
    document.querySelectorAll('.nav-item').forEach((a) => {
      const r = a.dataset.route;
      const match =
        routeKey === 'bank' && curParams.get('onlyWrong') === '1'
          ? r === 'wrong'
          : r === routeKey;
      a.classList.toggle('active', match);
    });

    // Bottom 4-tab bar active state
    const activeTab =
      routeKey === 'big'
        ? 'big'
        : routeKey === 'chapters' || window.CO_CHAPTERS[routeKey]
        ? 'chapters'
        : routeKey === 'tools'
        ? 'tools'
        : 'more';
    document.querySelectorAll('.tabbar-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.tab === activeTab);
    });

    // Track last top-level tab for deterministic subpage Back navigation
    if (routeKey === 'big' || routeKey === 'chapters' || routeKey === 'tools') {
      lastTopHash = location.hash || `#${routeKey}`;
    }

    const backBtn = document.getElementById('backBtn');
    const brand = document.getElementById('topbarBrand');
    const titleEl = document.getElementById('topbarTitle');
    if (!backBtn || !brand || !titleEl) return;

    let subTitle = '';
    if (window.CO_CHAPTERS[routeKey]) {
      subTitle = CH_SHORT[routeKey] || window.CO_CHAPTERS[routeKey].num;
      backTargetHash = '#chapters';
    } else if (routeKey === 'mocks' && curParams.get('paper')) {
      subTitle = `仿真模拟卷 ${curParams.get('paper')}`;
      backTargetHash = '#mocks';
    } else if (routeKey === 'overview') {
      subTitle = '11 天复习路线';
      backTargetHash = lastTopHash;
    } else if (routeKey === 'bank') {
      subTitle = curParams.get('onlyWrong') === '1' ? '个人错题本' : '223 题刷题库';
      backTargetHash = lastTopHash;
    } else if (routeKey === 'mocks') {
      subTitle = '闭卷仿真模拟卷';
      backTargetHash = lastTopHash;
    } else if (routeKey === 'cheatsheet') {
      subTitle = '考前急救总表';
      backTargetHash = lastTopHash;
    }

    const isSub = Boolean(subTitle);
    backBtn.hidden = !isSub;
    titleEl.hidden = !isSub;
    brand.hidden = isSub;
    if (isSub) {
      titleEl.textContent = subTitle;
    } else {
      brand.textContent =
        routeKey === 'big'
          ? '计组讲义 · 核心大题'
          : routeKey === 'chapters'
          ? '计组讲义 · 章节总览'
          : '计组讲义 · 交互工具';
    }
  }

  function renderCheatTableHtml(cs) {
    return `
      <div class="table-wrap"><table>
        <thead><tr>${cs.table.headers.map((h) => `<th>${richHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${cs.table.rows.map((r) => `<tr>${r.map((c) => `<td>${richHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <div class="trap-box"><strong class="label">速记提示：</strong>${richHtml(cs.tip)}</div>`;
  }

  function mountCol(main, html) {
    main.innerHTML = `<div class="article-col">${html}</div>`;
    return main.firstElementChild;
  }

  function navigate(hash) {
    const clean = (hash || '#big').replace(/^#/, '');
    const [path, qs] = clean.split('?');
    curRoute = path || 'big';
    curParams = new URLSearchParams(qs || '');
    clearInterval(mockTimer);
    mockTimer = null;
    closeMoreDrawer();
    updateTopbarAndNav(curRoute);

    const main = document.getElementById('mainContent');
    if (curRoute === 'big') renderBig(main);
    else if (curRoute === 'chapters') renderChapters(main);
    else if (curRoute === 'tools') {
      const col = mountCol(main, '');
      window.CO_TOOLS.mount(col, curParams.get('tab') || 'mul', window._pendingToolPreset || null);
      window._pendingToolPreset = null;
    } else if (window.CO_CHAPTERS[curRoute]) renderChapter(main, window.CO_CHAPTERS[curRoute]);
    else if (curRoute === 'overview') renderOverview(main);
    else if (curRoute === 'cheatsheet') renderCheatSheet(main);
    else if (curRoute === 'bank') renderBank(main);
    else if (curRoute === 'mocks') renderMocks(main);
    else renderBig(main);

    updateBadges();
    renderMath(main);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== VIEW: CORE BIG PROBLEMS (DEFAULT TAB 1) ====================
  function renderBig(main) {
    const st = S();
    const mods = window.CO_BIG.modules;
    const focusParam = curParams.get('focus') || 'mul';
    const mod = mods.find((m) => m.id === focusParam) || mods[0];
    const doneInMod = mod.problems.filter((p) => st.big[p.id]?.done).length;
    const cheatIds = BIG_CHEAT_MAP[mod.id] || [];
    const sheets = window.CO_PLAN.cheatSheets.filter((cs) => cheatIds.includes(cs.id));

    const segHtml = `
      <div class="seg-bar" style="--seg-cols:${mods.length}" role="tablist" aria-label="核心大题专题切换">
        ${mods
          .map(
            (m) => `<button type="button" class="seg-btn ${m.id === mod.id ? 'active' : ''}" role="tab" aria-selected="${
              m.id === mod.id ? 'true' : 'false'
            }" data-big-tab="${m.id}">${BIG_SHORT[m.id] || m.id}</button>`
          )
          .join('')}
      </div>`;

    const sopHtml = `
      <section class="section-block">
        <div class="section-head-row" style="margin-bottom:8px">
          <h2 style="margin:0;font-size:16.5px">破题思路与答题 SOP</h2>
          <span class="section-kicker-inline">做题逐项自检</span>
        </div>
        <ul class="sop-list">
          ${mod.sop
            .map((line, i) => {
              const rec = st.big[mod.id] || {};
              const ck = !!(rec.steps && rec.steps[i]);
              return `<li><input type="checkbox" data-sop="${mod.id}:${i}" ${ck ? 'checked' : ''} /><span>${richHtml(line)}</span></li>`;
            })
            .join('')}
        </ul>
      </section>`;

    const trapsHtml = `
      <div class="trap-box">
        <strong class="label">高频易错红榜</strong>
        <ul class="point-list" style="margin:6px 0 0">${mod.traps.map((t) => `<li>${richHtml(t)}</li>`).join('')}</ul>
      </div>`;

    const problemsHtml = `
      <section class="section-block">
        <div class="section-head-row" style="margin-bottom:8px">
          <h2 style="margin:0;font-size:16.5px">母题与变式演练</h2>
          <span class="section-kicker-inline tabular">已通关 ${doneInMod}/${mod.problems.length}</span>
        </div>
        ${mod.problems
          .map((p) => {
            const rec = st.big[p.id] || {};
            const stepsList = `<ol class="point-list">${p.steps.map((s) => `<li>${richHtml(s)}</li>`).join('')}</ol>`;
            const inner = `
              <div class="problem-meta">
                <span class="problem-source">${esc(p.source)}</span>
                <div class="btn-row">
                  ${p.preset ? `<button type="button" class="btn sm ghost" data-inline-preset='${esc(JSON.stringify(p.preset))}'>载入演算器</button>` : ''}
                  <button type="button" class="btn sm ${rec.done ? 'ok' : ''}" data-big-done="${p.id}">${rec.done ? '✓ 已通关' : '标记通关'}</button>
                </div>
              </div>
              <div class="problem-stem">${richHtml(p.title)}</div>
              ${foldHtml('规范标答与分步验算', stepsList, { hint: `${p.steps.length} 步` })}`;
            if (p.collapsible) {
              return `<div class="problem-block">${foldHtml(`选学拓展：${esc(p.source)}`, inner, { hint: '防冷门' })}</div>`;
            }
            return `<article class="problem-block">${inner}</article>`;
          })
          .join('')}
        ${trapsHtml}
      </section>`;

    const toolAndSheetHtml = `
      <section class="section-block">
        ${foldHtml('交互步进演算器（在线手算核对）', '<div id="bigInlineTool"></div>', {
          id: 'bigToolFold',
          hint: '展开演算',
        })}
        ${
          sheets.length
            ? foldHtml(
                '速查抄录（本专题易混对照表）',
                sheets
                  .map(
                    (cs) => `
                  <h3 class="subhead" style="margin-top:8px">${esc(cs.title)}</h3>
                  ${renderCheatTableHtml(cs)}`
                  )
                  .join(''),
                { hint: `${sheets.length} 张表` }
              )
            : ''
        }
      </section>`;

    const col = mountCol(
      main,
      `${segHtml}
      <div class="page-head">
        <h1>${esc(mod.title)}</h1>
        <div class="meta-line">
          <span class="${mod.hot ? 'meta-warn' : 'meta-accent'}">${esc(mod.tag)}</span>
          <span class="meta-sep">·</span>
          <span class="tabular">已通关 ${doneInMod}/${mod.problems.length}</span>
          <span class="meta-sep">·</span>
          <a href="#${mod.chapter}">回看${CH_LABELS[mod.chapter]}原理</a>
          <span class="meta-sep">·</span>
          <a href="#tools?tab=${mod.toolTab}">独立工具页</a>
        </div>
      </div>
      ${sopHtml}
      ${problemsHtml}
      ${toolAndSheetHtml}`
    );

    // Switch topic via single-line segmented bar
    col.querySelectorAll('[data-big-tab]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const nextId = btn.dataset.bigTab;
        if (nextId !== mod.id) {
          location.hash = `#big?focus=${nextId}`;
        }
      })
    );

    // SOP checklist persistence
    col.querySelectorAll('[data-sop]').forEach((cb) =>
      cb.addEventListener('change', () => {
        const [mid, idx] = cb.dataset.sop.split(':');
        if (!S().big[mid]) S().big[mid] = { steps: {}, done: false };
        if (!S().big[mid].steps) S().big[mid].steps = {};
        S().big[mid].steps[idx] = cb.checked;
        window.CO_SYNC.touch();
      })
    );

    // Done toggle
    col.querySelectorAll('[data-big-done]').forEach((btn) =>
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

    // Lazy-mount inline interactive calculator inside <details>
    const toolFold = col.querySelector('#bigToolFold');
    const toolHost = col.querySelector('#bigInlineTool');
    let toolMounted = false;
    const ensureInlineTool = (preset = null) => {
      if (!toolHost) return;
      if (!toolMounted || preset) {
        window.CO_TOOLS.mountSingle(toolHost, mod.toolTab, preset);
        toolMounted = true;
      }
    };
    toolFold?.addEventListener('toggle', () => {
      if (toolFold.open) ensureInlineTool(null);
    });

    col.querySelectorAll('[data-inline-preset]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const preset = JSON.parse(btn.dataset.inlinePreset);
        if (toolFold) {
          toolFold.open = true;
          ensureInlineTool(preset);
          toolFold.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      })
    );
  }

  // ==================== VIEW: CHAPTERS INDEX (TAB 2) ====================
  function renderChapters(main) {
    const st = S();
    const order = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'];
    let totalSec = 0;
    let doneSec = 0;
    const rowsHtml = order
      .map((cid) => {
        const ch = window.CO_CHAPTERS[cid];
        const secs = ch.sections.filter((s) => !s.collapsible);
        const m = secs.filter((s) => st.mastery[s.id] === 2).length;
        totalSec += secs.length;
        doneSec += m;
        return `
          <a class="chapter-row" href="#${cid}">
            <div class="chapter-row-main">
              <div class="chapter-row-title">${esc(ch.num)} · ${esc(ch.title)}</div>
              <div class="chapter-row-desc">${esc(ch.weight)} · ${esc(ch.pptRef)}</div>
            </div>
            <div class="chapter-row-right tabular">
              <span class="${m === secs.length && secs.length > 0 ? 'meta-accent' : ''}">${m}/${secs.length}</span>
              ${CHEVRON_SVG}
            </div>
          </a>`;
      })
      .join('');

    mountCol(
      main,
      `<div class="page-head">
        <h1>六章原理精讲总览</h1>
        <div class="meta-line">
          <span class="tabular">已掌握 ${doneSec}/${totalSec} 节</span>
          <span class="meta-sep">·</span>
          <span>紧贴 71 页期末复习 PPT</span>
          <span class="meta-sep">·</span>
          <span>第七章流水线未讲授</span>
        </div>
      </div>

      <div class="chapter-list">${rowsHtml}</div>

      <section class="section-block">
        <div class="section-head">
          <h2>配套刷题与速查</h2>
        </div>
        <div class="btn-row">
          <a class="btn sm primary" href="#bank">223 题全解析刷题库</a>
          <a class="btn sm" href="#overview">11 天复习路线</a>
          <a class="btn sm" href="#cheatsheet">考前急救总表</a>
          <a class="btn sm" href="#mocks">闭卷仿真模考</a>
        </div>
      </section>`
    );
  }

  // ==================== VIEW: SINGLE CHAPTER ARTICLE ====================
  function renderChapter(main, ch) {
    const st = S();
    const order = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'];
    const idx = order.indexOf(ch.id);
    const prev = idx > 0 ? order[idx - 1] : null;
    const next = idx < order.length - 1 ? order[idx + 1] : null;
    const chSheets = window.CO_PLAN.cheatSheets.filter((cs) => (CH_CHEAT_MAP[ch.id] || []).includes(cs.id));

    const toolLinks =
      ch.id === 'ch2'
        ? '<a class="btn sm" href="#tools?tab=mul">原码一位乘演算器</a><a class="btn sm" href="#tools?tab=fp">补码浮点演算器</a>'
        : ch.id === 'ch4'
        ? '<a class="btn sm" href="#tools?tab=mem">74LS138 连接器</a><a class="btn sm" href="#tools?tab=cache">Cache 计算器</a>'
        : ch.id === 'ch5'
        ? '<a class="btn sm" href="#tools?tab=isa">扩展操作码与相对寻址</a>'
        : '';

    const col = mountCol(
      main,
      `<div class="page-head">
        <h1>${esc(ch.title)}</h1>
        <div class="meta-line">
          <span class="meta-accent">${esc(ch.num)}</span>
          <span class="meta-sep">·</span>
          <span>${esc(ch.weight)}</span>
          <span class="meta-sep">·</span>
          <span>${esc(ch.pptRef)}</span>
        </div>
        <p class="page-summary">${richHtml(ch.summary)}</p>
        <div class="btn-row" style="margin-top:12px">
          <a class="btn sm primary" href="#bank?ch=${ch.id}">刷本章题库</a>
          ${toolLinks}
        </div>
      </div>

      ${ch.sections
        .map((sec) => {
          const m = st.mastery[sec.id] || 0;
          const bodyHtml = `
            <div class="why-box"><strong class="label">底层直觉（Why）：</strong>${richHtml(sec.why)}</div>
            <ul class="point-list">${sec.points.map((p) => `<li>${richHtml(p)}</li>`).join('')}</ul>
            ${sec.svg ? `<div class="diagram-wrap">${sec.svg}</div>` : ''}
            <div class="trap-box"><strong class="label">考场易错点：</strong>${richHtml(sec.trap)}</div>`;

          if (sec.collapsible) {
            return `<section class="section-block">${foldHtml(esc(sec.title), bodyHtml, { hint: sec.badge })}</section>`;
          }
          const hotBadge = sec.badge.includes('必考') || sec.badge.includes('压轴');
          return `
            <section class="section-block">
              <div class="section-head">
                <h2>${esc(sec.title)}</h2>
                <div class="section-head-row">
                  <span class="section-kicker-inline ${hotBadge ? 'warn' : ''}">${esc(sec.badge)}</span>
                  <div class="mastery-bar" data-sec="${sec.id}" role="group" aria-label="掌握度标记">
                    <button type="button" data-v="0" class="${m === 0 ? 'on-0' : ''}">未看</button>
                    <button type="button" data-v="1" class="${m === 1 ? 'on-1' : ''}">复盘</button>
                    <button type="button" data-v="2" class="${m === 2 ? 'on-2' : ''}">已会</button>
                  </div>
                </div>
              </div>
              ${bodyHtml}
            </section>`;
        })
        .join('')}

      ${
        chSheets.length
          ? `<section class="section-block">
              ${foldHtml(
                '本章速查抄录（易混对照表）',
                chSheets
                  .map(
                    (cs) => `
                  <h3 class="subhead" style="margin-top:8px">${esc(cs.title)}</h3>
                  ${renderCheatTableHtml(cs)}`
                  )
                  .join(''),
                { hint: `${chSheets.length} 张表` }
              )}
            </section>`
          : ''
      }

      <div class="pager-row">
        ${prev ? `<a class="btn sm" href="#${prev}">← ${CH_LABELS[prev]}</a>` : '<a class="btn sm" href="#chapters">← 章节总览</a>'}
        <a class="btn sm primary" href="#bank?ch=${ch.id}">刷本章题库</a>
        ${next ? `<a class="btn sm" href="#${next}">${CH_LABELS[next]} →</a>` : '<a class="btn sm" href="#big">核心大题 →</a>'}
      </div>`
    );

    col.querySelectorAll('.mastery-bar').forEach((bar) => {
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

  // ==================== VIEW: 11-DAY OVERVIEW ====================
  function renderOverview(main) {
    const st = S();
    const allTasks = window.CO_PLAN.days.flatMap((d) => d.tasks);
    const doneTasks = allTasks.filter((t) => st.tasks[t.id]).length;
    const okQ = window.CO_BANK.filter((q) => st.quiz[q.id]?.ok === true).length;
    const wrongQ = window.CO_BANK.filter((q) => st.quiz[q.id]?.wrong).length;
    const allBig = window.CO_BIG.modules.flatMap((m) => m.problems);
    const doneBig = allBig.filter((p) => st.big[p.id]?.done).length;

    const col = mountCol(
      main,
      `<div class="page-head">
        <h1>11 天碎片化复习路线</h1>
        <div class="meta-line">
          <span class="meta-warn">${getDaysLeftText()}</span>
          <span class="meta-sep">·</span>
          <span>12/28 至 1/8 · 每天 1–2 小时</span>
          <span class="meta-sep">·</span>
          <span class="tabular">错题本 ${wrongQ} 题</span>
        </div>
      </div>

      <div class="kpi-strip">
        <a class="kpi-cell" href="#bank">
          <span class="kpi-num">${okQ}<small>/${window.CO_BANK.length}</small></span>
          <span class="kpi-label">题库已答对</span>
        </a>
        <a class="kpi-cell" href="#big">
          <span class="kpi-num">${doneBig}<small>/${allBig.length}</small></span>
          <span class="kpi-label">核心大题通关</span>
        </a>
        <a class="kpi-cell" href="#tools">
          <span class="kpi-num">${doneTasks}<small>/${allTasks.length}</small></span>
          <span class="kpi-label">微任务完成</span>
        </a>
      </div>

      ${foldHtml(
        '考情权重与三档优先级说明',
        window.CO_PLAN.highlights
          .map(
            (h) => `
          <div style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
              <strong>${esc(h.title)}</strong>
              <span class="${h.tone === 'hot' || h.tone === 'amber' ? 'meta-warn' : 'meta-accent'}" style="font-size:12.5px">${esc(h.badge)}</span>
            </div>
            <p class="page-summary" style="margin:4px 0 6px;font-size:13.5px">${richHtml(h.desc)}</p>
            <a href="#${h.route}" style="font-size:13px">前往对应模块 →</a>
          </div>`
          )
          .join(''),
        { hint: '3 档重点' }
      )}

      <div style="margin-top:14px">
        ${window.CO_PLAN.days
          .map((d) => {
            const done = d.tasks.filter((t) => st.tasks[t.id]).length;
            return `
              <section class="day-block">
                <div class="day-head">
                  <div class="day-title">
                    <span class="day-date">${esc(d.day)} · ${esc(d.date)}</span>
                    <span>${esc(d.focus)}</span>
                  </div>
                  <span class="day-meta tabular">${esc(d.duration)} · ${done}/${d.tasks.length}</span>
                </div>
                ${d.tasks
                  .map((t) => {
                    const ck = !!st.tasks[t.id];
                    return `
                      <label class="task-item ${ck ? 'done' : ''}">
                        <input type="checkbox" data-task="${t.id}" ${ck ? 'checked' : ''} />
                        <span class="task-text">${richHtml(t.title)} <span class="txt-muted tabular" style="font-size:12px">(${t.mins}m)</span></span>
                        <a class="task-link" href="#${t.route}">前往 →</a>
                      </label>`;
                  })
                  .join('')}
              </section>`;
          })
          .join('')}
      </div>`
    );

    col.querySelectorAll('[data-task]').forEach((cb) =>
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
    const col = mountCol(
      main,
      `<div class="page-head">
        <h1>考前 15 分钟急救总表</h1>
        <div class="meta-line">
          <span>6 张高频易混对照表，默认折叠按需展开</span>
          <span class="meta-sep">·</span>
          <button type="button" class="btn sm ghost" id="toggleAllSheets">全部展开</button>
          <button type="button" class="btn sm" onclick="window.print()">打印本页</button>
        </div>
      </div>
      <div>
        ${window.CO_PLAN.cheatSheets
          .map((cs) => foldHtml(esc(cs.title), renderCheatTableHtml(cs), { hint: cs.tag }))
          .join('')}
      </div>`
    );

    let allOpen = false;
    col.querySelector('#toggleAllSheets')?.addEventListener('click', (e) => {
      allOpen = !allOpen;
      col.querySelectorAll('details.fold').forEach((d) => (d.open = allOpen));
      e.target.textContent = allOpen ? '全部折叠' : '全部展开';
    });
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

    const col = mountCol(
      main,
      `<div class="page-head">
        <h1>${onlyWrong ? '个人错题本' : '223 题全解析刷题库'}</h1>
        <div class="meta-line">
          <span class="meta-accent tabular">当前筛选 ${filtered.length} 题（已答对 ${totalDone} 题）</span>
          <span class="meta-sep">·</span>
          <span>150 复习题库 + 73 章节测试精选</span>
        </div>
      </div>

      <div class="filter-bar">
        <select id="fCh" aria-label="按章节筛选">
          <option value="all" ${ch === 'all' ? 'selected' : ''}>全部章节</option>
          ${Object.entries(CH_LABELS).map(([k, v]) => `<option value="${k}" ${ch === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <select id="fType" aria-label="按题型筛选">
          <option value="all" ${type === 'all' ? 'selected' : ''}>全部题型</option>
          ${Object.entries(TYPE_LABELS).map(([k, v]) => `<option value="${k}" ${type === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <label class="filter-check">
          <input type="checkbox" id="fWrong" ${onlyWrong ? 'checked' : ''} /> 仅错题本
        </label>
        <label class="filter-check">
          <input type="checkbox" id="fUndo" ${onlyUndo ? 'checked' : ''} /> 隐藏已答对
        </label>
        <input type="search" id="fSearch" placeholder="搜关键词（如 74LS138 / DMA / 补码）…" value="${esc(curParams.get('q') || '')}" />
        <button type="button" class="btn sm" id="fResetBtn">重置</button>
      </div>

      ${
        filtered.length === 0
          ? `<div style="text-align:center;padding:36px 0">
              <h3 style="margin:0 0 6px">${onlyWrong ? '错题本目前为空' : '没有符合条件的题目'}</h3>
              <p class="page-summary" style="margin:0 0 14px">${
                onlyWrong ? '做错或手动标记的题目会自动收集到这里，攻克后可移出。' : '试着切换章节或清空关键词。'
              }</p>
              <a class="btn primary sm" href="#bank">查看全部 223 题</a>
            </div>`
          : filtered.map((q, i) => renderQuestionCard(q, i + 1, st.quiz[q.id])).join('')
      }`
    );

    const applyFilter = () => {
      const p = new URLSearchParams();
      const vCh = col.querySelector('#fCh').value;
      const vTy = col.querySelector('#fType').value;
      const vWr = col.querySelector('#fWrong').checked;
      const vUn = col.querySelector('#fUndo').checked;
      const vKw = col.querySelector('#fSearch').value.trim();
      if (vCh !== 'all') p.set('ch', vCh);
      if (vTy !== 'all') p.set('type', vTy);
      if (vWr) p.set('onlyWrong', '1');
      if (vUn) p.set('onlyUndo', '1');
      if (vKw) p.set('q', vKw);
      const qs = p.toString();
      location.hash = qs ? `#bank?${qs}` : '#bank';
    };

    col.querySelectorAll('#fCh,#fType,#fWrong,#fUndo').forEach((el) => el.addEventListener('change', applyFilter));
    let searchT = null;
    col.querySelector('#fSearch').addEventListener('input', () => {
      clearTimeout(searchT);
      searchT = setTimeout(applyFilter, 260);
    });
    col.querySelector('#fResetBtn').addEventListener('click', () => (location.hash = '#bank'));

    bindQuestionHandlers(col);
  }

  function renderQuestionCard(q, num, rec) {
    const answered = rec && rec.ok !== undefined && rec.ok !== null;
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
            return `<button type="button" class="opt-btn ${oc}" data-choice="${q.id}:${letter}">${escRich(opt)}</button>`;
          })
          .join('')}
      </div>`;
    } else if (q.type === 'tf') {
      const tfOpts = [
        ['T', '正确'],
        ['F', '错误'],
      ];
      body = `<div class="btn-row">
        ${tfOpts
          .map(([v, label]) => {
            let oc = '';
            if (answered) {
              if (v === q.ans) oc = 'right';
              else if (rec.ans === v) oc = 'wrong';
            }
            return `<button type="button" class="opt-btn ${oc}" style="width:auto;min-width:110px;justify-content:center" data-choice="${q.id}:${v}">${label}</button>`;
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
            return `<button type="button" class="opt-btn ${oc}" data-multi-toggle="${q.id}:${letter}">${escRich(opt)}</button>`;
          })
          .join('')}
      </div>
      <div class="btn-row" style="margin-top:10px">
        <button type="button" class="btn sm primary" data-multi-submit="${q.id}">提交多选核对</button>
      </div>`;
    } else if (q.type === 'fill') {
      body = `
        <div class="btn-row">
          <input class="fill-input" placeholder="输入答案（多空用空格或分号隔开）…" data-fill-input="${q.id}" value="${esc(rec?.ans || '')}" />
          <button type="button" class="btn sm primary" data-fill-check="${q.id}">核对</button>
          <button type="button" class="btn sm" data-self-ok="${q.id}:1">写对了</button>
          <button type="button" class="btn sm danger" data-self-ok="${q.id}:0">记错题</button>
        </div>`;
    } else if (q.type === 'short') {
      const ansBody = `
        <div style="line-height:1.75">${richHtml(q.ans)}</div>
        <div class="kw-list">${(q.kw || []).map((k) => `<span class="kw-item">${esc(k)}</span>`).join('')}</div>
        <div class="btn-row" style="margin-top:12px">
          <button type="button" class="btn sm ok" data-self-ok="${q.id}:1">✓ 要点命中（已掌握）</button>
          <button type="button" class="btn sm danger" data-self-ok="${q.id}:0">有遗漏（记入错题）</button>
        </div>`;
      body = `
        <div class="field" style="margin-bottom:10px">
          <textarea data-short-note="${q.id}" placeholder="先自己口述或速记关键词（选填，自动同步）…">${esc(rec?.ans || '')}</textarea>
        </div>
        ${foldHtml('规范参考答案与采分关键词', ansBody, { open: Boolean(answered) })}`;
    }

    const expHtml =
      answered && q.type !== 'short'
        ? `<div class="exp-box">
            <span class="${rec.ok ? 'q-status-ok' : 'q-status-wrong'}">${rec.ok ? '✓ 回答正确' : '× 回答有误'}</span>
            <span class="meta-sep">·</span>
            <span>标准答案：<strong>${escRich(q.ans)}</strong></span>
            <div style="margin-top:6px">${richHtml(q.exp)}</div>
          </div>`
        : '';

    const statusBadge = answered
      ? `<span class="${rec.ok ? 'q-status-ok' : 'q-status-wrong'}">${rec.ok ? '✓ 已答对' : '× 待复盘'}</span>`
      : '';

    return `
      <article class="q-item" id="card-${q.id}" data-q-num="${num}">
        <div class="q-top">
          <span class="q-num">#${num}</span>
          <span>${CH_LABELS[q.ch]}</span>
          <span class="meta-sep">·</span>
          <span>${TYPE_LABELS[q.type]}</span>
          <span class="meta-sep">·</span>
          <span>${esc(q.src)}</span>
          ${statusBadge ? `<span class="meta-sep">·</span>${statusBadge}` : ''}
          <button type="button" class="btn sm ghost" style="margin-left:auto" data-toggle-wrong="${q.id}">
            ${rec && rec.wrong ? '移出错题本' : '加入错题本'}
          </button>
        </div>
        <div class="q-stem">${escRich(q.q)}</div>
        ${body}
        ${expHtml}
      </article>`;
  }

  function refreshSingleCard(qId) {
    const q = window.CO_BANK.find((x) => x.id === qId);
    const oldEl = document.getElementById(`card-${qId}`);
    if (!q || !oldEl) return;
    const num = oldEl.dataset.qNum || '1';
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
      mountCol(
        main,
        `<div class="page-head">
          <h1>闭卷仿真模拟卷</h1>
          <div class="meta-line">
            <span>限时 100 分钟 · 满分 100 分</span>
            <span class="meta-sep">·</span>
            <span>选择 30 + 判断 10 + 填空 15 + 简答 15 + 大题 30</span>
          </div>
        </div>
        ${['A', 'B']
          .map((k) => {
            const m = window.CO_BIG.mocks[k];
            const rec = st.mock[k];
            const totalScore = rec && rec.done ? Object.values(rec.scores || {}).reduce((a, b) => a + b, 0) : null;
            return `
              <section class="section-block">
                <div class="section-head">
                  <h2>${esc(m.title)}</h2>
                  <span class="section-kicker-inline ${k === 'B' ? 'warn' : ''}">100 分钟 · 100 分</span>
                </div>
                <p class="page-summary" style="margin:0 0 12px">${esc(m.subtitle)}</p>
                ${
                  totalScore !== null
                    ? `<div class="why-box">最近交卷成绩：<strong class="tabular">${totalScore} / 100 分</strong></div>`
                    : rec && !rec.done
                    ? `<div class="trap-box">正在作答中（进度已云端保存）</div>`
                    : ''
                }
                <div class="btn-row">
                  <a class="btn primary sm" href="#mocks?paper=${k}">${rec ? (rec.done ? '查看解析与复盘' : '继续作答') : '开始闭卷计时'}</a>
                </div>
              </section>`;
          })
          .join('')}`
      );
      return;
    }

    const paper = window.CO_BIG.mocks[paperKey];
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

    const col = mountCol(
      main,
      `<div class="mock-bar">
        <div style="min-width:0">
          <strong style="font-size:14.5px">${esc(paper.title)}</strong>
          <div id="mockSubline" style="font-size:12.5px;color:var(--text-muted)">${
            rec.done ? `当前核分总计：<strong class="tabular">${totalScore} / 100</strong>（可微调主观题得分）` : '客观题自动判分；主观题纸笔作答后交卷按采分点录分'
          }</div>
        </div>
        <div class="btn-row">
          <span class="timer-readout" id="mockClock">${fmtLeft()}</span>
          ${!rec.done ? `<button type="button" class="btn sm primary" id="mockSubmitBtn">交卷核分</button>` : `<button type="button" class="btn sm" id="mockRetryBtn">重新开考</button>`}
        </div>
      </div>

      ${paper.sections
        .map(
          (sec) => `
        <section class="section-block">
          <div class="section-head"><h2>${esc(sec.name)}</h2></div>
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
                      return `<button type="button" class="opt-btn ${cls}" ${rec.done ? 'disabled' : ''} data-mans="${it.id}:${l}">${escRich(o)}</button>`;
                    })
                    .join('')}
                </div>`;
              } else if (sec.type === 'tf') {
                inputHtml = `<div class="btn-row">
                  ${[
                    ['T', '正确'],
                    ['F', '错误'],
                  ]
                    .map(([v, lb]) => {
                      let cls = userAns === v ? 'picked' : '';
                      if (rec.done) {
                        if (v === it.ans) cls = 'right';
                        else if (userAns === v) cls = 'wrong';
                      }
                      return `<button type="button" class="opt-btn ${cls}" style="width:auto;min-width:104px;justify-content:center" ${rec.done ? 'disabled' : ''} data-mans="${it.id}:${v}">${lb}</button>`;
                    })
                    .join('')}
                </div>`;
              } else {
                inputHtml = `<div class="field"><textarea data-mtxt="${it.id}" ${rec.done ? 'readonly' : ''} placeholder="纸上作答或在此记录关键步骤与结果…">${esc(userAns)}</textarea></div>`;
              }

              const reviewHtml = rec.done
                ? `<div class="exp-box">
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center">
                      <span><strong>标准答案：</strong>${escRich(it.ans)}</span>
                      ${
                        sec.type === 'choice' || sec.type === 'tf'
                          ? `<span class="tabular ${sc > 0 ? 'q-status-ok' : 'q-status-wrong'}">得分 ${sc ?? 0}/${sec.pointsPer}</span>`
                          : `<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px">
                              自评得分：<input class="score-input" type="number" min="0" max="${sec.pointsPer}" step="0.5" value="${sc ?? 0}" data-mscore="${it.id}" /> / ${sec.pointsPer}
                            </label>`
                      }
                    </div>
                    <div style="margin-top:6px;color:var(--text-muted)">${richHtml(it.exp)}</div>
                  </div>`
                : '';

              return `<article class="q-item">
                <div class="q-stem">${i + 1}. ${escRich(it.q)}</div>
                ${inputHtml}
                ${reviewHtml}
              </article>`;
            })
            .join('')}
        </section>`
        )
        .join('')}`
    );

    if (!rec.done) {
      mockTimer = setInterval(() => {
        const el = document.getElementById('mockClock');
        if (el) el.textContent = fmtLeft();
      }, 1000);
    }

    col.querySelectorAll('[data-mans]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [qid, val] = btn.dataset.mans.split(':');
        rec.ans[qid] = val;
        window.CO_SYNC.touch();
        btn.parentElement.querySelectorAll('.opt-btn').forEach((b) => b.classList.toggle('picked', b === btn));
      })
    );
    col.querySelectorAll('[data-mtxt]').forEach((ta) =>
      ta.addEventListener('input', () => {
        rec.ans[ta.dataset.mtxt] = ta.value;
        window.CO_SYNC.touch();
      })
    );
    col.querySelector('#mockSubmitBtn')?.addEventListener('click', () => {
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
      toast('客观题已自动判分，请核对主观题并填入自评得分。');
      renderMocks(main);
      renderMath(main);
    });
    col.querySelector('#mockRetryBtn')?.addEventListener('click', () => {
      if (!confirm('确认重置本套模拟卷并重新开始 100 分钟倒计时？')) return;
      const now = Date.now();
      st.mock[paperKey] = { started: now, end: now + paper.durationMins * 60000, done: false, ans: {}, scores: {} };
      window.CO_SYNC.touch();
      renderMocks(main);
      renderMath(main);
    });
    col.querySelectorAll('[data-mscore]').forEach((inp) =>
      inp.addEventListener('input', () => {
        rec.scores[inp.dataset.mscore] = Math.max(0, Number(inp.value) || 0);
        window.CO_SYNC.touch();
        const tot = Object.values(rec.scores).reduce((a, b) => a + b, 0);
        const sub = col.querySelector('#mockSubline');
        if (sub) sub.innerHTML = `当前核分总计：<strong class="tabular">${tot} / 100</strong>（可微调主观题得分）`;
      })
    );
  }

  // ==================== ACCESS GATE & CLOUD SYNC DIALOG ====================
  let pendingWelcomeAuth = null;
  let onboardingNewUser = false;

  function getInviteFromUrl() {
    const qp = new URLSearchParams(location.search).get('invite');
    if (qp) return qp.trim();
    const m = location.hash.match(/invite=([A-Za-z0-9-]+)/);
    return m ? m[1].trim() : '';
  }

  function clearInviteFromUrl() {
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('invite')) {
        u.searchParams.delete('invite');
        history.replaceState(null, '', u.pathname + u.search + (u.hash || '#big'));
      }
    } catch {}
  }

  function fmtTs(ts) {
    if (!ts) return '—';
    const d = new Date(ts * 1000);
    return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  }

  function renderAccessGate(noticeMsg = '') {
    const gate = document.getElementById('accessGate');
    if (!gate) return;

    if (pendingWelcomeAuth) {
      const a = pendingWelcomeAuth;
      gate.innerHTML = `
        <div class="gate-card">
          <h1 class="gate-title">专属复习空间已创建</h1>
          <p class="gate-sub">你的刷题进度、错题本与模考记录将与他人完全隔离</p>
          <div class="gate-success-box">
            <div style="font-weight:600;color:var(--accent);margin-bottom:4px">请妥善保存你的 24 位个人同步码</div>
            <div style="font-size:12.5px;color:var(--text)">换设备或清除浏览器缓存后，凭此同步码登录即可找回全部进度。</div>
            <input id="welcomeSyncCode" class="sync-code-box" readonly value="${esc(a.code)}" style="margin-bottom:8px" />
            <div class="btn-row">
              <button type="button" class="btn sm primary" id="copyWelcomeCodeBtn">复制个人同步码</button>
            </div>
          </div>
          <div id="gateMsg" class="gate-msg ok"></div>
          <button type="button" class="btn primary" id="enterWorkbenchBtn" style="width:100%;margin-top:8px">我已保存，进入讲义</button>
        </div>`;

      gate.querySelector('#copyWelcomeCodeBtn').addEventListener('click', async () => {
        const val = gate.querySelector('#welcomeSyncCode').value;
        try {
          await navigator.clipboard.writeText(val);
          gate.querySelector('#gateMsg').textContent = '已复制到剪贴板，建议存入备忘录。';
        } catch {
          gate.querySelector('#welcomeSyncCode').select();
          gate.querySelector('#gateMsg').textContent = '已选中，请按 Ctrl+C 复制。';
        }
      });

      gate.querySelector('#enterWorkbenchBtn').addEventListener('click', () => {
        pendingWelcomeAuth = null;
        clearInviteFromUrl();
        syncGateState();
      });
      return;
    }

    const urlInvite = getInviteFromUrl();
    const initialTab = urlInvite ? 'invite' : 'login';

    gate.innerHTML = `
      <div class="gate-card">
        <h1 class="gate-title">计算机组成原理 · 复习讲义</h1>
        <p class="gate-sub">受邀访问 · 个人独立隔离空间</p>
        <div class="gate-tabs" role="tablist">
          <button type="button" class="gate-tab ${initialTab === 'invite' ? 'active' : ''}" data-gate-tab="invite">凭邀请码加入</button>
          <button type="button" class="gate-tab ${initialTab === 'login' ? 'active' : ''}" data-gate-tab="login">已有同步码登录</button>
        </div>

        <div id="gatePanelInvite" style="display:${initialTab === 'invite' ? 'block' : 'none'}">
          <div class="gate-field">
            <label for="gateInviteInput">12 位邀请码</label>
            <input id="gateInviteInput" class="gate-input mono" placeholder="XXXX-XXXX-XXXX" value="${esc(urlInvite)}" autocomplete="off" />
          </div>
          <div class="gate-field">
            <label for="gateLabelInput">昵称或备注（可选）</label>
            <input id="gateLabelInput" class="gate-input" placeholder="如：张三 / 我的平板" maxlength="24" autocomplete="off" />
          </div>
          <button type="button" class="btn primary" id="gateRedeemBtn" style="width:100%">兑换邀请码并进入</button>
        </div>

        <div id="gatePanelLogin" style="display:${initialTab === 'login' ? 'block' : 'none'}">
          <div class="gate-field">
            <label for="gateLoginInput">24 位个人同步码</label>
            <input id="gateLoginInput" class="gate-input mono" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" />
          </div>
          <button type="button" class="btn primary" id="gateLoginBtn" style="width:100%">登录我的专属空间</button>
        </div>

        <div id="gateMsg" class="gate-msg ${noticeMsg ? 'err' : ''}">${esc(noticeMsg)}</div>
        <div class="gate-foot">
          本站采用邀请制与 Cloudflare D1 隔离存储，服务端仅存同步码 SHA-256 摘要，每位同学的刷题、错题与模考记录完全隔离。
        </div>
      </div>`;

    const msgEl = gate.querySelector('#gateMsg');
    const setGateMsg = (text, kind = '') => {
      msgEl.className = 'gate-msg' + (kind ? ' ' + kind : '');
      msgEl.textContent = text;
    };

    gate.querySelectorAll('.gate-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.gateTab;
        gate.querySelectorAll('.gate-tab').forEach((b) => b.classList.toggle('active', b === btn));
        gate.querySelector('#gatePanelInvite').style.display = t === 'invite' ? 'block' : 'none';
        gate.querySelector('#gatePanelLogin').style.display = t === 'login' ? 'block' : 'none';
        setGateMsg('');
      });
    });

    const submitRedeem = async () => {
      const btn = gate.querySelector('#gateRedeemBtn');
      const inviteCode = gate.querySelector('#gateInviteInput').value.trim();
      const label = gate.querySelector('#gateLabelInput').value.trim();
      if (!inviteCode) return setGateMsg('请先输入 12 位邀请码。', 'err');
      btn.disabled = true;
      setGateMsg('正在核验邀请码并创建隔离空间…');
      onboardingNewUser = true;
      try {
        const created = await window.CO_SYNC.redeemInvite(inviteCode, label);
        pendingWelcomeAuth = created;
        onboardingNewUser = false;
        syncGateState();
      } catch (err) {
        onboardingNewUser = false;
        btn.disabled = false;
        setGateMsg(err.message, 'err');
      }
    };

    const submitLogin = async () => {
      const btn = gate.querySelector('#gateLoginBtn');
      const code = gate.querySelector('#gateLoginInput').value.trim();
      if (!code) return setGateMsg('请先粘贴 24 位个人同步码。', 'err');
      btn.disabled = true;
      setGateMsg('正在校验同步码并加载专属空间…');
      try {
        await window.CO_SYNC.loginWithCode(code);
        clearInviteFromUrl();
        toast('已加载你的专属空间');
      } catch (err) {
        btn.disabled = false;
        setGateMsg(err.message, 'err');
      }
    };

    gate.querySelector('#gateRedeemBtn').addEventListener('click', submitRedeem);
    gate.querySelector('#gateLoginBtn').addEventListener('click', submitLogin);
    gate.querySelector('#gateInviteInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitRedeem();
    });
    gate.querySelector('#gateLabelInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitRedeem();
    });
    gate.querySelector('#gateLoginInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitLogin();
    });
  }

  function syncGateState(noticeMsg = '') {
    const auth = window.CO_SYNC.getAuth();
    if (!auth || pendingWelcomeAuth) {
      document.body.classList.add('locked');
      closeMoreDrawer();
      const main = document.getElementById('mainContent');
      if (main) main.innerHTML = '';
      const dlg = document.getElementById('cloudDlg');
      if (dlg && dlg.open) dlg.close();
      renderAccessGate(noticeMsg);
      return;
    }
    document.body.classList.remove('locked');
    applyTheme();
    updateBadges();
    navigate(location.hash || '#big');
  }

  function openCloudDialog(activeTab = 'account') {
    const dlg = document.getElementById('cloudDlg');
    const auth = window.CO_SYNC.getAuth();
    if (!auth) {
      syncGateState();
      return;
    }
    const isAdmin = window.CO_SYNC.isAdmin();
    const tab = isAdmin && activeTab === 'invites' ? 'invites' : 'account';

    dlg.innerHTML = `
      <div class="dlg-head">
        <h2>个人隔离空间与云端同步</h2>
        <button type="button" class="icon-btn" id="dlgClose" aria-label="关闭">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>
          </svg>
        </button>
      </div>
      ${
        isAdmin
          ? `<div class="dlg-tabs">
              <button type="button" class="dlg-tab ${tab === 'account' ? 'active' : ''}" data-dlg-tab="account">我的空间与同步</button>
              <button type="button" class="dlg-tab ${tab === 'invites' ? 'active' : ''}" data-dlg-tab="invites">邀请与成员管理</button>
            </div>`
          : ''
      }
      <div class="dlg-body">
        ${
          tab === 'account'
            ? `
          <div id="syncStatusText" style="font-weight:600;color:var(--accent)"></div>
          <div class="dlg-block">
            <h3>我的专属档案（${esc(auth.id.slice(0, 6).toUpperCase())}${isAdmin ? ' · 管理员' : ' · 受邀成员'}）</h3>
            <p style="margin:0 0 6px;color:var(--text-muted)">在其他设备打开本站，选择「已有同步码登录」并粘贴下方 24 位同步码，即可实时双向同步。</p>
            <input id="mySyncCode" class="sync-code-box" readonly value="${esc(auth.code)}" />
            <div class="btn-row">
              <button type="button" class="btn sm primary" id="copyCodeBtn">复制个人同步码</button>
              <button type="button" class="btn sm" id="syncNowBtn">立即同步</button>
              <button type="button" class="btn sm danger" id="disconnectBtn">退出登录</button>
            </div>
            <div class="inline-edit-row">
              <input id="profileLabelInput" value="${esc(auth.label || '')}" placeholder="设置我的昵称/备注（可选）" maxlength="24" />
              <button type="button" class="btn sm" id="saveLabelBtn">保存昵称</button>
            </div>
          </div>
          <div id="dlgMsg" style="font-size:13px;color:var(--warn)"></div>
          <div class="dlg-block">
            <h3>本地 JSON 备份</h3>
            <div class="btn-row">
              <button type="button" class="btn sm" id="exportJsonBtn">导出备份 (.json)</button>
              <button type="button" class="btn sm" id="importJsonBtn">导入备份</button>
            </div>
          </div>`
            : `
          <div class="dlg-block">
            <h3>生成新邀请链接</h3>
            <p style="margin:0 0 8px;color:var(--text-muted)">对方点开链接即可创建各自完全隔离的复习空间。</p>
            <div class="invite-form-grid">
              <input id="invNote" placeholder="备注（如：张三 / 计科1班）" maxlength="40" />
              <select id="invMaxUses" title="可用次数">
                <option value="1" selected>限用 1 次（单人）</option>
                <option value="3">限用 3 次</option>
                <option value="5">限用 5 次</option>
                <option value="10">限用 10 次</option>
                <option value="30">限用 30 次</option>
              </select>
              <select id="invExpire" title="有效期">
                <option value="">永不过期</option>
                <option value="3">3 天内有效</option>
                <option value="7" selected>7 天内有效</option>
                <option value="30">30 天内有效</option>
              </select>
            </div>
            <button type="button" class="btn sm primary" id="createInviteBtn">生成邀请链接</button>
            <div id="newInviteResult" style="margin-top:10px"></div>
          </div>
          <div id="dlgMsg" style="font-size:13px;color:var(--warn)"></div>
          <div class="dlg-block">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <h3 style="margin:0">邀请码列表</h3>
              <button type="button" class="btn sm" id="refreshInvitesBtn">刷新</button>
            </div>
            <div id="inviteListBox" class="invite-list"><div style="color:var(--text-muted)">正在加载邀请列表…</div></div>
          </div>
          <div class="dlg-block">
            <h3 style="margin:0 0 6px">已加入成员（隔离空间）</h3>
            <div id="memberListBox" class="member-list"><div style="color:var(--text-muted)">正在加载成员列表…</div></div>
          </div>`
        }
      </div>`;

    window.CO_SYNC.updateCloudUI();
    if (!dlg.open) dlg.showModal();

    const setMsg = (m) => {
      const el = dlg.querySelector('#dlgMsg');
      if (el) el.textContent = m;
    };

    dlg.querySelector('#dlgClose').addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('.dlg-tab').forEach((btn) => {
      btn.addEventListener('click', () => openCloudDialog(btn.dataset.dlgTab));
    });

    if (tab === 'account') {
      dlg.querySelector('#exportJsonBtn').addEventListener('click', () => {
        window.CO_SYNC.exportBackup();
        toast('已导出 JSON 备份');
      });
      dlg.querySelector('#importJsonBtn').addEventListener('click', () => {
        dlg.close();
        document.getElementById('importer').click();
      });
      dlg.querySelector('#copyCodeBtn').addEventListener('click', async () => {
        const val = dlg.querySelector('#mySyncCode').value;
        try {
          await navigator.clipboard.writeText(val);
          setMsg('已复制到剪贴板，请妥善保存。');
        } catch {
          dlg.querySelector('#mySyncCode').select();
          setMsg('已选中，请按 Ctrl+C 复制。');
        }
      });
      dlg.querySelector('#syncNowBtn').addEventListener('click', async () => {
        setMsg('正在与云端核对…');
        const ok = await window.CO_SYNC.flush();
        setMsg(ok ? '已与云端保持一致。' : '暂时未连上云端，请稍后重试。');
      });
      dlg.querySelector('#saveLabelBtn').addEventListener('click', async (e) => {
        const val = dlg.querySelector('#profileLabelInput').value.trim();
        e.target.disabled = true;
        try {
          await window.CO_SYNC.updateLabel(val);
          setMsg('昵称已更新。');
          toast('昵称已保存');
        } catch (err) {
          setMsg(err.message);
        } finally {
          e.target.disabled = false;
        }
      });
      dlg.querySelector('#disconnectBtn').addEventListener('click', async () => {
        if (!confirm('确认已保存好 24 位个人同步码？退出后页面将锁定，可重新输入同步码或切换其他账号。')) return;
        await window.CO_SYNC.disconnect();
        toast('已退出登录');
      });
      return;
    }

    async function loadInvitesData() {
      const invBox = dlg.querySelector('#inviteListBox');
      const memBox = dlg.querySelector('#memberListBox');
      try {
        const data = await window.CO_SYNC.listInvites();
        const nowSec = Math.floor(Date.now() / 1000);
        if (!data.invites.length) {
          invBox.innerHTML = '<div style="color:var(--text-muted)">暂无邀请码，点击上方按钮生成。</div>';
        } else {
          invBox.innerHTML = data.invites
            .map((inv) => {
              const expired = inv.expiresAt && inv.expiresAt <= nowSec;
              const exhausted = inv.usedCount >= inv.maxUses;
              let status = '<span class="status-label">可用</span>';
              if (inv.revoked) status = '<span class="status-label warn">已吊销</span>';
              else if (expired) status = '<span class="status-label warn">已过期</span>';
              else if (exhausted) status = '<span class="status-label warn">已用完</span>';
              const active = !inv.revoked && !expired && !exhausted;
              return `
                <div class="invite-row">
                  <div class="invite-meta">
                    <div class="invite-code-line">
                      <code>${esc(inv.code)}</code>
                      ${status}
                      <span class="tabular">已用 ${inv.usedCount}/${inv.maxUses}</span>
                    </div>
                    <div style="color:var(--text-muted);margin-top:2px">
                      ${inv.note ? `备注：${esc(inv.note)} · ` : ''}创建于 ${fmtTs(inv.createdAt)}${inv.expiresAt ? ` · 截止 ${fmtTs(inv.expiresAt)}` : ''}
                    </div>
                  </div>
                  <div class="btn-row" style="flex-shrink:0">
                    ${active ? `<button type="button" class="btn sm" data-copy-inv="${esc(inv.code)}">复制链接</button>` : ''}
                    ${!inv.revoked ? `<button type="button" class="btn sm danger" data-revoke-inv="${esc(inv.id)}">吊销</button>` : ''}
                  </div>
                </div>`;
            })
            .join('');

          invBox.querySelectorAll('[data-copy-inv]').forEach((b) => {
            b.addEventListener('click', async () => {
              const link = window.CO_SYNC.buildInviteUrl(b.dataset.copyInv);
              try {
                await navigator.clipboard.writeText(link);
                toast('已复制邀请链接');
              } catch {
                setMsg('邀请链接：' + link);
              }
            });
          });
          invBox.querySelectorAll('[data-revoke-inv]').forEach((b) => {
            b.addEventListener('click', async () => {
              if (!confirm('确认吊销该邀请码？吊销后无法再用它注册新空间（已加入成员不受影响）。')) return;
              b.disabled = true;
              try {
                await window.CO_SYNC.revokeInvite(b.dataset.revokeInv);
                toast('已吊销邀请码');
                loadInvitesData();
              } catch (err) {
                setMsg(err.message);
                b.disabled = false;
              }
            });
          });
        }

        memBox.innerHTML = data.profiles
          .map(
            (p) => `
            <div class="member-row">
              <div class="invite-meta">
                <div class="invite-code-line">
                  <strong>${esc(p.label || '未命名成员')}</strong>
                  <code>${esc(p.id.slice(0, 6).toUpperCase())}</code>
                  <span class="status-label ${p.role === 'admin' ? 'warn' : ''}">${p.role === 'admin' ? '管理员' : '隔离成员'}</span>
                </div>
                <div style="color:var(--text-muted);margin-top:2px">同步版本 v${p.version} · 最近活跃 ${fmtTs(p.updated)}</div>
              </div>
              ${p.role !== 'admin' ? `<button type="button" class="btn sm danger" data-del-prof="${esc(p.id)}">移除</button>` : ''}
            </div>`
          )
          .join('');

        memBox.querySelectorAll('[data-del-prof]').forEach((b) => {
          b.addEventListener('click', async () => {
            if (!confirm('确认移除该成员的云端档案？移除后对方同步码将失效。')) return;
            b.disabled = true;
            try {
              await window.CO_SYNC.deleteProfile(b.dataset.delProf);
              toast('已移除成员档案');
              loadInvitesData();
            } catch (err) {
              setMsg(err.message);
              b.disabled = false;
            }
          });
        });
      } catch (err) {
        setMsg(err.message);
      }
    }

    dlg.querySelector('#refreshInvitesBtn').addEventListener('click', loadInvitesData);
    dlg.querySelector('#createInviteBtn').addEventListener('click', async (e) => {
      const note = dlg.querySelector('#invNote').value.trim();
      const maxUses = Number(dlg.querySelector('#invMaxUses').value);
      const expRaw = dlg.querySelector('#invExpire').value;
      const expiresInDays = expRaw ? Number(expRaw) : null;
      e.target.disabled = true;
      setMsg('');
      try {
        const res = await window.CO_SYNC.createInvite({ note, maxUses, expiresInDays });
        const inv = res.invite;
        const link = window.CO_SYNC.buildInviteUrl(inv.code);
        const shareText = `【计算机组成原理 · 复习讲义】邀请你加入（每人独立空间，进度完全隔离）：\n${link}\n邀请码：${inv.code}`;
        const box = dlg.querySelector('#newInviteResult');
        box.innerHTML = `
          <div class="gate-success-box" style="margin:0">
            <div style="font-weight:600;color:var(--accent);margin-bottom:4px">邀请链接已生成（${esc(inv.code)}）</div>
            <input class="sync-code-box" readonly value="${esc(link)}" style="font-size:12.5px;margin:4px 0 8px" />
            <div class="btn-row">
              <button type="button" class="btn sm primary" id="copyNewLinkBtn">复制链接</button>
              <button type="button" class="btn sm" id="copyNewTextBtn">复制邀请文案</button>
            </div>
          </div>`;
        box.querySelector('#copyNewLinkBtn').addEventListener('click', async () => {
          await navigator.clipboard.writeText(link);
          toast('已复制邀请链接');
        });
        box.querySelector('#copyNewTextBtn').addEventListener('click', async () => {
          await navigator.clipboard.writeText(shareText);
          toast('已复制邀请文案');
        });
        dlg.querySelector('#invNote').value = '';
        loadInvitesData();
      } catch (err) {
        setMsg(err.message);
      } finally {
        e.target.disabled = false;
      }
    });

    loadInvitesData();
  }

  // ==================== BOOT ====================
  function boot() {
    window.CO_SYNC.init(
      () => {
        if (!window.CO_SYNC.getAuth() || pendingWelcomeAuth) return;
        applyTheme();
        updateBadges();
        const activeEl = document.activeElement;
        if (!activeEl || !activeEl.matches('input, textarea, select')) {
          navigate(location.hash || '#big');
        }
      },
      (nextAuth, noticeMsg) => {
        if (onboardingNewUser && nextAuth) {
          pendingWelcomeAuth = nextAuth;
          onboardingNewUser = false;
        }
        syncGateState(noticeMsg || '');
      }
    );

    applyTheme();
    updateCountdown();
    updateBadges();

    document.getElementById('themeToggle').addEventListener('click', () => {
      document.documentElement.classList.add('theme-switching');
      S().theme = S().theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching'))
      );
      window.CO_SYNC.touch();
    });
    document.getElementById('cloudBtn').addEventListener('click', () => openCloudDialog('account'));
    document.getElementById('backBtn').addEventListener('click', () => {
      location.hash = backTargetHash || '#big';
    });
    document.getElementById('moreTabBtn').addEventListener('click', () => toggleMoreDrawer());
    document.getElementById('closeMoreBtn').addEventListener('click', closeMoreDrawer);
    document.getElementById('moreBackdrop').addEventListener('click', closeMoreDrawer);
    document.querySelectorAll('#moreDrawer [data-sheet-route]').forEach((a) =>
      a.addEventListener('click', closeMoreDrawer)
    );
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMoreDrawer();
    });

    document.getElementById('importer').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        window.CO_SYNC.importBackup(await f.text());
        toast('备份导入成功');
      } catch (err) {
        toast('导入失败：' + err.message);
      }
      e.target.value = '';
    });

    window.addEventListener('hashchange', () => {
      if (window.CO_SYNC.getAuth() && !pendingWelcomeAuth) {
        navigate(location.hash || '#big');
      }
    });
    syncGateState();
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { renderMath, toast, navigate, richHtml };
})();
