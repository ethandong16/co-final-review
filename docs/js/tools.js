// 6-in-1 Interactive Computer Organization Step-by-Step Workbench
// Tabs: code (原反补移 + IEEE754), mul (原码一位乘), fp (补码浮点加减),
//       mem (CPU-主存 74LS138 + SVG), cache (Cache地址划分), isa (扩展操作码 + 相对寻址)
window.CO_TOOLS = (function () {
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toTwosBin(val, bits) {
    const mask = (1 << bits) - 1;
    return (val & mask).toString(2).padStart(bits, '0');
  }

  function bitStrip(bits, classes) {
    return (
      '<div class="bit-strip">' +
      bits
        .split('')
        .map((b, i) => `<span class="bit-cell ${classes[i] || ''}">${b}<small>${bits.length - 1 - i}</small></span>`)
        .join('') +
      '</div>'
    );
  }

  // ==================== 1. 编码 & IEEE 754 ====================
  function renderCodeTab(container) {
    container.innerHTML = `
      <div class="card">
        <h2>① 原码 / 反码 / 补码 / 移码 实时剖析器</h2>
        <div class="form-grid">
          <div class="field">
            <label>字长（含 1 位符号位）</label>
            <select id="tcBits">
              <option value="8" selected>8 位（-128 ~ +127）</option>
              <option value="16">16 位（-32768 ~ +32767）</option>
            </select>
          </div>
          <div class="field">
            <label>输入方式</label>
            <select id="tcMode">
              <option value="dec" selected>十进制真值（如 -25、-128）</option>
              <option value="hex">补码十六进制（如 9BH、E5H、FCH）</option>
              <option value="bin">机器二进制（如 11111111）</option>
            </select>
          </div>
          <div class="field">
            <label>输入数值</label>
            <input id="tcVal" value="-25" />
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn sm" data-tc-preset="dec,-25,8">例：-25</button>
          <button class="btn sm" data-tc-preset="hex,9B,8">例：补码 9BH</button>
          <button class="btn sm" data-tc-preset="bin,11111111,8">边界：11111111</button>
          <button class="btn sm" data-tc-preset="bin,10000000,8">边界：10000000</button>
          <button class="btn sm" data-tc-preset="bin,00000000,8">边界：00000000</button>
          <button class="btn sm" data-tc-preset="hex,8FA0,16">16位：8FA0H</button>
        </div>
        <div id="tcOut"></div>
      </div>

      <div class="card">
        <h2>② IEEE 754 单精度浮点数（32 位：1 + 8 + 23）分解器</h2>
        <div class="form-grid">
          <div class="field">
            <label>十进制浮点数（如 -12.75、0.15625）</label>
            <input id="f32Dec" value="-12.75" />
          </div>
          <div class="field">
            <label>或 32 位十六进制（如 C14C0000）</label>
            <input id="f32Hex" value="C14C0000" />
          </div>
        </div>
        <div id="f32Out"></div>
      </div>
    `;

    const calcInt = () => {
      const bits = Number(container.querySelector('#tcBits').value);
      const mode = container.querySelector('#tcMode').value;
      const raw = container.querySelector('#tcVal').value.trim();
      const out = container.querySelector('#tcOut');
      const minV = -(1 << (bits - 1));
      const maxV = (1 << (bits - 1)) - 1;

      if (mode === 'bin') {
        const clean = raw.replace(/[^01]/g, '');
        if (clean.length !== bits) {
          out.innerHTML = `<div class="trap-box">请输入恰好 ${bits} 位二进制串（当前 ${clean.length} 位）。</div>`;
          return;
        }
        const u = parseInt(clean, 2);
        const s = clean[0] === '1';
        const mag = parseInt(clean.slice(1), 2);
        const origVal = s ? (mag === 0 ? '-0' : -mag) : mag;
        const onesVal = s ? (mag === (1 << (bits - 1)) - 1 ? '-0' : -(((1 << (bits - 1)) - 1) ^ mag)) : mag;
        const twosVal = s ? u - (1 << bits) : u;
        const bias = 1 << (bits - 1);
        const excessVal = u - bias;
        const classes = ['sign', ...Array(bits - 1).fill('frac')];
        const arithR = clean[0] + clean.slice(0, -1);
        const logicR = '0' + clean.slice(0, -1);
        out.innerHTML = `
          ${bitStrip(clean, classes)}
          <div class="table-wrap"><table>
            <thead><tr><th>当它被解释为</th><th>对应十进制真值</th><th>十六进制</th><th>关键说明</th></tr></thead>
            <tbody>
              <tr><td><strong>无符号数</strong></td><td class="mono">${u}</td><td class="mono">${u.toString(16).toUpperCase().padStart(bits / 4, '0')}H</td><td>无符号位，全部按正权累加</td></tr>
              <tr><td><strong>原码</strong></td><td class="mono">${origVal}</td><td class="mono">—</td><td>${origVal === '-0' ? '⚠️ 原码 -0（0 有两种表示）' : '最高位定正负，其余直接读绝对值'}</td></tr>
              <tr><td><strong>反码</strong></td><td class="mono">${onesVal}</td><td class="mono">—</td><td>${onesVal === '-0' ? '⚠️ 反码全 1 就是 -0！极易误当成 -1' : '负数按位取反得绝对值'}</td></tr>
              <tr><td><strong>补码</strong></td><td class="mono"><strong>${twosVal}</strong></td><td class="mono">${u.toString(16).toUpperCase().padStart(bits / 4, '0')}H</td><td>负权法：${s ? `-${1 << (bits - 1)} + ${mag} = ${twosVal}` : `+${mag}`}；算术右移 1 位 → <code>${arithR}</code>，逻辑右移 → <code>${logicR}</code></td></tr>
              <tr><td><strong>移码（偏置 ${bias}）</strong></td><td class="mono"><strong>${excessVal}</strong></td><td class="mono">—</td><td>真值 = 无符号值 − ${bias} = ${u} − ${bias} = ${excessVal}${excessVal === minV ? '（求 [-X]移 会溢出！）' : ''}</td></tr>
            </tbody>
          </table></div>`;
        return;
      }

      let val;
      if (mode === 'dec') {
        val = Number(raw);
        if (!Number.isInteger(val) || val < minV || val > maxV) {
          out.innerHTML = `<div class="trap-box">请输入 ${minV} 到 ${maxV} 之间的整数。</div>`;
          return;
        }
      } else {
        const cleanHex = raw.replace(/^0x|h$/gi, '').trim();
        if (!/^[0-9a-f]+$/i.test(cleanHex)) {
          out.innerHTML = `<div class="trap-box">请输入合法十六进制数（如 9B、E5、8FA0）。</div>`;
          return;
        }
        const u = parseInt(cleanHex, 16) & ((1 << bits) - 1);
        val = u >= 1 << (bits - 1) ? u - (1 << bits) : u;
      }

      const twos = toTwosBin(val, bits);
      const excess = (twos[0] === '0' ? '1' : '0') + twos.slice(1);
      const canOrig = val >= -(1 << (bits - 1)) + 1;
      const absBin = Math.abs(val)
        .toString(2)
        .padStart(bits - 1, '0');
      const orig = canOrig ? (val < 0 ? '1' : '0') + absBin : '无法表示（补码独有）';
      const ones = canOrig
        ? val < 0
          ? '1' + absBin.replace(/[01]/g, (b) => (b === '0' ? '1' : '0'))
          : '0' + absBin
        : '无法表示（补码独有）';
      const negTwos = val === minV ? '溢出（+128 超出范围）' : toTwosBin(-val, bits);
      const arithR = twos[0] + twos.slice(0, -1);
      const hexStr = parseInt(twos, 2).toString(16).toUpperCase().padStart(bits / 4, '0') + 'H';
      const classes = ['sign', ...Array(bits - 1).fill('frac')];

      out.innerHTML = `
        <div class="why-box"><strong class="label">补码位图（真值 = ${val}，十六进制 = ${hexStr}）：</strong>${
        val < 0
          ? `负权展开：$-2^{${bits - 1}} + ${parseInt(twos.slice(1), 2)} = ${minV} + ${parseInt(twos.slice(1), 2)} = ${val}$`
          : `正数原码 = 反码 = 补码`
      }</div>
        ${bitStrip(twos, classes)}
        <div class="table-wrap"><table>
          <thead><tr><th>编码</th><th>${bits} 位二进制</th><th>说明</th></tr></thead>
          <tbody>
            <tr><td><strong>[X]原</strong></td><td class="mono">${orig}</td><td>符号位 + 绝对值</td></tr>
            <tr><td><strong>[X]反</strong></td><td class="mono">${ones}</td><td>负数除符号位按位取反</td></tr>
            <tr><td><strong>[X]补</strong></td><td class="mono"><strong>${twos}</strong> (${hexStr})</td><td>算术右移 1 位：<code>${arithR}</code>（真值 ${Math.floor(val / 2)}）</td></tr>
            <tr><td><strong>[-X]补</strong></td><td class="mono">${negTwos}</td><td>连同符号位全部取反末位 +1</td></tr>
            <tr><td><strong>[X]移</strong></td><td class="mono">${excess}</td><td>补码符号位取反（偏置 $2^{${bits - 1}}=${1 << (bits - 1)}$）</td></tr>
          </tbody>
        </table></div>`;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    };

    const renderF32 = (fromHex) => {
      const decEl = container.querySelector('#f32Dec');
      const hexEl = container.querySelector('#f32Hex');
      const out = container.querySelector('#f32Out');
      const buf = new ArrayBuffer(4);
      const dv = new DataView(buf);
      if (fromHex) {
        const h = hexEl.value.replace(/^0x|h$/gi, '').trim();
        if (!/^[0-9a-f]{1,8}$/i.test(h)) {
          out.innerHTML = '<div class="trap-box">请输入 1~8 位十六进制。</div>';
          return;
        }
        dv.setUint32(0, parseInt(h, 16) >>> 0, false);
        decEl.value = String(dv.getFloat32(0, false));
      } else {
        const n = Number(decEl.value);
        if (Number.isNaN(n)) {
          out.innerHTML = '<div class="trap-box">请输入合法数值。</div>';
          return;
        }
        dv.setFloat32(0, n, false);
        hexEl.value = dv.getUint32(0, false).toString(16).toUpperCase().padStart(8, '0');
      }
      const bits = dv.getUint32(0, false).toString(2).padStart(32, '0');
      const s = bits[0],
        eBits = bits.slice(1, 9),
        mBits = bits.slice(9);
      const eInt = parseInt(eBits, 2);
      const trueExp = eInt === 0 ? -126 : eInt - 127;
      const classes = ['sign', ...Array(8).fill('exp'), ...Array(23).fill('frac')];
      out.innerHTML = `
        ${bitStrip(bits, classes)}
        <div class="cache-bar">
          <div class="cache-seg tag" style="flex:1">符号 S (1位)<br><span class="mono">${s} (${s === '0' ? '+' : '-'})</span></div>
          <div class="cache-seg idx" style="flex:3">阶码 E (8位，偏置127)<br><span class="mono">${eBits} = ${eInt} → 真实指数 ${eInt === 255 ? '特殊值' : trueExp}</span></div>
          <div class="cache-seg off" style="flex:6">尾数 M (23位，隐含前导 1.)<br><span class="mono">${mBits}</span></div>
        </div>
        <div class="why-box"><strong class="label">公式还原：</strong>${
        eInt === 0 && parseInt(mBits, 2) === 0
          ? '真值 = 0'
          : eInt === 255
          ? '无穷大 / NaN'
          : `$(-1)^{${s}} \\times (1.${mBits.replace(/0+$/, '') || '0'})_2 \\times 2^{${trueExp}} = ${dv.getFloat32(0, false)}$`
      }</div>`;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    };

    container.querySelectorAll('#tcBits,#tcMode,#tcVal').forEach((el) => el.addEventListener('input', calcInt));
    container.querySelectorAll('[data-tc-preset]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [m, v, b] = btn.dataset.tcPreset.split(',');
        container.querySelector('#tcBits').value = b;
        container.querySelector('#tcMode').value = m;
        container.querySelector('#tcVal').value = v;
        calcInt();
      })
    );
    container.querySelector('#f32Dec').addEventListener('input', () => renderF32(false));
    container.querySelector('#f32Hex').addEventListener('input', () => renderF32(true));
    calcInt();
    renderF32(false);
  }

  // ==================== 2. 原码一位乘法 步进演算器 ====================
  function renderMulTab(container, preset) {
    const defX = (preset && preset.x) || '-0.1110';
    const defY = (preset && preset.y) || '0.1101';
    container.innerHTML = `
      <div class="card">
        <h2>原码一位乘法 · 逐拍步进演算器（老师点名必考！）</h2>
        <div class="form-grid">
          <div class="field">
            <label>被乘数 x（二进制纯小数，如 -0.1110）</label>
            <input id="mulX" value="${esc(defX)}" />
          </div>
          <div class="field">
            <label>乘数 y（二进制纯小数，如 0.1101）</label>
            <input id="mulY" value="${esc(defY)}" />
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn sm primary" data-mul-p="-0.1110,0.1101">例 6.21（PPT p.17）</button>
          <button class="btn sm" data-mul-p="0.11011,-0.10110">作业 2 Q3（5位）</button>
          <button class="btn sm" data-mul-p="-0.1011,-0.1101">变式（负负得正）</button>
          <span style="margin-left:auto" class="btn-row">
            <button class="btn sm" id="mulStepBtn">下一拍 ▶</button>
            <button class="btn sm" id="mulAllBtn">全部展开</button>
            <button class="btn sm ghost" id="mulResetBtn">重置步进</button>
          </span>
        </div>
        <div id="mulOut"></div>
      </div>
    `;

    let shownSteps = 999;

    function parseFrac(str) {
      const m = str.trim().match(/^([+-]?)0\.([01]{1,10})$/);
      if (!m) return null;
      return { sign: m[1] === '-' ? 1 : 0, bits: m[2] };
    }

    function compute() {
      const out = container.querySelector('#mulOut');
      const px = parseFrac(container.querySelector('#mulX').value);
      const py = parseFrac(container.querySelector('#mulY').value);
      if (!px || !py) {
        out.innerHTML = '<div class="trap-box">请输入合法二进制纯小数（形如 <code>-0.1110</code> 或 <code>0.1101</code>，小数位 1~10 位）。</div>';
        return;
      }
      const n = Math.max(px.bits.length, py.bits.length);
      const xBits = px.bits.padEnd(n, '0');
      const yBits = py.bits.padEnd(n, '0');
      const xInt = parseInt(xBits, 2);
      const yInt = parseInt(yBits, 2);
      let P = 0;
      let Y = yInt;
      const steps = [];
      for (let i = 1; i <= n; i++) {
        const lsb = Y & 1;
        const addVal = lsb ? xInt : 0;
        const Psum = P + addVal;
        const bitOut = Psum & 1;
        const Pnext = Psum >> 1;
        const Ynext = (bitOut << (n - 1)) | (Y >> 1);
        steps.push({
          step: i,
          pBefore: `${(P >> n)}.${(P & ((1 << n) - 1)).toString(2).padStart(n, '0')}`,
          yBefore: Y.toString(2).padStart(n, '0'),
          lsb,
          addStr: lsb ? `+ 0.${xBits} (+x*)` : `+ 0.${'0'.repeat(n)} (+0)`,
          pSum: `${(Psum >> n)}.${(Psum & ((1 << n) - 1)).toString(2).padStart(n, '0')}`,
          pAfter: `${(Pnext >> n)}.${(Pnext & ((1 << n) - 1)).toString(2).padStart(n, '0')}`,
          yAfter: Ynext.toString(2).padStart(n, '0'),
          bitOut,
        });
        P = Pnext;
        Y = Ynext;
      }
      const pf = px.sign ^ py.sign;
      const magStr = `${P.toString(2).padStart(n, '0')}${Y.toString(2).padStart(n, '0')}`;
      const decCheck = (xInt * yInt).toString(2).padStart(2 * n, '0');
      const vis = Math.min(shownSteps, n);

      out.innerHTML = `
        <div class="why-box">
          <strong class="label">Step 0 符号与绝对值：</strong>
          $x_0 = ${px.sign},\\; y_0 = ${py.sign} \\Rightarrow$ 乘积符号位 $P_f = x_0 \\oplus y_0 = \\mathbf{${pf}}$（${pf ? '负' : '正'}）；
          取绝对值 $x^* = 0.${xBits},\\; y^* = 0.${yBits}$，共循环 <strong>${n} 拍</strong>，每拍执行<strong>逻辑右移 1 位</strong>。
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>拍次</th><th>乘数末位</th><th>加法操作</th><th>加后部分积</th><th>逻辑右移后 · 部分积</th><th>逻辑右移后 · 乘数寄存器</th></tr></thead>
          <tbody>
            <tr>
              <td>初态 $z_0$</td><td>—</td><td>清零部分积</td><td class="mono">0.${'0'.repeat(n)}</td>
              <td class="mono">0.${'0'.repeat(n)}</td>
              <td class="mono">${yBits.slice(0, -1)}<strong style="color:var(--amber);text-decoration:underline">${yBits.slice(-1)}</strong></td>
            </tr>
            ${steps
              .map((s) => {
                const hidden = s.step > vis;
                const active = s.step === vis && vis < n;
                const yHi = s.yAfter.slice(0, s.step);
                const yRest = s.yAfter.slice(s.step);
                return `<tr class="${hidden ? 'step-row-hidden' : active ? 'step-row-active' : ''}">
                  <td><strong>第 ${s.step} 拍</strong></td>
                  <td class="mono" style="color:${s.lsb ? 'var(--amber)' : 'var(--text-muted)'}"><strong>${s.lsb}</strong></td>
                  <td class="mono">${s.addStr}</td>
                  <td class="mono">${s.pSum}</td>
                  <td class="mono"><strong>${s.pAfter}</strong>（挤出 <code>${s.bitOut}</code>）</td>
                  <td class="mono"><span style="color:var(--green)">${yHi}</span>${
                  yRest.length > 0
                    ? yRest.slice(0, -1) + `<strong style="color:var(--amber);text-decoration:underline">${yRest.slice(-1)}</strong>`
                    : ''
                }</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table></div>
        ${
          vis >= n
            ? `<div class="card" style="background:var(--green-soft);border-color:var(--green-border);margin-top:12px">
                <strong>最终结果：</strong>
                $x^* \\cdot y^* = 0.${magStr}$ → 拼上符号位 $P_f=${pf}$ 得
                $[x \\cdot y]_原 = \\mathbf{${pf}.${magStr}}$，真值 $= \\mathbf{${pf ? '-' : '+'}0.${magStr}}$。
                <br><small>交叉验算：$${xInt} \\times ${yInt} = ${xInt * yInt} = (${decCheck})_2$（${magStr === decCheck ? '✓ 完全一致' : '错误'}）</small>
              </div>`
            : `<div class="why-box">当前展示到第 ${vis}/${n} 拍，点击「下一拍 ▶」继续核对你的草稿纸。</div>`
        }
      `;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    }

    container.querySelectorAll('#mulX,#mulY').forEach((el) =>
      el.addEventListener('input', () => {
        shownSteps = 999;
        compute();
      })
    );
    container.querySelectorAll('[data-mul-p]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [x, y] = btn.dataset.mulP.split(',');
        container.querySelector('#mulX').value = x;
        container.querySelector('#mulY').value = y;
        shownSteps = 999;
        compute();
      })
    );
    container.querySelector('#mulResetBtn').addEventListener('click', () => {
      shownSteps = 0;
      compute();
    });
    container.querySelector('#mulStepBtn').addEventListener('click', () => {
      shownSteps = shownSteps >= 999 ? 1 : shownSteps + 1;
      compute();
    });
    container.querySelector('#mulAllBtn').addEventListener('click', () => {
      shownSteps = 999;
      compute();
    });
    compute();
  }

  // ==================== 3. 补码浮点数加减 步进演算器 ====================
  function renderFpTab(container, preset) {
    const defEx = preset && preset.ex !== undefined ? preset.ex : 1;
    const defMx = (preset && preset.mx) || '0.1101';
    const defEy = preset && preset.ey !== undefined ? preset.ey : 3;
    const defMy = (preset && preset.my) || '-0.1010';
    container.innerHTML = `
      <div class="card">
        <h2>补码浮点数加减 · 双符号位全流程演算器（老师点名必考！）</h2>
        <div class="form-grid">
          <div class="field"><label>x 的阶码（十进制，如 1 或 -3）</label><input id="fpEx" type="number" min="-7" max="7" value="${defEx}" /></div>
          <div class="field"><label>x 的尾数（二进制纯小数）</label><input id="fpMx" value="${esc(defMx)}" /></div>
          <div class="field"><label>y 的阶码（十进制，如 3 或 -2）</label><input id="fpEy" type="number" min="-7" max="7" value="${defEy}" /></div>
          <div class="field"><label>y 的尾数（二进制纯小数）</label><input id="fpMy" value="${esc(defMy)}" /></div>
          <div class="field">
            <label>运算类型</label>
            <select id="fpOp">
              <option value="add" selected>加法 [x + y]补</option>
              <option value="sub">减法 [x - y]补</option>
            </select>
          </div>
        </div>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn sm primary" data-fp-p="1,0.1101,3,-0.1010,add">复习 PPT p.19 原例</button>
          <button class="btn sm" data-fp-p="-3,0.101100,-2,-0.011100,add">作业 2 Q1 [x+y]补</button>
          <button class="btn sm" data-fp-p="-3,0.101100,-2,-0.011100,sub">作业 2 Q1 [x-y]补</button>
          <button class="btn sm" data-fp-p="2,0.1101,1,0.1010,add">右规变式（尾数溢出）</button>
        </div>
        <div id="fpOut"></div>
      </div>
    `;

    function parseBinSignedFrac(str) {
      const m = str.trim().match(/^([+-]?)0\.([01]{1,8})$/);
      if (!m) return null;
      return { neg: m[1] === '-', bits: m[2] };
    }

    function fmtExp(val, eBits) {
      const b = toTwosBin(val, eBits + 2);
      return `${b.slice(0, 2)},${b.slice(2)}`;
    }
    function fmtMant(val, mBits) {
      const b = toTwosBin(val, mBits + 2);
      return `${b.slice(0, 2)}.${b.slice(2)}`;
    }

    function compute() {
      const out = container.querySelector('#fpOut');
      const ex = parseInt(container.querySelector('#fpEx').value, 10);
      const ey = parseInt(container.querySelector('#fpEy').value, 10);
      const px = parseBinSignedFrac(container.querySelector('#fpMx').value);
      const py = parseBinSignedFrac(container.querySelector('#fpMy').value);
      const op = container.querySelector('#fpOp').value;
      if (!px || !py || Number.isNaN(ex) || Number.isNaN(ey)) {
        out.innerHTML = '<div class="trap-box">请输入合法阶码（-7 ~ +7）与二进制纯小数尾数（如 <code>-0.1010</code>）。</div>';
        return;
      }

      const mBits = Math.max(px.bits.length, py.bits.length);
      const eBits = Math.max(2, Math.abs(ex) > 3 || Math.abs(ey) > 3 ? 3 : 2);
      const scale = 1 << mBits;
      const mxInt = (px.neg ? -1 : 1) * parseInt(px.bits.padEnd(mBits, '0'), 2);
      const myInt = (py.neg ? -1 : 1) * parseInt(py.bits.padEnd(mBits, '0'), 2);

      const dj = ex - ey;
      let alignedX = mxInt,
        alignedY = myInt,
        commonE = ex,
        alignNote = '两数阶码相等，无需对阶。';

      if (dj < 0) {
        const k = -dj;
        // Arithmetic right shift (truncating toward -infinity as in 2's complement shift, or match standard shift)
        alignedX = mxInt >> k;
        commonE = ey;
        alignNote = `$\\Delta j = ${dj} < 0$（$j_x < j_y$）→ 小阶向大阶看齐：$x$ 尾数<strong>算术右移 ${k} 位</strong>得 <code>${fmtMant(alignedX, mBits)}</code>，公共阶码升为 <code>${fmtExp(commonE, eBits)}</code>（$${commonE}$）。`;
      } else if (dj > 0) {
        const k = dj;
        alignedY = myInt >> k;
        commonE = ex;
        alignNote = `$\\Delta j = +${dj} > 0$（$j_y < j_x$）→ 小阶向大阶看齐：$y$ 尾数<strong>算术右移 ${k} 位</strong>得 <code>${fmtMant(alignedY, mBits)}</code>，公共阶码升为 <code>${fmtExp(commonE, eBits)}</code>（$${commonE}$）。`;
      }

      const effY = op === 'add' ? alignedY : -alignedY;
      const sumM = alignedX + effY;
      const sumBin = toTwosBin(sumM, mBits + 2);
      const s1 = sumBin[0],
        s2 = sumBin[1],
        f1 = sumBin[2];

      let normSteps = [];
      let curM = sumM;
      let curE = commonE;
      if (sumM === 0) {
        normSteps.push('尾数为 0，直接置为机器零。');
      } else if (s1 !== s2) {
        // Right normalize once (mantissa overflow: 01 or 10)
        const nextM = curM >> 1;
        curE += 1;
        normSteps.push(
          `双符号位为 <code>${s1}${s2}</code>（尾数溢出）→ <strong>右规 1 次</strong>：尾数算术右移 1 位保留高符号位得 <code>${fmtMant(nextM, mBits)}</code>，阶码加 1 得 <code>${fmtExp(curE, eBits)}</code>（$${curE}$）。`
        );
        curM = nextM;
      } else {
        let safety = 0;
        while (safety++ < mBits + 1) {
          const b = toTwosBin(curM, mBits + 2);
          if (b[1] !== b[2]) break;
          const isNegHalf = b[1] === '1' && b.slice(2) === '1' + '0'.repeat(mBits - 1);
          curM = curM << 1;
          curE -= 1;
          normSteps.push(
            `符号位 <code>${b.slice(0, 2)}</code> 与第一数值位 <code>${b[2]}</code> 相同${
              isNegHalf ? '（⚠️ 命中特例 $[-1/2]_补$，不是规格化数！）' : ''
            } → <strong>左规第 ${safety} 次</strong>：尾数左移 1 位得 <code>${fmtMant(curM, mBits)}</code>，阶码减 1 得 <code>${fmtExp(curE, eBits)}</code>（$${curE}$）。`
          );
        }
        if (normSteps.length === 0) {
          normSteps.push(`双符号位 <code>${s1}${s2}</code> 与第一数值位 <code>${f1}</code> 不同，<strong>已是规格化数</strong>，无需左/右规！`);
        }
      }

      const eLim = 1 << eBits;
      const expOverflow = curE >= eLim ? '上溢（阶码 > 最大可表示正阶）' : curE < -eLim ? '下溢（按机器零处理）' : '无溢出';
      const finalBinE = fmtExp(curE, eBits);
      const finalBinM = fmtMant(curM, mBits);
      const trueFracSign = curM < 0 ? '-' : '+';
      const absM = Math.abs(curM);
      const trueMantBin = absM === scale ? '1.0' + '0'.repeat(mBits - 1) : '0.' + absM.toString(2).padStart(mBits, '0');
      const trueExpBin = (curE < 0 ? '-' : '') + Math.abs(curE).toString(2).padStart(eBits, '0');
      const exactDec = (mxInt / scale) * Math.pow(2, ex) + (op === 'add' ? 1 : -1) * (myInt / scale) * Math.pow(2, ey);
      const gotDec = (curM / scale) * Math.pow(2, curE);

      out.innerHTML = `
        <div class="table-wrap"><table>
          <thead><tr><th style="width:155px">步骤</th><th>双符号位补码过程与结论</th></tr></thead>
          <tbody>
            <tr><td><strong>① 双符号位补码</strong></td><td>
              $[x]_补 = \\text{${fmtExp(ex, eBits)}; } \\text{${fmtMant(mxInt, mBits)}}$<br>
              $[y]_补 = \\text{${fmtExp(ey, eBits)}; } \\text{${fmtMant(myInt, mBits)}}$${
        op === 'sub' ? `<br>$[-S_y]_补 = \\text{${fmtMant(-myInt, mBits)}}$（连同双符号位取反+1）` : ''
      }
            </td></tr>
            <tr><td><strong>② 求阶差 &amp; 对阶</strong></td><td>
              $[\\Delta j]_补 = [j_x]_补 + [-j_y]_补 = \\text{${fmtExp(ex, eBits)}} + \\text{${fmtExp(-ey, eBits)}} = \\text{${fmtExp(dj, eBits)}}$（$${dj}$）<br>
              ${alignNote}
            </td></tr>
            <tr><td><strong>③ 尾数${op === 'add' ? '求和' : '求差'}</strong></td><td class="mono">
              &nbsp;&nbsp;${fmtMant(alignedX, mBits)}<br>
              + ${fmtMant(effY, mBits)}<br>
              ──────────<br>
              = <strong>${fmtMant(sumM, mBits)}</strong>（公共阶码 ${fmtExp(commonE, eBits)}）
            </td></tr>
            <tr><td><strong>④ 规格化</strong></td><td>${normSteps.join('<br>')}</td></tr>
            <tr><td><strong>⑤ 阶码检查 &amp; 真值</strong></td><td>
              阶码溢出判断：<strong>${expOverflow}</strong><br>
              结果补码：<code>[${op === 'add' ? 'x+y' : 'x-y'}]补 = ${finalBinE}; ${finalBinM}</code><br>
              结果真值：$(${trueFracSign}${trueMantBin}) \\times 2^{${trueExpBin}}$（十进制 = <strong>${gotDec}</strong>；精确参考值 ${exactDec}${
        Math.abs(gotDec - exactDec) > 1e-9 ? '，微小差异来自对阶右移截断' : ' ✓ 零误差'
      }）
            </td></tr>
          </tbody>
        </table></div>`;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    }

    container.querySelectorAll('#fpEx,#fpMx,#fpEy,#fpMy,#fpOp').forEach((el) => el.addEventListener('input', compute));
    container.querySelectorAll('[data-fp-p]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [ex, mx, ey, my, op] = btn.dataset.fpP.split(',');
        container.querySelector('#fpEx').value = ex;
        container.querySelector('#fpMx').value = mx;
        container.querySelector('#fpEy').value = ey;
        container.querySelector('#fpMy').value = my;
        container.querySelector('#fpOp').value = op;
        compute();
      })
    );
    compute();
  }

  // ==================== 4. CPU-主存连接 & 74LS138 + SVG ====================
  function renderMemTab(container, preset) {
    const defPreset = (preset && preset.preset) || 'ex41';
    const PRESETS = {
      ex41: {
        name: '例 4.1（复习 PPT p.34–37）',
        desc: '16 根地址线、8 根数据线，MREQ# 低有效，WR# 高读低写。6000H~67FFH 为系统程序区（ROM），6800H~6BFFH 为用户程序区（RAM）。',
        g1: 'A14',
        g2a: 'A15',
        g2b: 'MREQ#',
        cba: 'A13, A12, A11',
        rows: [
          { zone: '系统区 ROM', hex: '6000H ~ 67FFH', binStart: '01 100 0 0000000000', binEnd: '01 100 1 1111111111', chip: '1 片 2K×8 ROM', addrLines: 'A10~A0', cs: 'Y4# 直接片选', wr: '不接 WR#（PD/Progr 接地）' },
          { zone: '用户区 RAM', hex: '6800H ~ 6BFFH', binStart: '01 101 0 0000000000', binEnd: '01 101 0 1111111111', chip: '2 片 1K×4 RAM（位扩展）', addrLines: 'A9~A0', cs: 'Y5# 与 A10 经或门（低有效与）', wr: '接 WR#；分接 D7~D4 / D3~D0' },
        ],
        svg: `<svg viewBox="0 0 700 310" class="diagram-svg">
          <rect x="16" y="24" width="118" height="262" rx="8" class="svg-box-primary"/>
          <text x="75" y="158" text-anchor="middle" class="svg-title">CPU</text>
          <text x="126" y="54" text-anchor="end" class="svg-txt-sm">A14</text>
          <text x="126" y="74" text-anchor="end" class="svg-txt-sm">A15</text>
          <text x="126" y="94" text-anchor="end" class="svg-txt-sm">MREQ#</text>
          <text x="126" y="118" text-anchor="end" class="svg-txt-sm">A13~A11</text>
          <text x="126" y="144" text-anchor="end" class="svg-txt-sm">A10</text>
          <text x="126" y="168" text-anchor="end" class="svg-txt-sm">A9~A0</text>
          <text x="126" y="222" text-anchor="end" class="svg-txt-sm">D7~D4</text>
          <text x="126" y="246" text-anchor="end" class="svg-txt-sm">D3~D0</text>
          <text x="126" y="274" text-anchor="end" class="svg-txt-hot">WR#</text>

          <rect x="196" y="24" width="112" height="118" rx="8" class="svg-box-hot"/>
          <text x="252" y="42" text-anchor="middle" class="svg-txt-bold">74LS138</text>
          <text x="204" y="58" class="svg-note">G1</text>
          <text x="204" y="76" class="svg-note">G2A#</text>
          <text x="204" y="94" class="svg-note">G2B#</text>
          <text x="204" y="118" class="svg-note">C,B,A</text>
          <text x="300" y="72" text-anchor="end" class="svg-note">Y4#</text>
          <text x="300" y="108" text-anchor="end" class="svg-note">Y5#</text>

          <line x1="134" y1="54" x2="196" y2="54" class="svg-line"/>
          <line x1="134" y1="72" x2="196" y2="72" class="svg-line"/>
          <line x1="134" y1="90" x2="196" y2="90" class="svg-line"/>
          <line x1="134" y1="114" x2="196" y2="114" class="svg-line" stroke-width="2.4"/>

          <!-- Gate for Y5# + A10 -->
          <rect x="360" y="94" width="52" height="36" rx="6" class="svg-box"/>
          <text x="386" y="117" text-anchor="middle" class="svg-txt-sm">≥1(或)</text>
          <line x1="308" y1="104" x2="360" y2="104" class="svg-arrow"/>
          <polyline points="134,140 340,140 340,122 360,122" class="svg-line"/>

          <!-- ROM & RAM chips -->
          <rect x="235" y="182" width="112" height="58" rx="8" class="svg-box"/>
          <text x="291" y="206" text-anchor="middle" class="svg-txt-bold">2K×8 ROM</text>
          <text x="291" y="224" text-anchor="middle" class="svg-note">6000H~67FFH</text>

          <rect x="392" y="182" width="120" height="58" rx="8" class="svg-box-primary"/>
          <text x="452" y="206" text-anchor="middle" class="svg-txt-bold">1K×4 RAM (高4位)</text>
          <text x="452" y="224" text-anchor="middle" class="svg-note">D7~D4 · 6800~6BFF</text>

          <rect x="546" y="182" width="120" height="58" rx="8" class="svg-box-primary"/>
          <text x="606" y="206" text-anchor="middle" class="svg-txt-bold">1K×4 RAM (低4位)</text>
          <text x="606" y="224" text-anchor="middle" class="svg-note">D3~D0 · 6800~6BFF</text>

          <!-- CS connections -->
          <polyline points="308,68 326,68 326,182" class="svg-arrow-blue"/>
          <polyline points="412,112 528,112 528,162 452,162 452,182" class="svg-arrow"/>
          <polyline points="528,162 606,162 606,182" class="svg-arrow"/>

          <!-- Address bus -->
          <line x1="134" y1="164" x2="640" y2="164" class="svg-dash"/>
          <line x1="265" y1="140" x2="265" y2="182" class="svg-line"/>
          <line x1="275" y1="164" x2="275" y2="182" class="svg-line"/>
          <line x1="422" y1="164" x2="422" y2="182" class="svg-line"/>
          <line x1="576" y1="164" x2="576" y2="182" class="svg-line"/>

          <!-- WR# only to RAM -->
          <polyline points="134,270 606,270 606,240" class="svg-arrow"/>
          <line x1="452" y1="270" x2="452" y2="240" class="svg-arrow"/>
          <text x="291" y="264" text-anchor="middle" class="svg-txt-hot">WR# 绝不接 ROM！</text>
        </svg>`,
      },
      hw1: {
        name: '第四章作业 1（最小 4K ROM + 12K RAM）',
        desc: '16 根地址线、8 根数据线，MREQ# 低有效，WR# 高读低写。0000H~0FFFH（4K）系统区 ROM，4096~16383（1000H~3FFFH，12K）用户区 RAM。',
        g1: 'VCC (+5V)',
        g2a: 'MREQ#',
        g2b: 'A15',
        cba: 'A14, A13, A12',
        rows: [
          { zone: '系统区 ROM', hex: '0000H ~ 0FFFH', binStart: '0 000 000000000000', binEnd: '0 000 111111111111', chip: '2 片 4K×4 ROM（位扩展）', addrLines: 'A11~A0', cs: 'Y0# 选 2 片 ROM', wr: '不接 WR#' },
          { zone: '用户区 RAM1', hex: '1000H ~ 1FFFH', binStart: '0 001 000000000000', binEnd: '0 001 111111111111', chip: '1 片 4K×8 RAM', addrLines: 'A11~A0', cs: 'Y1#', wr: '接 WR#，D7~D0' },
          { zone: '用户区 RAM2', hex: '2000H ~ 2FFFH', binStart: '0 010 000000000000', binEnd: '0 010 111111111111', chip: '1 片 4K×8 RAM', addrLines: 'A11~A0', cs: 'Y2#', wr: '接 WR#，D7~D0' },
          { zone: '用户区 RAM3', hex: '3000H ~ 3FFFH', binStart: '0 011 000000000000', binEnd: '0 011 111111111111', chip: '1 片 4K×8 RAM', addrLines: 'A11~A0', cs: 'Y3#', wr: '接 WR#，D7~D0' },
        ],
        svg: `<svg viewBox="0 0 700 280" class="diagram-svg">
          <rect x="16" y="20" width="110" height="240" rx="8" class="svg-box-primary"/>
          <text x="71" y="145" text-anchor="middle" class="svg-title">CPU</text>
          <text x="118" y="54" text-anchor="end" class="svg-txt-sm">MREQ#</text>
          <text x="118" y="76" text-anchor="end" class="svg-txt-sm">A15</text>
          <text x="118" y="102" text-anchor="end" class="svg-txt-sm">A14~A12</text>
          <text x="118" y="148" text-anchor="end" class="svg-txt-sm">A11~A0</text>
          <text x="118" y="242" text-anchor="end" class="svg-txt-hot">WR#</text>

          <rect x="180" y="20" width="104" height="112" rx="8" class="svg-box-hot"/>
          <text x="232" y="38" text-anchor="middle" class="svg-txt-bold">74LS138</text>
          <text x="188" y="54" class="svg-note">G1=VCC</text>
          <text x="188" y="70" class="svg-note">G2A#</text>
          <text x="188" y="88" class="svg-note">G2B#</text>
          <text x="188" y="110" class="svg-note">C,B,A</text>
          <line x1="126" y1="66" x2="180" y2="66" class="svg-line"/>
          <line x1="126" y1="84" x2="180" y2="84" class="svg-line"/>
          <line x1="126" y1="106" x2="180" y2="106" class="svg-line" stroke-width="2.4"/>

          <rect x="170" y="170" width="106" height="54" rx="7" class="svg-box"/>
          <text x="223" y="192" text-anchor="middle" class="svg-txt-bold">2×(4K×4 ROM)</text>
          <text x="223" y="210" text-anchor="middle" class="svg-note">Y0# · 0000~0FFF</text>

          <rect x="296" y="170" width="116" height="54" rx="7" class="svg-box-primary"/>
          <text x="354" y="192" text-anchor="middle" class="svg-txt-bold">4K×8 RAM1</text>
          <text x="354" y="210" text-anchor="middle" class="svg-note">Y1# · 1000~1FFF</text>

          <rect x="430" y="170" width="116" height="54" rx="7" class="svg-box-primary"/>
          <text x="488" y="192" text-anchor="middle" class="svg-txt-bold">4K×8 RAM2</text>
          <text x="488" y="210" text-anchor="middle" class="svg-note">Y2# · 2000~2FFF</text>

          <rect x="564" y="170" width="116" height="54" rx="7" class="svg-box-primary"/>
          <text x="622" y="192" text-anchor="middle" class="svg-txt-bold">4K×8 RAM3</text>
          <text x="622" y="210" text-anchor="middle" class="svg-note">Y3# · 3000~3FFF</text>

          <polyline points="278,108 300,108 300,136 223,136 223,170" class="svg-arrow-blue"/>
          <polyline points="278,92 354,92 354,170" class="svg-arrow"/>
          <polyline points="278,76 488,76 488,170" class="svg-arrow"/>
          <polyline points="278,60 622,60 622,170" class="svg-arrow"/>
          <line x1="126" y1="148" x2="650" y2="148" class="svg-dash"/>
          <polyline points="126,240 622,240 622,224" class="svg-arrow"/>
          <line x1="354" y1="240" x2="354" y2="224" class="svg-arrow"/>
          <line x1="488" y1="240" x2="488" y2="224" class="svg-arrow"/>
          <text x="223" y="256" text-anchor="middle" class="svg-txt-hot">WR# 仅接 3 片 RAM</text>
        </svg>`,
      },
      interleave8: {
        name: '第 4 章测试主观题一（64KB 低位交叉 8 体并行）',
        desc: '16 根地址线、8 根数据线，M/IO# 高电平访存，RD# 读、WR# 写。用 8 片 8K×8 RAM + 74LS138 实现低位交叉 8 体并行！',
        g1: 'M/IO#（高电平访存）',
        g2a: 'GND（0）',
        g2b: 'GND（0）',
        cba: 'A2, A1, A0（低 3 位选体！）',
        rows: Array.from({ length: 8 }, (_, i) => ({
          zone: `体 M${i} (RAM${i})`,
          hex: `000${i}H, 000${(i + 8).toString(16).toUpperCase()}H, …, FFF${(8 + i).toString(16).toUpperCase()}H`,
          binStart: `0000000000000 ${i.toString(2).padStart(3, '0')}`,
          binEnd: `1111111111111 ${i.toString(2).padStart(3, '0')}`,
          chip: '1 片 8K×8 RAM',
          addrLines: 'A15~A3（高 13 位！）',
          cs: `Y${i}#`,
          wr: 'RD#→OE#, WR#→WE#',
        })),
        svg: `<svg viewBox="0 0 700 265" class="diagram-svg">
          <rect x="16" y="20" width="114" height="225" rx="8" class="svg-box-primary"/>
          <text x="73" y="136" text-anchor="middle" class="svg-title">CPU</text>
          <text x="122" y="54" text-anchor="end" class="svg-txt-sm">M/IO#</text>
          <text x="122" y="96" text-anchor="end" class="svg-txt-hot">A2,A1,A0</text>
          <text x="122" y="148" text-anchor="end" class="svg-txt-blue">A15~A3</text>
          <text x="122" y="220" text-anchor="end" class="svg-txt-sm">RD# / WR#</text>

          <rect x="190" y="20" width="108" height="108" rx="8" class="svg-box-hot"/>
          <text x="244" y="38" text-anchor="middle" class="svg-txt-bold">74LS138</text>
          <text x="198" y="58" class="svg-note">G1 (高有效)</text>
          <text x="198" y="96" class="svg-note">C,B,A</text>
          <text x="244" y="118" text-anchor="middle" class="svg-note">G2A#=G2B#=GND</text>
          <line x1="130" y1="54" x2="190" y2="54" class="svg-line"/>
          <line x1="130" y1="92" x2="190" y2="92" class="svg-arrow" stroke-width="2.4"/>

          <rect x="210" y="168" width="114" height="50" rx="7" class="svg-box-primary"/>
          <text x="267" y="190" text-anchor="middle" class="svg-txt-bold">RAM0 (8K×8)</text>
          <text x="267" y="208" text-anchor="middle" class="svg-note">Y0# · 0000~FFF8</text>

          <rect x="348" y="168" width="114" height="50" rx="7" class="svg-box-primary"/>
          <text x="405" y="190" text-anchor="middle" class="svg-txt-bold">RAM1 (8K×8)</text>
          <text x="405" y="208" text-anchor="middle" class="svg-note">Y1# · 0001~FFF9</text>

          <text x="498" y="198" text-anchor="middle" class="svg-title">……</text>

          <rect x="532" y="168" width="132" height="50" rx="7" class="svg-box-primary"/>
          <text x="598" y="190" text-anchor="middle" class="svg-txt-bold">RAM7 (8K×8)</text>
          <text x="598" y="208" text-anchor="middle" class="svg-note">Y7# · 0007~FFFF</text>

          <polyline points="291,100 315,100 315,134 267,134 267,168" class="svg-arrow"/>
          <polyline points="291,82 405,82 405,168" class="svg-arrow"/>
          <polyline points="291,62 598,62 598,168" class="svg-arrow"/>
          <line x1="130" y1="146" x2="640" y2="146" class="svg-arrow-blue" stroke-width="2"/>
          <polyline points="130,224 598,224 598,218" class="svg-dash"/>
          <text x="430" y="250" text-anchor="middle" class="svg-note">核心要点：低位交叉 = 低 3 位 A2A1A0 选体，高 13 位 A15~A3 进芯片！RAM6 末址是 FFFEH（步长 +8）</text>
        </svg>`,
      },
    };

    container.innerHTML = `
      <div class="card">
        <h2>CPU 与主存连接 + 74LS138 片选地址划分器（老师点名压轴！）</h2>
        <div class="btn-row" style="margin-bottom:14px">
          <button class="btn sm ${defPreset === 'ex41' ? 'primary' : ''}" data-mem-p="ex41">例 4.1（PPT p.34）</button>
          <button class="btn sm ${defPreset === 'hw1' ? 'primary' : ''}" data-mem-p="hw1">第 4 章作业 1（4K+12K）</button>
          <button class="btn sm ${defPreset === 'interleave8' ? 'primary' : ''}" data-mem-p="interleave8">第 4 章测试（低位交叉 8 体）</button>
        </div>
        <div id="memPresetOut"></div>
      </div>

      <div class="card">
        <h3>自定义地址区间快速拆解器（验证任意变式题）</h3>
        <div class="form-grid">
          <div class="field"><label>起始十六进制地址（如 2000）</label><input id="memS" value="6000" /></div>
          <div class="field"><label>结束十六进制地址（如 3FFF）</label><input id="memE" value="67FF" /></div>
          <div class="field"><label>单片深度（KB，如 1/2/4/8）</label><input id="memChipK" type="number" value="2" /></div>
          <div class="field"><label>单片数据位宽（4 或 8）</label><select id="memChipW"><option value="8" selected>8 位</option><option value="4">4 位（需 2 片位扩展）</option></select></div>
        </div>
        <div id="memCustomOut"></div>
      </div>
    `;

    function showPreset(key) {
      const p = PRESETS[key];
      container.querySelectorAll('[data-mem-p]').forEach((b) => b.classList.toggle('primary', b.dataset.memP === key));
      container.querySelector('#memPresetOut').innerHTML = `
        <div class="why-box"><strong class="label">${p.name}：</strong>${p.desc}</div>
        <div class="grid-2" style="margin-bottom:10px">
          <div class="stat-card"><span class="stat-label">74LS138 使能控制端</span><strong>G1 = ${p.g1} ｜ G2A# = ${p.g2a} ｜ G2B# = ${p.g2b}</strong></div>
          <div class="stat-card"><span class="stat-label">74LS138 译码输入端 (C, B, A)</span><strong>${p.cba}</strong></div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>区域</th><th>十六进制范围</th><th>二进制地址码（首 / 末）</th><th>芯片选型</th><th>片内地址线</th><th>片选 &amp; 读写</th></tr></thead>
          <tbody>
            ${p.rows
              .map(
                (r) => `<tr>
                  <td><strong>${r.zone}</strong></td>
                  <td class="mono">${r.hex}</td>
                  <td class="mono" style="font-size:12px">${r.binStart}<br>${r.binEnd}</td>
                  <td>${r.chip}</td>
                  <td class="mono">${r.addrLines}</td>
                  <td><strong>${r.cs}</strong><br><small>${r.wr}</small></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table></div>
        <div class="diagram-wrap">${p.svg}</div>
      `;
    }

    function calcCustom() {
      const s = parseInt(container.querySelector('#memS').value.replace(/^0x|h$/gi, ''), 16);
      const e = parseInt(container.querySelector('#memE').value.replace(/^0x|h$/gi, ''), 16);
      const chipK = Number(container.querySelector('#memChipK').value);
      const chipW = Number(container.querySelector('#memChipW').value);
      const out = container.querySelector('#memCustomOut');
      if (Number.isNaN(s) || Number.isNaN(e) || e < s || chipK <= 0) {
        out.innerHTML = '<div class="trap-box">请输入合法十六进制地址区间（末址 ≥ 首址）。</div>';
        return;
      }
      const bytes = e - s + 1;
      const kb = bytes / 1024;
      const groups = kb / chipK;
      const totalChips = groups * (8 / chipW);
      const addrBits = Math.round(Math.log2(chipK * 1024));
      const bS = s.toString(2).padStart(16, '0');
      const bE = e.toString(2).padStart(16, '0');
      let same = '';
      for (let i = 0; i < 16; i++) same += bS[i] === bE[i] ? bS[i] : 'x';
      out.innerHTML = `
        <div class="why-box">
          区域容量 = <code>${e.toString(16).toUpperCase()}H - ${s.toString(16).toUpperCase()}H + 1 = ${bytes} B = ${kb} KB</code>；
          选用 <strong>${chipK}K×${chipW} 位</strong>芯片需 <strong>${groups} 组 × ${8 / chipW} 片 = ${totalChips} 片</strong>；
          片内地址线接 <code>A${addrBits - 1} ~ A0</code>（共 ${addrBits} 根）。
        </div>
        <div class="mono" style="font-size:13px;line-height:1.8">
          首址：${bS.replace(/(.{4})/g, '$1 ')} (${s.toString(16).toUpperCase().padStart(4, '0')}H)<br>
          末址：${bE.replace(/(.{4})/g, '$1 ')} (${e.toString(16).toUpperCase().padStart(4, '0')}H)<br>
          掩码：<strong>${same.replace(/(.{4})/g, '$1 ')}</strong>（0/1 为高位固定片选条件，x 为片内/组内变化位）
        </div>`;
    }

    container.querySelectorAll('[data-mem-p]').forEach((b) => b.addEventListener('click', () => showPreset(b.dataset.memP)));
    container.querySelectorAll('#memS,#memE,#memChipK,#memChipW').forEach((el) => el.addEventListener('input', calcCustom));
    showPreset(defPreset);
    calcCustom();
  }

  // ==================== 5. Cache 地址字段划分 & 块号映射 ====================
  function renderCacheTab(container, preset) {
    const defMem = (preset && preset.memMB) || 16;
    const defCache = (preset && preset.cacheKB) || 8;
    const defBlock = (preset && preset.blockB) || 32;
    const defWays = (preset && preset.ways) || 4;
    container.innerHTML = `
      <div class="card">
        <h2>Cache 地址字段划分 &amp; 块号映射计算器</h2>
        <div class="form-grid">
          <div class="field"><label>主存容量（MB，按字节编址）</label><input id="caMem" type="number" step="any" value="${defMem}" /></div>
          <div class="field"><label>Cache 容量（KB）</label><input id="caSize" type="number" step="any" value="${defCache}" /></div>
          <div class="field"><label>每字块大小（Byte）</label><input id="caBlock" type="number" value="${defBlock}" /></div>
          <div class="field">
            <label>映射方式</label>
            <select id="caMode">
              <option value="direct" ${defWays === 1 ? 'selected' : ''}>直接映射（1路）</option>
              <option value="set" ${defWays > 1 ? 'selected' : ''}>组相联映射</option>
              <option value="full" ${defWays === 0 ? 'selected' : ''}>全相联映射</option>
            </select>
          </div>
          <div class="field"><label>组相联路数 K（如 2 / 4 / 8）</label><input id="caWays" type="number" value="${defWays > 1 ? defWays : 4}" /></div>
          <div class="field"><label>测试映射：主存块号 j</label><input id="caJ" type="number" value="19" /></div>
        </div>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn sm primary" data-ca-p="16,8,32,set,4,19">例 4.11（16MB / 8KB / 32B / 4路）</button>
          <button class="btn sm" data-ca-p="1,8,128,direct,1,67">第 4 章测试（1MB / 8KB / 128B / 直接）</button>
          <button class="btn sm" data-ca-p="1,8,128,set,2,67">第 4 章测试（1MB / 8KB / 128B / 2路）</button>
          <button class="btn sm" data-ca-p="64,32,64,set,8,100">进阶变式（64MB / 32KB / 64B / 8路）</button>
        </div>
        <div id="caOut"></div>
      </div>
    `;

    function isPow2(x) {
      return x > 0 && Math.abs(Math.log2(x) - Math.round(Math.log2(x))) < 1e-9;
    }

    function compute() {
      const memMB = Number(container.querySelector('#caMem').value);
      const cacheKB = Number(container.querySelector('#caSize').value);
      const blockB = Number(container.querySelector('#caBlock').value);
      const mode = container.querySelector('#caMode').value;
      const ways = Number(container.querySelector('#caWays').value);
      const j = parseInt(container.querySelector('#caJ').value, 10) || 0;
      const out = container.querySelector('#caOut');

      const memBytes = memMB * 1024 * 1024;
      const cacheBytes = cacheKB * 1024;
      if (!isPow2(memBytes) || !isPow2(cacheBytes) || !isPow2(blockB) || cacheBytes < blockB) {
        out.innerHTML = '<div class="trap-box">请保证主存容量、Cache 容量和块大小均为 2 的整数次幂，且 Cache ≥ 块大小。</div>';
        return;
      }

      const M = Math.round(Math.log2(memBytes));
      const Cbits = Math.round(Math.log2(cacheBytes));
      const b = Math.round(Math.log2(blockB));
      const c = Cbits - b;
      const cacheBlocks = 1 << c;
      const memBlocks = 1 << (M - b);

      let barHtml = '';
      let mapDesc = '';
      let tagBits = 0,
        midBits = 0,
        midName = '';

      if (mode === 'direct') {
        midName = 'Cache 字块地址 (c)';
        midBits = c;
        tagBits = M - c - b;
        barHtml = `
          <div class="cache-seg tag" style="flex:${tagBits}">主存字块标记 t<br><span class="mono">${tagBits} 位</span></div>
          <div class="cache-seg idx" style="flex:${midBits}">Cache 块号 c<br><span class="mono">${midBits} 位</span></div>
          <div class="cache-seg off" style="flex:${b}">字块内地址 b<br><span class="mono">${b} 位</span></div>`;
        mapDesc = `主存第 <strong>${j}</strong> 号块 → 唯一映射到 Cache 第 <strong>${j % cacheBlocks}</strong> 号块（$${j} \\bmod ${cacheBlocks} = ${j % cacheBlocks}$）。`;
      } else if (mode === 'full') {
        tagBits = M - b;
        barHtml = `
          <div class="cache-seg tag" style="flex:${tagBits}">主存字块标记 (m = t + c)<br><span class="mono">${tagBits} 位</span></div>
          <div class="cache-seg off" style="flex:${b}">字块内地址 b<br><span class="mono">${b} 位</span></div>`;
        mapDesc = `全相联映射：主存第 <strong>${j}</strong> 号块可放入 Cache 的 <strong>0 ~ ${cacheBlocks - 1} 任意一块</strong>。`;
      } else {
        if (!isPow2(ways) || ways > cacheBlocks) {
          out.innerHTML = '<div class="trap-box">路数 K 必须是 2 的次幂且不超过 Cache 总块数。</div>';
          return;
        }
        const r = Math.round(Math.log2(ways));
        const q = c - r;
        const Q = 1 << q;
        midName = `组地址 (q = c - r)`;
        midBits = q;
        tagBits = M - q - b;
        barHtml = `
          <div class="cache-seg tag" style="flex:${tagBits}">主存字块标记 s = t + r<br><span class="mono">${tagBits} 位</span></div>
          <div class="cache-seg idx" style="flex:${Math.max(q, 1)}">组地址 q<br><span class="mono">${q} 位 (${Q} 组)</span></div>
          <div class="cache-seg off" style="flex:${b}">字块内地址 b<br><span class="mono">${b} 位</span></div>`;
        mapDesc = `${ways} 路组相联共 ${Q} 组：主存第 <strong>${j}</strong> 号块 → 映射到第 <strong>${j % Q}</strong> 组（$${j} \\bmod ${Q} = ${j % Q}$）中的<strong>任意一路（共 ${ways} 个槽位）</strong>。`;
      }

      out.innerHTML = `
        <div class="cache-bar">${barHtml}</div>
        <div class="why-box">
          <strong>逐步推导：</strong><br>
          ① 主存容量 $= 2^{${M}}\\text{ B} \\Rightarrow$ 主存地址 <strong>${M} 位</strong>，主存总块数 $= ${memBlocks.toLocaleString()}$ 块；<br>
          ② 块大小 $= ${blockB}\\text{ B} = 2^{${b}}\\text{ B} \\Rightarrow$ 字块内地址 $b = \\mathbf{${b}}$ 位；<br>
          ③ Cache 容量 $= 2^{${Cbits}}\\text{ B} \\Rightarrow$ Cache 总块数 $= 2^{${c}} = \\mathbf{${cacheBlocks}}$ 块；<br>
          ④ 校验字段总宽：${tagBits}${midBits ? ' + ' + midBits : ''} + ${b} = <strong>${M} 位</strong> ✓。<br>
          ⑤ 块映射示例：${mapDesc}
        </div>`;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    }

    container.querySelectorAll('#caMem,#caSize,#caBlock,#caMode,#caWays,#caJ').forEach((el) => el.addEventListener('input', compute));
    container.querySelectorAll('[data-ca-p]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const [m, c, b, md, w, j] = btn.dataset.caP.split(',');
        container.querySelector('#caMem').value = m;
        container.querySelector('#caSize').value = c;
        container.querySelector('#caBlock').value = b;
        container.querySelector('#caMode').value = md;
        container.querySelector('#caWays').value = w;
        container.querySelector('#caJ').value = j;
        compute();
      })
    );
    compute();
  }

  // ==================== 6. 指令系统双小工具（扩展操作码 + 相对寻址） ====================
  function renderIsaTab(container) {
    container.innerHTML = `
      <div class="card">
        <h2>① 扩展操作码编码空间守恒验算器</h2>
        <div class="form-grid">
          <div class="field"><label>指令字长 L（位）</label><input id="opL" type="number" value="16" /></div>
          <div class="field"><label>每个地址字段位数 a</label><input id="opA" type="number" value="6" /></div>
          <div class="field"><label>二地址指令条数 N₂</label><input id="opN2" type="number" value="12" /></div>
          <div class="field"><label>一地址指令条数 N₁</label><input id="opN1" type="number" value="254" /></div>
        </div>
        <div class="btn-row" style="margin-bottom:10px">
          <button class="btn sm primary" data-op-p="16,6,12,254">第 6 章习题 17（12 / 254 → 128）</button>
          <button class="btn sm" data-op-p="16,4,15,15">复习 PPT p.47（4位地址）</button>
        </div>
        <div id="opOut"></div>
      </div>

      <div class="card">
        <h2>② 相对寻址 PC 与补码位移量计算器（避开「漏加指令长度」坑！）</h2>
        <div class="form-grid">
          <div class="field">
            <label>题干给的 PC 时机</label>
            <select id="relWhen">
              <option value="before" selected>本条指令首地址（取指前，需先 + 指令长）</option>
              <option value="after">取指结束后 PC（已加过，直接 + 位移）</option>
            </select>
          </div>
          <div class="field"><label>PC 十六进制值（如 2000）</label><input id="relPC" value="2000" /></div>
          <div class="field"><label>本条指令占多少寻址单元（按字节2B填2，按字填1）</label><input id="relLen" type="number" value="2" /></div>
          <div class="field">
            <label>计算模式</label>
            <select id="relDir">
              <option value="toTarget" selected>已知 8 位补码位移量 → 求目标地址 EA</option>
              <option value="toOffset">已知目标地址 EA → 反推 8 位补码位移量</option>
            </select>
          </div>
          <div class="field"><label>位移量（十六进制如 06 / FC）或目标地址（如 2008）</label><input id="relVal" value="06" /></div>
        </div>
        <div class="btn-row" style="margin-bottom:10px">
          <button class="btn sm primary" data-rel-p="before,2000,2,toOffset,2008">PPT p.66（2000H→2008H 反推 06H）</button>
          <button class="btn sm" data-rel-p="after,2004,2,toTarget,FC">题库填空 17（取指后 2004H + FCH）</button>
          <button class="btn sm" data-rel-p="before,4000,1,toTarget,06">第 6 章习题 14（按字 4000H + 06H）</button>
        </div>
        <div id="relOut"></div>
      </div>
    `;

    function calcOp() {
      const L = Number(container.querySelector('#opL').value);
      const a = Number(container.querySelector('#opA').value);
      const n2 = Number(container.querySelector('#opN2').value);
      const n1 = Number(container.querySelector('#opN1').value);
      const out = container.querySelector('#opOut');
      const total = Math.pow(2, L);
      const used2 = n2 * Math.pow(2, 2 * a);
      const used1 = n1 * Math.pow(2, a);
      const rem0 = total - used2 - used1;
      const op2Bits = L - 2 * a;
      out.innerHTML =
        rem0 < 0
          ? `<div class="trap-box">编码空间超限！总空间 $2^{${L}}=${total}$，已消耗 ${used2 + used1}，溢出 ${-rem0}。</div>`
          : `<div class="why-box">
              二地址 OP 占 ${op2Bits} 位（共 ${Math.pow(2, op2Bits)} 个编码），用掉 ${n2} 条，剩 ${Math.pow(2, op2Bits) - n2} 个前缀 → 一地址可用 ${(Math.pow(2, op2Bits) - n2) * Math.pow(2, a)} 个编码；<br>
              一地址用掉 ${n1} 条，剩 ${(Math.pow(2, op2Bits) - n2) * Math.pow(2, a) - n1} 个前缀 → <strong>零地址最多还可定义 ${rem0} 条</strong>！<br>
              <small>守恒校验：$2^{${L}} - ${n2}\\times 2^{${2 * a}} - ${n1}\\times 2^{${a}} = ${total} - ${used2} - ${used1} = \\mathbf{${rem0}}$</small>
            </div>`;
      if (window.CO_APP) window.CO_APP.renderMath(out);
    }

    function calcRel() {
      const when = container.querySelector('#relWhen').value;
      const pc = parseInt(container.querySelector('#relPC').value.replace(/^0x|h$/gi, ''), 16);
      const len = Number(container.querySelector('#relLen').value);
      const dir = container.querySelector('#relDir').value;
      const v = parseInt(container.querySelector('#relVal').value.replace(/^0x|h$/gi, ''), 16);
      const out = container.querySelector('#relOut');
      if (Number.isNaN(pc) || Number.isNaN(v)) {
        out.innerHTML = '<div class="trap-box">请输入合法十六进制数。</div>';
        return;
      }
      const pcAfter = when === 'before' ? pc + len : pc;
      if (dir === 'toTarget') {
        const off = v >= 128 ? v - 256 : v;
        const ea = pcAfter + off;
        out.innerHTML = `<div class="why-box">
          ① 取指结束后 <code>PC = ${pcAfter.toString(16).toUpperCase().padStart(4, '0')}H</code>${when === 'before' ? `（${pc.toString(16).toUpperCase()}H + ${len}）` : '（题目已给取指后值）'}；<br>
          ② 8 位补码 <code>${v.toString(16).toUpperCase().padStart(2, '0')}H</code> = 十进制 <strong>${off}</strong>；<br>
          ③ 转移目标地址 <strong>EA = ${ea.toString(16).toUpperCase().padStart(4, '0')}H</strong>。
        </div>`;
      } else {
        const diff = v - pcAfter;
        const hexOff = (diff & 0xff).toString(16).toUpperCase().padStart(2, '0');
        out.innerHTML = `<div class="why-box">
          ① 取指结束后 <code>PC = ${pcAfter.toString(16).toUpperCase().padStart(4, '0')}H</code>；<br>
          ② 所需位移量 $= ${v.toString(16).toUpperCase()}H - ${pcAfter.toString(16).toUpperCase()}H = ${diff}$（十进制）；<br>
          ③ 8 位补码位移字段 = <strong>${diff < -128 || diff > 127 ? '超出 8 位补码范围 (-128~+127)！' : hexOff + 'H'}</strong>。
        </div>`;
      }
    }

    container.querySelectorAll('#opL,#opA,#opN2,#opN1').forEach((el) => el.addEventListener('input', calcOp));
    container.querySelectorAll('[data-op-p]').forEach((b) =>
      b.addEventListener('click', () => {
        const [l, a, n2, n1] = b.dataset.opP.split(',');
        container.querySelector('#opL').value = l;
        container.querySelector('#opA').value = a;
        container.querySelector('#opN2').value = n2;
        container.querySelector('#opN1').value = n1;
        calcOp();
      })
    );
    container.querySelectorAll('#relWhen,#relPC,#relLen,#relDir,#relVal').forEach((el) => el.addEventListener('input', calcRel));
    container.querySelectorAll('[data-rel-p]').forEach((b) =>
      b.addEventListener('click', () => {
        const [w, pc, ln, dr, v] = b.dataset.relP.split(',');
        container.querySelector('#relWhen').value = w;
        container.querySelector('#relPC').value = pc;
        container.querySelector('#relLen').value = ln;
        container.querySelector('#relDir').value = dr;
        container.querySelector('#relVal').value = v;
        calcRel();
      })
    );
    calcOp();
    calcRel();
  }

  return {
    mount(root, initialTab = 'mul', preset = null) {
      const tabs = [
        { id: 'mul', label: '① 原码一位乘' },
        { id: 'fp', label: '② 补码浮点加减' },
        { id: 'mem', label: '③ 74LS138 主存连接' },
        { id: 'cache', label: '④ Cache 地址划分' },
        { id: 'code', label: '⑤ 编码 & IEEE 754' },
        { id: 'isa', label: '⑥ 扩展操作码 & 相对寻址' },
      ];
      let cur = tabs.some((t) => t.id === initialTab) ? initialTab : 'mul';
      root.innerHTML = `
        <div class="page-head">
          <h1>6 合 1 交互步进演算自检器</h1>
          <div class="page-meta">先自己在纸上手算，再用下方步进演算器逐拍核对——卡在哪一步立刻定位！</div>
        </div>
        <div class="tool-tabs">
          ${tabs.map((t) => `<button class="tool-tab ${t.id === cur ? 'active' : ''}" data-t="${t.id}">${t.label}</button>`).join('')}
        </div>
        <div id="toolStage"></div>
      `;
      const stage = root.querySelector('#toolStage');
      const openTab = (id, p) => {
        cur = id;
        root.querySelectorAll('.tool-tab').forEach((b) => b.classList.toggle('active', b.dataset.t === id));
        if (id === 'code') renderCodeTab(stage, p);
        else if (id === 'mul') renderMulTab(stage, p);
        else if (id === 'fp') renderFpTab(stage, p);
        else if (id === 'mem') renderMemTab(stage, p);
        else if (id === 'cache') renderCacheTab(stage, p);
        else renderIsaTab(stage, p);
      };
      root.querySelectorAll('.tool-tab').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.t, null)));
      openTab(cur, preset);
    },
  };
})();
