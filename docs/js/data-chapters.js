// Six Chapters of "原理讲透" Notes (aligned to the 71-slide Final Review PPT + 150-question bank + Yuketang quizzes)
window.CO_CHAPTERS = {
  ch1: {
    id: 'ch1',
    num: '第一章',
    title: '计算机系统概述 & CPU 性能指标',
    pptRef: '复习 PPT p.2–12（11 页）+ 复习题库性能指标',
    weight: '基础必拿（约 10–15 分，选择/判断/填空/简答）',
    summary: '理解冯·诺依曼存储程序思想、现代硬件架构、MAR/MDR 访存模型、一条指令从取指到执行的微动作，以及用主频/CPI/机器周期量化 CPU 性能。',
    sections: [
      {
        id: 'ch1-1',
        title: '1.1 计算机系统组成 & 冯·诺依曼机 vs 现代结构',
        badge: '必考简答',
        why: '为什么早期电脑以「运算器」为中心，而现代电脑改成以「存储器」为中心？因为早期没有高速 I/O 通道，外设传数据都要穿过运算器，把昂贵的 CPU 堵死了；改成以存储器为中心后，I/O 可以直接（或经 DMA）与主存交换，CPU 专心算术控制。',
        points: [
          '<strong>系统组成</strong>：计算机系统 = <strong>硬件系统</strong>（实体：主机 + 外设）+ <strong>软件系统</strong>（具有各类特殊功能的程序）。性能由软硬件功能综合决定。',
          '<strong>主机 vs 外设</strong>：<strong>CPU = 运算器 + 控制器</strong>；<strong>主机 = CPU + 主存储器</strong>；外设（I/O 设备）= 输入设备 + 输出设备 + 辅助存储器（硬盘等）。',
          '<strong>早期冯·诺依曼计算机 6 大特点</strong>（复习 PPT p.5 重点高亮 + 简答第 10 题）：<br>① 由<strong>五大部件</strong>（运算器、控制器、存储器、输入设备、输出设备）组成；<br>② <strong>指令和数据以同等地位存于存储器</strong>，均可按地址寻访；<br>③ 指令和数据均用<strong>二进制</strong>表示（物理器件双稳态易实现、规则简单、便于门电路实现）；<br>④ 指令由<strong>操作码和地址码</strong>组成；<br>⑤ <strong>存储程序</strong>（按程序顺序自动执行）；<br>⑥ <strong>以运算器为中心</strong>（现代改进为：<strong>以存储器为中心</strong>）。',
          '<strong>机器字长</strong>（复习 PPT p.4 红框）：计算机<strong>一次整数运算所能处理的二进制位数</strong>（通常等于通用寄存器/ALU 宽度，如 8086 为 16 位，80386 为 32 位，Pentium 起 64 位）。',
        ],
        svg: `<svg viewBox="0 0 680 220" class="diagram-svg" role="img" aria-label="早期冯诺依曼机与现代计算机结构对比">
          <defs><marker id="arr1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
          <rect x="10" y="12" width="315" height="196" rx="10" class="svg-frame"/>
          <text x="167" y="34" text-anchor="middle" class="svg-title">早期冯·诺依曼机（以运算器为中心）</text>
          <rect x="118" y="48" width="98" height="30" rx="6" class="svg-box"/>
          <text x="167" y="68" text-anchor="middle" class="svg-txt">存储器</text>
          <rect x="112" y="96" width="110" height="34" rx="6" class="svg-box-hot"/>
          <text x="167" y="118" text-anchor="middle" class="svg-txt-bold">运算器（中心）</text>
          <rect x="118" y="150" width="98" height="30" rx="6" class="svg-box"/>
          <text x="167" y="170" text-anchor="middle" class="svg-txt">控制器</text>
          <rect x="22" y="98" width="62" height="30" rx="6" class="svg-box-soft"/>
          <text x="53" y="118" text-anchor="middle" class="svg-txt-sm">输入</text>
          <rect x="250" y="98" width="62" height="30" rx="6" class="svg-box-soft"/>
          <text x="281" y="118" text-anchor="middle" class="svg-txt-sm">输出</text>
          <line x1="84" y1="113" x2="110" y2="113" class="svg-line" marker-end="url(#arr1)"/>
          <line x1="222" y1="113" x2="248" y2="113" class="svg-line" marker-end="url(#arr1)"/>
          <line x1="167" y1="78" x2="167" y2="95" class="svg-line" marker-start="url(#arr1)" marker-end="url(#arr1)"/>
          <line x1="167" y1="130" x2="167" y2="149" class="svg-dash" marker-start="url(#arr1)" marker-end="url(#arr1)"/>
          <text x="167" y="198" text-anchor="middle" class="svg-note">I/O 与存储器交换必须经过运算器</text>

          <rect x="355" y="12" width="315" height="196" rx="10" class="svg-frame"/>
          <text x="512" y="34" text-anchor="middle" class="svg-title">现代计算机结构（以存储器为中心）</text>
          <rect x="463" y="48" width="98" height="30" rx="6" class="svg-box"/>
          <text x="512" y="68" text-anchor="middle" class="svg-txt">运算器</text>
          <rect x="457" y="96" width="110" height="34" rx="6" class="svg-box-primary"/>
          <text x="512" y="118" text-anchor="middle" class="svg-txt-bold">存储器（中心）</text>
          <rect x="463" y="150" width="98" height="30" rx="6" class="svg-box"/>
          <text x="512" y="170" text-anchor="middle" class="svg-txt">控制器</text>
          <rect x="367" y="98" width="62" height="30" rx="6" class="svg-box-soft"/>
          <text x="398" y="118" text-anchor="middle" class="svg-txt-sm">输入</text>
          <rect x="595" y="98" width="62" height="30" rx="6" class="svg-box-soft"/>
          <text x="626" y="118" text-anchor="middle" class="svg-txt-sm">输出</text>
          <line x1="429" y1="113" x2="455" y2="113" class="svg-line" marker-end="url(#arr1)"/>
          <line x1="567" y1="113" x2="593" y2="113" class="svg-line" marker-end="url(#arr1)"/>
          <line x1="512" y1="78" x2="512" y2="95" class="svg-line" marker-start="url(#arr1)" marker-end="url(#arr1)"/>
          <line x1="512" y1="130" x2="512" y2="149" class="svg-dash" marker-start="url(#arr1)" marker-end="url(#arr1)"/>
          <text x="512" y="198" text-anchor="middle" class="svg-note">CPU = 运算器 + 控制器；主机 = CPU + 主存</text>
        </svg>`,
        trap: '常见坑：<strong>主机 = CPU + 主存</strong>，不包含外存/硬盘（辅存属于 I/O 外设）；也不等于“运算器+控制器”（那是 CPU）。',
      },
      {
        id: 'ch1-2',
        title: '1.2 主存基本组成（MAR / MDR）与四个易混“存储”概念',
        badge: '必考概念',
        why: '把主存想象成菜鸟驿站（复习 PPT p.9）：存储体是货架，MAR 是记取件码的便签（地址），MDR 是交接包裹的柜台（数据）。CPU 读写内存永远只跟 MAR 和 MDR 打交道。',
        points: [
          '<strong>MAR（Memory Address Register，存储地址寄存器）</strong>：保存<strong>当前待访问的主存单元地址</strong>。MAR 位数 = 地址总线位数，反映<strong>存储单元的个数</strong>（若 MAR=4 位，则最多有 $2^4 = 16$ 个存储单元）。',
          '<strong>MDR（Memory Data Register，存储数据寄存器）</strong>：暂存<strong>从主存读出或准备写入主存的数据</strong>。<strong>MDR 位数 = 存储字长</strong>。',
          '<strong>四概念精准辨析</strong>（复习 PPT p.10）：<br>• <strong>存储元</strong>：存放 1 bit 二进制的电子元件（最小物理单位）。<br>• <strong>存储单元</strong>：若干存储元组成，每个地址对应一个存储单元。<br>• <strong>存储字（word）</strong>：一个存储单元里存放的那一串二进制代码组合。<br>• <strong>存储字长</strong>：一个存储单元中二进制代码的位数（注意：<strong>1 Byte = 8 bit</strong> 固定，而 1 word 可为 16/32/64 bit）。',
        ],
        trap: '注意区分：MAR 存的是<strong>地址</strong>（不是数据），MDR 存的是<strong>数据</strong>（不是地址）；题库判断题专门把 MAR 和 MDR 互换挖坑！',
      },
      {
        id: 'ch1-3',
        title: '1.3 C 语言编译工具链 & 经典取指执行全过程',
        badge: '高频必背',
        why: '既然指令和数据都以 0/1 同等存放在主存里，CPU 怎么知道读出来的 `01001010` 是指令还是数据？答案不在二进制编码本身，而在<strong>时间阶段</strong>：取指周期读进来送 IR 的一律当指令，执行周期读进来送 ACC/ALU 的一律当数据！',
        points: [
          '<strong>C 程序 → 可执行文件 4 阶段</strong>（复习 PPT p.11 黄底高亮）：<br><code>hello.c</code>（源程序）→ <strong>预处理器</strong>（处理 <code>#include/#define</code>）→ <code>hello.i</code> → <strong>编译器</strong> → <code>hello.s</code>（汇编程序）→ <strong>汇编器</strong> → <code>hello.o</code>（机器语言目标模块）→ <strong>链接器</strong>（与 <code>printf.o</code> 等合并）→ <code>hello.exe</code>（可执行文件）。',
          '<strong>经典 CPU 内部 5 大部件分工</strong>（简答第 6 题）：<br>• <strong>ALU</strong>：算术逻辑单元，运算器的核心，完成算术与逻辑运算。<br>• <strong>CU</strong>：控制单元，分析指令操作码并发出控制信号。<br>• <strong>PC</strong>：程序计数器，保存<strong>下一条待取指令的地址</strong>（带自动加 1 能力）。<br>• <strong>IR</strong>：指令寄存器，存放<strong>当前正在执行的指令</strong>，供译码使用。<br>• <strong>ACC</strong>：累加器，暂存操作数或 ALU 运算结果。',
          '<strong>一条“取数指令”完整微流程</strong>（复习 PPT p.12）：<br><strong>① 取指令（必经步骤）</strong>：$(PC) \\to MAR \\to M(MAR) \\to MDR \\to (MDR) \\to IR$，同时 $(PC)+1 \\to PC$。<br><strong>② 分析指令</strong>：$OP(IR) \\to CU$（译码并发出控制信号）。<br><strong>③ 执行指令（因指令而异，如取数）</strong>：$Ad(IR) \\to MAR \\to M(MAR) \\to MDR \\to (MDR) \\to ACC$。',
          '<strong>CPU 区分指令与数据的依据</strong>：<strong>指令周期的不同阶段</strong>（取指阶段取的是指令，执行阶段取的是数据）。',
        ],
        trap: '经典取指的第一步永远是 <code>(PC) → MAR</code>！取指结束时当前指令停留在 <strong>IR</strong> 中（不是 MDR 或 PC）。',
      },
      {
        id: 'ch1-4',
        title: '1.4 CPU 性能指标与换算公式（题库高频计算）',
        badge: '计算必会',
        why: '买 CPU 只看“主频 5GHz”为什么会踩坑？因为跑完一个程序的时间不仅取决于每秒震荡多少次（主频），还取决于程序有多少条指令（IC），以及每条指令平均耗费多少个时钟周期（CPI）——三者相乘才是真速度。',
        points: [
          '<strong>时钟周期 $T_{\\text{clk}}$ 与主频 $f$</strong>：$$T_{\\text{clk}} = \\frac{1}{f}$$ 例：$f = 100\\text{ MHz} \\Rightarrow T_{\\text{clk}} = \\frac{1}{100 \\times 10^6}\\text{ s} = 10\\text{ ns}$；若 $f = 200\\text{ MHz}$ 且 1 个机器周期 = 4 个时钟周期，则机器周期 $= 4 \\times 5\\text{ ns} = 20\\text{ ns}$。',
          '<strong>CPI（Cycles Per Instruction）</strong>：平均执行一条指令所需的时钟周期数。',
          '<strong>CPU 执行时间核心公式</strong>：$$\\text{CPU 执行时间} = \\text{指令条数 (IC)} \\times \\text{CPI} \\times T_{\\text{clk}} = \\frac{\\text{IC} \\times \\text{CPI}}{f}$$',
          '<strong>响应时间 vs 吞吐量</strong>：<strong>响应时间</strong> = 用户发出请求到获得结果的等待时间；<strong>吞吐量</strong> = 单位时间内处理的请求数量。',
        ],
        trap: '判断题经典坑：“两台计算机主频相同，则执行同一程序时间一定相同” → <strong>错！</strong>还取决于指令条数（指令集/编译器）和平均 CPI！',
      },
    ],
  },

  ch2: {
    id: 'ch2',
    num: '第二章',
    title: '数据的表示和运算（含老师点名两大计算题）',
    pptRef: '复习 PPT p.13–22（10 页）+ 雨课堂作业 1/2 + 单元测试',
    weight: '核心重灾区（约 20–25 分，必考大题 + 高频边界选择）',
    summary: '从模运算讲透原/反/补/移码与溢出的本质，彻底吃透老师点名的「原码一位乘法」与「补码浮点加减全流程（含规格化特例）」。',
    sections: [
      {
        id: 'ch2-1',
        title: '2.1 数制转换 & 原/反/补/移码的底层本质',
        badge: '核心基础',
        why: '计算机为什么几乎全用<strong>补码</strong>存整数？想象一个 12 小时的时钟：想把 10 点调回 7 点（减 3），你可以倒拨 3 格，也可以顺拨 9 格（$+9 \\equiv -3 \\pmod{12}$）。补码就是把负数映射到模 $2^n$ 的正余数上，让<strong>减法彻底变成加法</strong>，且符号位直接参与运算，硬件省掉减法器！',
        points: [
          '<strong>二 ↔ 八 / 十六进制</strong>：以小数点为界，<strong>3 位一组变八进制，4 位一组变十六进制</strong>；整数高位补 0，小数低位补 0。例：$(110101.101)_2 = (65.5)_8 = (35.A)_{16}$。',
          '<strong>正数</strong>：原码 = 反码 = 补码；<strong>负数</strong>：原码除符号位取反 → 反码；反码末位 +1 → 补码（速算：从右往左找到第一个 <code>1</code>，它和右边照抄，它左边除符号位外全取反）。',
          '<strong>由 $[X]_补$ 求 $[-X]_补$（万能法，无论正负）</strong>：<strong>连同符号位一起按位取反，末位加 1</strong>！例：$[+25]_补 = 00011001 \\to [-25]_补 = 11100111$。',
          '<strong>补码转真值最快公式（防算错必用！）</strong>：把 8 位补码 $b_7b_6\\dots b_0$ 的最高位赋予<strong>负权 $-2^7 = -128$</strong>，其余位正常正权相加：$$x = -b_7 \\cdot 2^7 + \\sum_{i=0}^{6} b_i \\cdot 2^i$$ 例：`9BH` $= 1001\\,1011_2 \\Rightarrow -128 + 16 + 8 + 2 + 1 = -101$（绝不会算错！）。',
          '<strong>移码（专用于浮点阶码）</strong>：$[x]_移 = x + 2^{n-1}$（即<strong>把补码的符号位取反</strong>）。为什么阶码用移码？因为移码把负数平移成了无符号非负数，硬件直接按无符号大小比阶码（全 0 最小 $=-128$，全 1 最大 $=+127$），对阶时极其方便！',
          '<strong>补码边界条件秒推技巧</strong>（高频选择题）：<br>• 8 位定点整数 $x = -2^7 + (x_6x_5\\dots x_0)_2$：若 6 位补码 `1,x1x2x3x4x5` 要 $x < -16$，因为 $-32 + 16 = -16$，所以权重为 16 的 <code>x1 必须为 0</code>，其余任意！<br>• 补码小数 `1.x1x2x3x4` $= -1 + \\frac{x_1}{2} + \\dots$：要 $x > -1/2$，必须 $-1 + 1/2 + \\text{正数} > -1/2$，故 <code>x1=1 且 x2~x4 至少一个为 1</code>！',
        ],
        trap: '<strong>4 大必杀陷阱</strong>：① 原/反码的 0 有两种表示（反码 `-0` 是 `11111111`！），补/移码的 0 唯一；② 8 位补码多表示一个最小负数 `-128` (`10000000`)，定点小数只有补码能表示 `-1` (`1.0000`)；③ 8 位移码 `00000000` 表示 `-128`，求 `[-X]移` 会溢出（部分旧题库误标 `10000000`，考试按原理认准 `-128` 的移码是 `00000000`）；④ C 语言 `short` 扩 `int` 有符号用<strong>符号扩展</strong>（补最高位），无符号用<strong>零扩展</strong>（补 0）。',
      },
      {
        id: 'ch2-2',
        title: '2.2 补码加减溢出判定 & 算术/逻辑移位',
        badge: '必考小题',
        why: '为什么用双符号位（模 4 补码）能一眼抓出溢出？因为正常的数两个符号位永远相等（正 `00`，负 `11`）。一旦两正数相加结果撞破天花板，进位就会把低符号位顶成 1（变成 `01`）；两负数相加撞穿地板，高符号位保持 1 而低符号位被冲成 0（变成 `10`）。而且<strong>最高符号位永远代表真实符号</strong>！',
        points: [
          '<strong>溢出根本原因</strong>：运算真实结果超出了固定位数能表示的范围。<strong>两异号数相加（或同号数相减）绝不会溢出！</strong>',
          '<strong>三种等价溢出判据</strong>：<br>① <strong>双符号位法（最常用）</strong>：$S_{f1} \\oplus S_{f2} = 1$ 溢出；<code>01</code> = <strong>正溢出</strong>，<code>10</code> = <strong>负溢出</strong>；<code>00</code>/<code>11</code> 无溢出。<br>② <strong>单符号位进位法</strong>：符号位进位 $C_s$ 与最高数值位进位 $C_1$ 异或，$C_s \\oplus C_1 = 1$ 溢出（注意：<strong>不能</strong>只看最高位有无进位！）。',
          '<strong>移位规则对比</strong>：<br>• <strong>逻辑移位</strong>（无符号数 & 原码一位乘）：无论左移右移，空位一律<strong>补 0</strong>。<br>• <strong>算术移位（补码）</strong>：符号位不变；<strong>右移高位补符号位</strong>（负数补 1，如 `11110100` 算术右移 1 位得 `11111010`），<strong>左移低位补 0</strong>（若移出位 ≠ 符号位则溢出）。',
        ],
        trap: '判断“补码加法只要最高位有进位就溢出” → <strong>错！</strong>例：`(-1) + (-1) = 11111111 + 11111111 = (1)11111110 = -2`，最高位有进位但完全没溢出！',
      },
      {
        id: 'ch2-3',
        title: '2.3 【老师点名大题①】原码一位乘法（例 6.21）',
        badge: '必考大题',
        why: '手算乘法时我们把乘数每一位去乘被乘数，然后错位相加。硬件里没法把 $n$ 行全存下来最后再加，而是用一个「部分积寄存器」边加边向右移：每次只看乘数的<strong>最低位</strong>（为 1 就加 $|x|$，为 0 就加 $0$），然后把「部分积 + 乘数」拼在一起整体<strong>逻辑右移 1 位</strong>——乘数空出的高位刚好拿来存部分积挤出来的低位！',
        points: [
          '<strong>Step 1 符号位单独算</strong>：$P_f = x_0 \\oplus y_0$（同号为 0，异号为 1）。',
          '<strong>Step 2 取绝对值</strong>：$x^* = |x|, y^* = |y|$（小数形式，如 $x = -0.1110 \\Rightarrow x^* = 0.1110$）。部分积初态 $z_0 = 0.0000$（注意小数点前用 <strong>1 位或 2 位</strong>缓冲进位，复习 PPT 用 1 位整数位，相加可能进到 `1.xxxx`，随后立刻逻辑右移 1 位即可恢复 `0.xxxx`）。',
          '<strong>Step 3 循环 $n$ 拍（$n$ = 尾数数值位数）</strong>：<br>看当前乘数寄存器<strong>最末位</strong>：<br>• 若为 <code>1</code>：部分积 $+ x^*$，再整体（部分积 + 乘数）<strong>逻辑右移 1 位</strong>；<br>• 若为 <code>0</code>：部分积 $+ 0$，再整体<strong>逻辑右移 1 位</strong>。',
          '<strong>Step 4 拼接结果</strong>：循环 $n$ 次后，乘数原位全被移出，此时「部分积（高 $n$ 位）+ 乘数寄存器（低 $n$ 位）」即为 $2n$ 位绝对值积 $x^* \\cdot y^*$，再拼上符号位 $P_f$ 得 $[x \\cdot y]_原$！',
          '<strong>三大考点特征</strong>（复习 PPT p.18）：① 绝对值运算 ② 用移位次数判断结束 ③ <strong>逻辑右移</strong>。',
        ],
        trap: '千万别把原码一位乘的右移写成算术右移！因为部分积加完可能出现 `1.0001`（这里的 `1` 是数值进位，不是负号），必须<strong>逻辑右移高位补 0</strong> 变成 `0.1000`（1 移入乘数最高位）！立刻去「5 合 1 演算器」逐拍走一遍例 6.21 和作业 2 Q3！',
      },
      {
        id: 'ch2-4',
        title: '2.4 【老师点名大题②】补码浮点数加减运算 & IEEE 754',
        badge: '必考大题',
        why: '科学计数法算 $1.2 \\times 10^3 + 3.4 \\times 10^2$ 必须先对齐指数再加底数，最后把结果重新调成标准科学计数法。浮点加减一模一样，只是二进制里多了两个硬件讲究：① 必须<strong>小阶向大阶对齐</strong>（右移丢的是极小尾数，左移会丢最高有效位）；② 阶码和尾数都用<strong>双符号位补码</strong>，一眼防溢出！',
        points: [
          '<strong>IEEE 754 单精度（32 位）</strong>：1 位符号 $S$ + 8 位阶码 $E$（移码，偏置 127）+ 23 位尾数 $M$（隐含整数位 `1.`）。阶码位数决定<strong>表示范围</strong>，尾数位数决定<strong>表示精度</strong>，基数隐含为 2。',
          '<strong>机器补码浮点加减 5 步标准流程</strong>（复习 PPT p.19–22）：<br><strong>① 写成双符号位补码</strong>：阶码用双符号位（如 $00,01$），尾数用双符号位（如 $00.1101$，负数 $y=(-0.1010)\\times 2^{11} \\Rightarrow [y]_补 = 00,11;\\; 11.0110$）。<br><strong>② 对阶</strong>：求阶差 $[\\Delta j]_补 = [j_x]_补 + [-j_y]_补$。若 $\\Delta j < 0$ 说明 $j_x < j_y$，把 $x$ 的尾数<strong>算术右移</strong> $|\\Delta j|$ 位，同时 $j_x$ 增大为 $j_y$（小阶向大阶看齐）。<br><strong>③ 尾数求和/差</strong>：直接用双符号位补码相加（若求 $x-y$，则加 $[-S_y]_补$，连同双符号位一起取反加 1）。<br><strong>④ 规格化</strong>（复习 PPT p.20–22 极高频！）：<br>• 若双符号位为 <code>01</code> 或 <code>10</code>（尾数溢出）→ <strong>右规</strong>：尾数算术右移 1 位（保留最高符号位），<strong>阶码加 1</strong>；<br>• 若符号位与第一数值位<strong>相同</strong>（`00.0xx` 或 `11.1xx`）→ <strong>左规</strong>：尾数左移 1 位（低位补 0），<strong>阶码减 1</strong>，直到符号位与第一数值位不同为止！<br>• <strong>两个必考特例</strong>（p.21）：$S = -1/2 = -0.1000 \\Rightarrow [S]_补 = 1.1000$（符号位与第 1 位同为 1，<strong>不是规格化数</strong>，需左规）；$S = -1 \\Rightarrow [S]_补 = 1.0000$（符号位与第 1 位不同，<strong>是规格化数</strong>）。<br><strong>⑤ 舍入与阶码溢出判断</strong>：0 舍 1 入 / 恒置 1 法；若阶码双符号位为 `01` 为<strong>上溢</strong>（机器停机报错），`10` 为<strong>下溢</strong>（按机器零处理）。',
        ],
        trap: '常见失分点：① 负数尾数右移时是<strong>算术右移补 1</strong>（正数补 0），如 `11.0110` 右移 1 位变 `11.1011`；② 最后写答案时，题目若问真值，别忘了把补码尾数还原成原码/真值，如 `00,10; 11.0010` 的真值是 $(-0.1110) \\times 2^{10}$！',
      },
      {
        id: 'ch2-5',
        title: '2.5 【冲 90+ 选学折叠】原码加减交替除法（雨课堂作业 2 Q2）',
        badge: '选学防冷门',
        collapsible: true,
        why: '复习 PPT 已删去除法，但雨课堂第二章作业 2 第 2 题考过原码加减交替法（不恢复余数法）。花 5 分钟懂原理，万一卷面出现也能稳拿满分。',
        points: [
          '<strong>前提与符号</strong>：定点小数除法要求 $|x| < |y|$（否则溢出）；商符号 $Q_f = x_0 \\oplus y_0$，数值部分用绝对值的补码 $[x^*]_补, [y^*]_补, [-y^*]_补$ 运算（双符号位）。',
          '<strong>加减交替口诀（为什么不用恢复余数？）</strong>：设当前余数 $R_i < 0$，传统恢复余数法要先 $+y^*$ 再左移再 $-y^*$，即 $2(R_i + y^*) - y^* = 2R_i + y^*$！所以直接总结成 1 句话：<br>• 初始：$R_0 = [x^*]_补 + [-y^*]_补$；<br>• 每次看当前余数符号：<strong>余数为正（`00`）→ 上商 <code>1</code>，余数左移 1 位后减 $y^*$（加 $[-y^*]_补$）</strong>；<strong>余数为负（`11`）→ 上商 <code>0</code>，余数左移 1 位后加 $y^*$（加 $[y^*]_补$）</strong>。<br>• 重复得到 $n+1$ 位商（含小数点前 1 位 0）；若最后一次余数为负，需 $+[y^*]_补$ 恢复正余数（仅求商时可省，但写余数必须恢复）。',
        ],
        trap: '记忆点：原码加减交替法看<strong>余数正负</strong>上商（正上 1、负上 0），只有<strong>最后一次余数为负</strong>时才需要恢复一次余数。',
      },
    ],
  },

  ch3: {
    id: 'ch3',
    num: '第三章',
    title: '系统总线（架构 · 判优 · 通信 · 带宽）',
    pptRef: '复习 PPT p.23–29（7 页）+ 第三章单元测试 & 作业',
    weight: '高性价比拿分区（约 12–16 分，选择/判断/填空/简答/小计算）',
    summary: '理解总线“分时共享”核心约束、三类系统总线、集中式判优控制线数推演、总线周期 4 阶段、异步三种互锁波形，以及带宽/波特率计算。',
    sections: [
      {
        id: 'ch3-1',
        title: '3.1 总线概念、分类、四大特性与多总线结构',
        badge: '必考简答',
        why: '早期电脑部件之间点对点连线（分散连接），每多插一块显卡/网卡都要改主板布线。总线改成「公共高速公路」，所有模块挂在上面，代价是<strong>同一时刻只能有一个部件发送数据</strong>（分时共享），但多个部件可以同时接收！',
        points: [
          '<strong>定义</strong>：总线是一组能为多个部件<strong>分时共享</strong>的公共信息传送线路。',
          '<strong>按连接部件分类（三大类）</strong>：<strong>片内总线</strong>（CPU 芯片内部寄存器与 ALU 之间）、<strong>系统总线</strong>（CPU、主存、I/O 各大部件之间）、<strong>通信总线</strong>（计算机系统之间或与外部远程设备）。',
          '<strong>系统总线按传输信息分类（简答第 4 题）</strong>：<br>• <strong>数据总线（DB）</strong>：双向传输数据/指令；其位数称为<strong>总线宽度</strong>。<br>• <strong>地址总线（AB）</strong>：单向（CPU → 主存/I/O）指明源/目的地址；位数决定寻址空间（$k$ 根地址线寻址 $2^k$ 单元）。<br>• <strong>控制总线（CB）</strong>：发出控制信号（读/写/时钟/复位）和接收反馈信号（中断请求/总线请求/传输响应）。',
          '<strong>总线四大特性</strong>：<strong>机械特性</strong>（尺寸、形状、引脚排列）、<strong>电气特性</strong>（电平有效范围、传输方向）、<strong>功能特性</strong>（数据/地址/控制各自功能）、<strong>时间特性</strong>（各信号之间的时序关系）。',
          '<strong>多总线结构 & 总线复用</strong>：多总线（单总线 → 双总线 → 三总线：主存总线 + I/O 总线 + DMA 总线）目的在于<strong>缓解 CPU、主存与低速 I/O 之间的速度差异</strong>（靠近 CPU 的总线更快，不同总线由<strong>桥接器</strong>缓冲/转换连接）。<strong>总线复用</strong>是指不同功能信号（如地址与数据）在同一组物理线上<strong>分时</strong>传输，用于减少引脚/信号线数。',
        ],
        trap: '判断题经典坑：“总线复用是指不同功能的信号在同一条线上<strong>同时</strong>传输” → <strong>错！</strong>是<strong>分时</strong>传输！',
      },
      {
        id: 'ch3-2',
        title: '3.2 集中式总线判优控制（三种方式深度对比）',
        badge: '必考对比',
        why: '既然总线同一时刻只允许一个主设备发言，当 DMA、网卡、CPU 同时申请总线，就需要一个“交通警察”（总线控制器）仲裁谁先上路。三种方案本质是在<strong>控制线成本 vs 响应速度 vs 优先级灵活性</strong>之间做工程权衡。',
        points: [
          '<strong>1. 链式查询（3 根线：BR + BG + BS）</strong>：总线同意信号 BG 像接力棒一样从控制器串行经过每个设备，谁发了 BR 谁就截胡 BG 并拉高 BS。<strong>优点</strong>：线最少（恒为 3）、易扩充；<strong>缺点</strong>：离控制器越近优先级越高（不灵活、低优设备可能饥饿），且<strong>对电路故障最敏感</strong>（前面断一根后面全瘫）。',
          '<strong>2. 计数器定时查询（$\\lceil\\log_2 n\\rceil + 2$ 根线）</strong>：去掉 BG，改为 $\\lceil\\log_2 n\\rceil$ 根设备地址线，控制器用计数器轮流喊编号。从 0 开始喊则小号优先，从上次结束号继续喊则各设备轮流公平！',
          '<strong>3. 独立请求（$2n + 1$ 根线）</strong>：每个设备独享一对 `BR_i` 和 `BG_i` 直通控制器内排队器。<strong>响应最快</strong>、优先级可编程，但控制线最多、硬件最复杂。',
          '<strong>高频必考一句话</strong>（复习 PPT p.26 红字）：<strong>“总线忙（BS）”信号的建立者是「获得总线控制权的设备」</strong>（不是总线控制器，也不是发起请求的设备！）。',
        ],
        trap: '若题干问“有 $N$ 个设备的独立请求方式需要多少请求线和授权线？”答：<strong>$N$ 条请求线 + $N$ 条授权线</strong>（总控制线再加 1 条公共 BS = $2N+1$）。',
      },
      {
        id: 'ch3-3',
        title: '3.3 总线周期、四种通信方式 & 异步三互锁波形',
        badge: '高频简答',
        why: '主设备和从设备速度不同步怎么办？要么大家全盯同一块挂钟走拍子（同步），要么靠“你敲门我答应”握手（异步），或者折中一下：盯挂钟，慢设备喊一声 <code>WAIT</code> 拖几拍（半同步）。',
        points: [
          '<strong>一个总线周期 4 阶段（顺序必背）</strong>：① <strong>申请分配阶段</strong>（仲裁）→ ② <strong>寻址阶段</strong>（主模块发出地址和命令）→ ③ <strong>传数阶段</strong>（数据交换）→ ④ <strong>结束阶段</strong>（主模块撤销信息、释放总线）。',
          '<strong>四种总线通信方式（简答第 7 题）</strong>：<br>• <strong>同步通信</strong>：由<strong>统一时钟（时标）</strong>控制，所有操作在固定时钟周期（如写命令 `T1` 发地址、`T1.5` 供数据、`T2` 发写命令、`T4` 撤销）完成；控制简单、速度快，但必须按<strong>最慢设备</strong>定周期。<br>• <strong>异步通信</strong>：无公共时钟，采用<strong>请求/回答（握手应答）</strong>信号协调，允许不同速度设备混接。<br>• <strong>半同步通信</strong>：同步 + 异步结合，保留统一时钟，但增设 <strong>WAIT（等待）</strong> 信号，慢速从设备通过<strong>插入等待状态</strong>延长周期。<br>• <strong>分离式通信</strong>：把申请总线与等待从设备准备拆成两个子周期，准备期间释放总线，充分挖掘总线每个瞬间的潜力。',
          '<strong>异步定时 3 种互锁方式</strong>（复习 PPT p.29）：<br>• <strong>不互锁</strong>：主发请求过会儿自撤，从发回答过会儿自撤 → <strong>速度最快、可靠性最差</strong>。<br>• <strong>半互锁</strong>：主必须等从回答才撤请求；从不必等主撤请求，过会儿自撤回答 → 可靠性居中。<br>• <strong>全互锁</strong>：主等从回答才撤请求，<strong>从等主撤销请求才撤回答</strong> → <strong>最可靠、速度最慢</strong>。',
        ],
        svg: `<svg viewBox="0 0 680 230" class="diagram-svg" role="img" aria-label="异步通信不互锁半互锁全互锁波形图">
          <defs><marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
          <!-- Row 1: 不互锁 -->
          <rect x="8" y="8" width="212" height="214" rx="10" class="svg-frame"/>
          <text x="114" y="30" text-anchor="middle" class="svg-title">1. 不互锁（最快/最差）</text>
          <text x="20" y="75" class="svg-txt-hot">请求</text>
          <polyline points="55,75 80,75 80,50 140,50 140,75 205,75" class="svg-wave-hot"/>
          <text x="20" y="145" class="svg-txt-blue">回答</text>
          <polyline points="55,145 110,145 110,120 175,120 175,145 205,145" class="svg-wave-blue"/>
          <path d="M 80,62 Q 95,95 109,124" class="svg-arrow" marker-end="url(#arr2)"/>
          <text x="114" y="178" text-anchor="middle" class="svg-note">主自撤、从自撤</text>
          <text x="114" y="198" text-anchor="middle" class="svg-note">双方无互锁箭头</text>

          <!-- Row 2: 半互锁 -->
          <rect x="234" y="8" width="212" height="214" rx="10" class="svg-frame"/>
          <text x="340" y="30" text-anchor="middle" class="svg-title">2. 半互锁（单向等）</text>
          <text x="246" y="75" class="svg-txt-hot">请求</text>
          <polyline points="281,75 302,75 302,50 368,50 368,75 432,75" class="svg-wave-hot"/>
          <text x="246" y="145" class="svg-txt-blue">回答</text>
          <polyline points="281,145 330,145 330,120 402,120 402,145 432,145" class="svg-wave-blue"/>
          <path d="M 302,62 Q 315,95 329,124" class="svg-arrow" marker-end="url(#arr2)"/>
          <path d="M 334,120 Q 350,90 366,65" class="svg-arrow-blue" marker-end="url(#arr2)"/>
          <text x="340" y="178" text-anchor="middle" class="svg-note">主等从回答才撤请求</text>
          <text x="340" y="198" text-anchor="middle" class="svg-note">从不等主，定时自撤</text>

          <!-- Row 3: 全互锁 -->
          <rect x="460" y="8" width="212" height="214" rx="10" class="svg-frame"/>
          <text x="566" y="30" text-anchor="middle" class="svg-title">3. 全互锁（最稳/最慢）</text>
          <text x="472" y="75" class="svg-txt-hot">请求</text>
          <polyline points="507,75 524,75 524,50 584,50 584,75 658,75" class="svg-wave-hot"/>
          <text x="472" y="145" class="svg-txt-blue">回答</text>
          <polyline points="507,145 550,145 550,120 618,120 618,145 658,145" class="svg-wave-blue"/>
          <path d="M 524,62 Q 537,95 549,124" class="svg-arrow" marker-end="url(#arr2)"/>
          <path d="M 554,120 Q 570,90 582,65" class="svg-arrow-blue" marker-end="url(#arr2)"/>
          <path d="M 587,68 Q 604,95 616,125" class="svg-arrow" marker-end="url(#arr2)"/>
          <text x="566" y="178" text-anchor="middle" class="svg-note">主等从回答撤请求</text>
          <text x="566" y="198" text-anchor="middle" class="svg-note">从等主撤请求再撤回答</text>
        </svg>`,
        trap: '记忆诀窍：数箭头！不互锁 1 根因果箭头，半互锁 2 根，全互锁 3 根（第 3 根是“请求下降沿 → 回答下降沿”）。',
      },
      {
        id: 'ch3-4',
        title: '3.4 总线带宽 & 异步串行波特率/比特率计算',
        badge: '必会计算',
        why: '总线带宽其实就是「每次传几字节 ÷ 传一次花几秒」。只要单位换算（bit → Byte 除以 8，MHz → 周期 $10^{-6}$ s）不出错，送分题。',
        points: [
          '<strong>总线带宽（最大数据传输率）</strong>：$$\\text{带宽} = \\frac{\\text{每次传送字节数}}{\\text{总线传输周期}} = \\frac{\\text{总线宽度(bit)} / 8}{k \\cdot T_{\\text{clk}}} = \\frac{\\text{总线宽度} / 8}{k} \\times f$$ 例：32 位宽度（4B），50 MHz，每周期 1 时钟 → $4\\text{B} \\times 50\\text{MHz} = 200\\text{ MB/s}$；若 66 MHz 且每周期 4 时钟 → $4 \\times 66 / 4 = 66\\text{ MB/s}$。',
          '<strong>提高带宽的 3 大措施</strong>（第 3 章作业）：① 提高总线工作频率 ② 增加总线数据宽度 ③ 减少每总线周期的时钟数（或采用突发/猝发传送）。',
          '<strong>异步串行：波特率 vs 比特率</strong>：<br>• <strong>波特率</strong>（总码元速率，含起始/校验/停止位）$= \\text{每秒字符数} \\times \\text{每字符总位数}$。<br>• <strong>比特率</strong>（有效数据速率）$= \\text{波特率} \\times \\frac{\\text{数据位}}{\\text{总位数}}$。<br>例：1 起始 + 8 数据 + 1 校验 + 2 终止 = 12 位，每秒 120 字符 → 波特率 $= 120 \\times 12 = 1440\\text{ bps}$，比特率 $= 120 \\times 8 = 960\\text{ bps}$。',
        ],
        trap: '注意审题单位：带宽题目若说“按十进制单位计算”，$1\\text{ M} = 10^6$，直接用 $\\text{字节数} \\times \\text{MHz}$ 就得到 $\\text{MB/s}$！',
      },
    ],
  },

  ch4: {
    id: 'ch4',
    num: '第四章',
    title: '存储系统（主存 · 74LS138 连接 · 多体 · Cache）',
    pptRef: '复习 PPT p.30–44（15 页）+ 第 4 章作业 1/2 + 18 页答案解析 PPT',
    weight: '第一大压轴章（约 25–30 分，必考大题 + 高频客观题）',
    summary: '掌握存储体系与局部性、SRAM/DRAM、老师重点点名的「CPU-主存 74LS138 连接设计」、低位交叉多体耗时，以及 Cache 三种地址映射拆分。',
    sections: [
      {
        id: 'ch4-1',
        title: '4.1 存储层次、局部性原理 & SRAM vs DRAM',
        badge: '必考简答',
        why: '硬件面临“快、大、便宜”的不可能三角。因为程序执行存在<strong>局部性原理</strong>（刚用过的数据马上还会用 = 时间局部性；用过的相邻数组元素马上会用 = 空间局部性），所以我们把极小极快的 SRAM 做 Cache、中等的 DRAM 做主存、巨大的磁盘做辅存，用廉价成本伪装出“又快又大”的假象。',
        points: [
          '<strong>两大层次分工（复习 PPT p.31 红字 + 简答第 3 题）</strong>：<br>• <strong>Cache—主存层次</strong>：解决 <strong>CPU 与主存速度不匹配</strong>，数据调动由<strong>硬件自动完成</strong>，对程序员透明。<br>• <strong>主存—辅存层次</strong>：实现虚拟存储，解决<strong>主存容量不够</strong>，数据调动由<strong>硬件和操作系统共同完成</strong>。',
          '<strong>性能指标</strong>：存储容量 = 存储字数 × 字长；<strong>存储周期 = 存取时间 + 恢复时间</strong>（故存储周期 > 存取时间）；带宽 = 数据宽度 / 存储周期。',
          '<strong>SRAM vs DRAM 必背差异</strong>：<br>• <strong>SRAM</strong>：靠<strong>双稳态触发器</strong>存 0/1，非破坏性读，正常供电<strong>无需刷新</strong>，速度更快集成度较低，用于 Cache。<br>• <strong>DRAM</strong>：靠<strong>电容电荷</strong>存 0/1，破坏性读出，<strong>必须定期刷新</strong>；采用<strong>行/列地址线复用技术</strong>，使地址引脚数减半！例：$1024 \\times 1024$ 矩阵共 $1\\text{M}$ 单元，复用后只需 $\\log_2 1024 = \\mathbf{10}$ 根地址引脚！',
          '<strong>包含性原理</strong>：Cache 存的是主存副本，所以“主存 12MB + Cache 400KB”的存储系统有效容量仍是 <strong>12MB</strong>（不相加！）。',
        ],
        trap: '注意区分：<strong>SAM（磁带）和 DAM（磁盘）都属于串行访问存储器</strong>（复习 PPT p.31 专门气泡标出！）；ROM 断电不丢信息，RAM/Cache 断电丢失。',
      },
      {
        id: 'ch4-2',
        title: '4.2 【老师点名大题③】CPU 与主存连接 + 74LS138 片选设计',
        badge: '必考压轴',
        why: '单片内存芯片容量有限（如 4K×4 位），怎么拼出 CPU 要的 64K×8 位？<strong>位扩展</strong>（并联凑数据宽度：4 位变 8 位，片选、地址线公用，数据线分开接 `D7~D4` 与 `D3~D0`）；<strong>字扩展</strong>（增加存储单元数：高位地址经 74LS138 译码器产生互斥的片选信号，保证同一时刻只唤醒对应地址段的那一组芯片）。',
        points: [
          '<strong>74LS138 译码器硬核规则（必考小题 + 大题核心）</strong>：<br>• 3 个控制使能端：<strong>$G_1 = 1$（高有效）且 $\\overline{G_{2A}} = 0$ 且 $\\overline{G_{2B}} = 0$（低有效）</strong> 时才工作。<br>• 不使能时，8 个低有效输出 $\\overline{Y_0} \\sim \\overline{Y_7}$ <strong>全为高电平 (1)</strong>。<br>• 使能时，输入 $C, B, A$ 构成 3 位二进制数 $k$（$C$ 为高位，$A$ 为低位），则仅 $\\overline{Y_k} = 0$（选中对应芯片），其余全为 1！例：<code>CBA = 101</code>（十进制 5）→ $\\overline{Y_5} = 0$。',
          '<strong>CPU-主存连接 5 步标准 SOP（例 4.1 & 作业 1 通杀）</strong>：<br><strong>① 写二进制地址码</strong>：把十六进制起止地址展开为 16 位二进制（如 `6000H~67FFH` = `0110 0000 0000 0000` ~ `0110 0111 1111 1111`），立刻看出容量（$2^{11} = 2\\text{K}$）。<br><strong>② 选芯片与数量</strong>：系统程序区用 <strong>ROM</strong>，用户程序区用 <strong>RAM</strong>；总片数 $= \\frac{\\text{区域单元数}}{\\text{芯片单元数}} \\times \\frac{\\text{CPU数据位数}}{\\text{芯片数据位数}}$。<br><strong>③ 分配片内地址线</strong>：某芯片有 $2^k$ 单元，则把低位 $A_{k-1} \\sim A_0$ 连到该芯片地址端（不同容量芯片接的位数可以不同，如 2K 接 `A10~A0`，1K 接 `A9~A0`）。<br><strong>④ 确定片选逻辑（最关键！）</strong>：高位数中<strong>在各芯片间变化的那几位</strong>接 74LS138 的 `C,B,A`；<strong>始终固定不变的高位</strong>（结合 $\\overline{\\text{MREQ}}$）接 `G1 / G2A# / G2B#`（若遇次高位细分，加一个或门/与非门二级片选，见例 4.1 用 $\\overline{Y_5}$ 与 $A_{10}$ 选 1K RAM）。<br><strong>⑤ 连数据线与控制线</strong>：位扩展时数据线分组接（如 `D7~D4` 与 `D3~D0`）；<strong>$\\overline{WR}$ 只接 RAM，绝不接 ROM</strong>（ROM 的 $\\overline{\\text{PD/Progr}}$ 接地或只接读信号）！',
        ],
        trap: '画图 3 大扣分点：① 把 $\\overline{WR}$ 错连到了 ROM 上；② 忘记把 $\\overline{\\text{MREQ}}$（或 $M/\\overline{IO}$）接入 74LS138 的使能端，导致不访存时芯片仍被误选中；③ 遇到逆序编号题（如 <code>A0(高位)~A15(低位)</code>），片内地址是低位 <code>A4~A15</code>，片选译码是 <code>A2A3</code>！',
      },
      {
        id: 'ch4-3',
        title: '4.3 多体并行存储器（高位交叉 vs 低位交叉）',
        badge: '高频计算',
        why: '主存一个存储周期 $T$ 太慢，但真正从阵列读数据到总线的传输时间 $r$ 很短（比如 $T=4r$）。把内存做成 4 根独立的“体”（$M_0 \\sim M_3$）：如果按<strong>低位交叉</strong>把连续地址 `0,1,2,3` 分散到 4 个体，CPU 每隔 $r$ 就能轮流启动下一个体，像四条流水线接力，宏观上每 $r$ 秒就吐出一个字，带宽翻 4 倍！',
        points: [
          '<strong>高位交叉（顺序编址）</strong>：地址结构 <code>[体号 | 体内地址]</code>。每个体存一整段连续地址，主要起<strong>扩容</strong>作用。连续访问 $n$ 个字会全砸在同一个体上，耗时 $= \\mathbf{nT}$。',
          '<strong>低位交叉（轮流编址）</strong>：地址结构 <code>[体内地址 | 体号]</code>（低 $\\log_2 m$ 位为体号，即<strong>地址 mod $m$ 相同属于同一存储体</strong>，例：4 体中 103 和 111 模 4 都余 3，属同一体！）。',
          '<strong>低位交叉连续读取 $n$ 个字耗时</strong>（复习 PPT p.39）：在满足体数 $m \\ge T / r$（不发生体冲突）时，第一个字花 $T$，后面 $n-1$ 个字各多花 $r$：$$t = T + (n - 1)r$$ 宏观上每读 1 字时间趋近于 $r$！',
          '<strong>低位交叉 + 74LS138 连接设计（第 4 章测试主观题 1）</strong>：8 体 64KB → 每体 `8K×8位` RAM；<strong>低 3 位 $A_2A_1A_0$ 接 74LS138 的 $C,B,A$（选体号）</strong>，<strong>高 13 位 $A_{15} \\sim A_3$ 接每片 RAM 的体内地址线</strong>！每片地址范围步长为 8（如 RAM0：`0000H, 0008H, ..., FFF8H`）。',
        ],
        trap: '注意别搞反！常规字扩展把<strong>高位</strong>送 74LS138，而<strong>低位交叉编址</strong>是把<strong>低位 ($A_2A_1A_0$)</strong> 送 74LS138，高 13 位进芯片！',
      },
      {
        id: 'ch4-4',
        title: '4.4 Cache 写策略 & 三种地址映射（例 4.11 必会）',
        badge: '必考大题',
        why: 'Cache 和主存之间以<strong>块（Block）</strong>为交换单位。怎么快速查某个主存块在不在 Cache 里？这就引出 3 种折中：<strong>直接映射</strong>（每个主存块只有 1 个固定坑位，查得极快但容易冲突抖动）、<strong>全相联</strong>（哪里空放哪里，命中率最高但要同时对比所有标记，比较器太贵）、<strong>组相联</strong>（折中王者：先按组号直接定位到唯一一组，组内再全相联随便放）。',
        points: [
          '<strong>写命中一致性 2 策略</strong>（复习 PPT p.40）：<br>• <strong>写直达法（Write-through）</strong>：既写 Cache 又写主存；写耗时 = 访主存时间，替换时无需写回。<br>• <strong>写回法（Write-back）</strong>：只写 Cache 并标记<strong>脏位（修改位）</strong>；写耗时 = 访 Cache 时间，只有该块被替换出去时才写回主存。',
          '<strong>地址拆解万能推导（设主存 $2^M$ B、Cache $2^C$ B、块大小 $2^b$ B）</strong>：<br>① <strong>字块内地址 $b$ 位</strong> $= \\log_2(\\text{块大小字节数})$（若按字给：如每块 8 字×每字 32 位 = $8 \\times 4\\text{B} = 32\\text{B} = 2^5\\text{B} \\Rightarrow b=5$，其中 3 位字地址 + 2 位字节地址）。<br>② <strong>Cache 总块数 $2^c$</strong> $= \\frac{\\text{Cache 容量}}{\\text{块大小}}$（如 $8\\text{KB}/32\\text{B} = 256 = 2^8 \\Rightarrow c = 8$）。<br>③ <strong>按映射方式分三段（总长 = 主存地址位数 $M$）</strong>：<br>• <strong>直接映射</strong>：$[\\text{主存字块标记 } t=M-c-b \\mid \\text{Cache 块号 } c \\mid \\text{块内 } b]$，映射公式 $i = j \\bmod 2^c$。<br>• <strong>全相联映射</strong>：$[\\text{主存字块标记 } M-b \\mid \\text{块内 } b]$。<br>• <strong>$2^r$ 路组相联</strong>：组数 $Q = 2^c / 2^r = 2^{c-r}$，故组号位数 $q = c - r$，标记位数 $s = M - q - b = t + r$，地址结构 $[\\text{标记 } s \\mid \\text{组地址 } q \\mid \\text{块内 } b]$！',
          '<strong>多级 Cache 总命中率</strong>：若访存 1000 次，L1 缺失 40 次，转查 L2 仍有 10 次缺失，则总缺失仅 10 次，总命中率 $= (1000-10)/1000 = \\mathbf{99\\%}$！',
        ],
        trap: '例 4.11（复习 PPT p.44）关键易错：题目说“每字块 8 个字，每字 32 位”，如果主存容量给的是 <strong>16MB（按字节编址）</strong>，那块大小必须折算成 <strong>32 字节（$b=5$ 位）</strong>，千万不能直接用 $\\log_2 8 = 3$ 当块内地址！',
      },
    ],
  },

  ch5: {
    id: 'ch5',
    num: '第五章',
    title: '指令系统（扩展操作码 · 10 种寻址方式）',
    pptRef: '复习 PPT p.45–69（25 页，全篇占比最高！）+ 第 6 章习题',
    weight: '第一高占比章（约 20–25 分，必考大题/填空/选择/简答）',
    summary: '吃透指令格式、扩展操作码编码守恒计算、不同地址码访存次数，以及全部 10 种数据寻址方式（尤其基址 vs 变址、相对寻址按字节算偏移、堆栈 SP 增减）。',
    sections: [
      {
        id: 'ch5-1',
        title: '5.1 机器指令格式 & 扩展操作码技术',
        badge: '必考计算',
        why: '指令字长固定为 16 位时，三地址指令要塞 3 个 4 位地址，操作码只剩 4 位（最多 16 种）。那二地址、一地址指令空出来的地址位怎么办？<strong>扩展操作码</strong>就像电话区号：把前 4 位的 <code>1111</code> 留作“逃逸前缀”，一旦 CPU 看到前 4 位是 <code>1111</code>，就继续往后多看 4 位当操作码——地址数越少，操作码越长！',
        points: [
          '<strong>指令一般格式</strong>：<code>[操作码字段 OP | 地址码字段]</code>。操作码指明“做什么操作”，地址码指明操作数位置。定长操作码简单易译码（如 RISC），$k$ 位最多区分 $2^k$ 种操作。',
          '<strong>扩展操作码编码空间守恒公式（计算通杀！）</strong>：<br>以 16 位指令、每个地址 4 位为例（复习 PPT p.47–48）：<br>• 4 位 OP（三地址）：`0000 ~ 1110` → 最多 <strong>15 条</strong>（留 1 个 `1111` 扩展）。<br>• 8 位 OP（二地址）：`1111 0000 ~ 1111 1110` → 最多 <strong>15 条</strong>（若三地址少用 $x$ 条，每少 1 条可多出 $2^4 = 16$ 条二地址！）。<br>• 12 位 OP（一地址）：`1111 1111 0000 ~ 1111 1111 1110` → 最多 <strong>15 条</strong>。<br>• 16 位 OP（零地址）：`1111 1111 1111 0000 ~ 1111 1111 1111 1111` → <strong>16 条</strong>（最后一级无需再留前缀！）。',
          '<strong>万能验算不等式</strong>：设指令长 $L$，总编码空间 $2^L$。若某格式指令有 $N_i$ 条、地址总占 $a_i$ 位，则每条该指令消耗 $2^{a_i}$ 个底层编码点，只要满足：$$\\sum N_i \\cdot 2^{a_i} \\le 2^L$$ 就能设计出无歧义的扩展操作码！<br><em>验证第 6 章习题 17</em>：16 位指令，6 位地址，12 条二地址 + 254 条一地址 → 剩余零地址上限 $= 2^{16} - 12 \\times 2^{12} - 254 \\times 2^6 = 65536 - 49152 - 16256 = \\mathbf{128}$ 条！一秒出答案！',
          '<strong>四/三/二/一/零地址指令对比（32 位字长、8 位 OP，p.49–50）</strong>：<br>• 四地址（6×4）：4 次访存（取指+取2操作数+存结果），寻址 $2^6=64$（用 PC 代替 $A_4$ 变三地址）。<br>• 三地址（8×3）：4 次访存，寻址 $2^8=256$。<br>• 二地址（12×2）：4 次访存（若结果存 ACC 则 3 次），寻址 $2^{12}=4\\text{K}$。<br>• 一地址（24×1）：2 次访存（隐含 ACC），寻址 $2^{24}=16\\text{M}$。<br>• 零地址：无地址码（停机/空操作，或堆栈机隐含栈顶与次栈顶）。',
        ],
        trap: '注意访存次数是否包含“取指令”：复习 PPT p.49–50 标出的 <strong>4 次 / 4 次 / 4 次 / 2 次都是包含取指那 1 次</strong>；而在后面讲“执行阶段访存次数”时（p.53–59）不含取指！审题看清“整条指令”还是“执行阶段”。',
      },
      {
        id: 'ch5-2',
        title: '5.2 指令寻址 & 10 种数据寻址方式（核心精讲）',
        badge: '重中之重',
        why: '为什么指令系统要折腾出 10 种寻址方式？因为指令字长很宝贵，既想<strong>缩短指令字长</strong>、又要<strong>扩大寻址范围</strong>、还要支持<strong>循环数组、多道程序搬家（重定位）和函数调用栈</strong>。每种寻址都是为了解决其中一种真实编程痛点。',
        points: [
          '<strong>指令寻址（找下一条指令）</strong>：<strong>顺序寻址</strong> $(PC)+1 \\to PC$；<strong>跳跃寻址</strong>（由转移指令给出目标地址，写入 PC）。',
          '<strong>① 立即寻址</strong>：形式地址 $A$ 本身就是操作数（补码）；执行阶段 <strong>0 次访存</strong>，取数最快，但位数限制数值范围。',
          '<strong>② 直接寻址</strong>：$EA = A$；执行访存 1 次；地址不易修改。',
          '<strong>③ 隐含寻址</strong>：操作数地址隐含在操作码中（如 ACC、8086 的 AX/SI/DI）；可缩短指令字长。',
          '<strong>④ 间接寻址</strong>：一次间址 $EA = (A)$（即 `M[A]`），执行阶段访存 <strong>2 次</strong>（比直接寻址多 1 次）；扩大寻址范围、便于子程序返回（复习 PPT p.57 `JMP @A`）。',
          '<strong>⑤ 寄存器寻址 & ⑥ 寄存器间接寻址</strong>：前者 $EA = R_i$（操作数在寄存器，<strong>0 次访存</strong>，最快）；后者 $EA = (R_i)$（<strong>地址</strong>在寄存器中，操作数在主存，访存 1 次，便于循环）。',
          '<strong>⑦ 基址寻址 vs ⑧ 变址寻址（高频对比 & 简答第 5 题！）</strong>：<br>• <strong>基址寻址</strong>：$EA = (BR) + A$。<strong>$BR$ 由操作系统确定且程序执行中不变，形式地址 $A$ 可变</strong> → 面向系统，利于<strong>多道程序 & 程序重定位</strong>。<br>• <strong>变址寻址</strong>：$EA = (IX) + A$。<strong>$IX$ 由用户给定且执行中可变，形式地址 $A$（数组首地址）不变</strong> → 面向用户，便于<strong>数组遍历与循环</strong>（复习 PPT p.63：直接寻址求 $N$ 数均值需 $N+2$ 条指令，变址寻址只需 <strong>8 条</strong>！）。',
        ],
        trap: '记忆口诀：<strong>基（Base）是 OS 定的地基——不动；变（Index）是用户循环的下标 `i++`——总在变！</strong>',
      },
      {
        id: 'ch5-3',
        title: '5.3 【高频计算坑】相对寻址偏移量 & 堆栈寻址 SP 增减',
        badge: '必考计算',
        why: '如果转移指令直接写死绝对地址 `JMP 2008H`，一旦操作系统把这段程序搬到内存 `5000H`，跳过去就炸了。改成<strong>相对寻址</strong> `JMP *+8`（跳到“当前 PC 往后数几字节”），整段程序挪到内存任何位置都能照常运行（<strong>程序浮动</strong>）！',
        points: [
          '<strong>相对寻址黄金公式</strong>：$$EA = (PC)_{\\text{取指后}} + A$$ 其中 $A$ 是以<strong>补码</strong>表示的相对位移量（可正可负）。',
          '<strong>⚠️ 考场第一大坑：先加指令长度，再加位移量 $A$！</strong><br>• <strong>复习 PPT p.66 原例</strong>：按字节编址，二字节转移指令 `JMP *+8` 位于 `2000H`，目标地址 `2008H`。取出这条 2 字节指令后，<strong>PC 自动变成 `2000H + 2 = 2002H`</strong>！所以指令第二字节存的位移量 $A = 2008\\text{H} - 2002\\text{H} = \\mathbf{06\\text{H}}$（不是 08H！）。<br>• <strong>复习题库填空 17 原题</strong>：取指结束后 `PC = 2004H`（已加完指令长！），8 位补码位移量 `FCH`（$-4$），则目标地址 $= 2004\\text{H} - 4 = \\mathbf{2000\\text{H}}$！',
          '<strong>堆栈寻址（LIFO 后进先出，由 SP 指示栈顶）</strong>：<br>• <strong>硬堆栈</strong>（多个寄存器实现，不访存）vs <strong>软堆栈</strong>（主存划出区域，访存）。<br>• <strong>典型向低地址生长栈（复习 PPT p.67–69）</strong>：<code>PUSH</code> 进栈先减 SP 再存数，<code>POP</code> 出栈先取数再加 SP。<br>• <strong>SP 步长由主存编址方式决定（p.69 必考！）</strong>：<br>&nbsp;&nbsp;– 按<strong>字</strong>编址：进栈 $(SP)-1 \\to SP$，出栈 $(SP)+1 \\to SP$；<br>&nbsp;&nbsp;– 按<strong>字节</strong>编址且存储字长 16 位（2B）：进栈 $-2$，出栈 $+2$；<br>&nbsp;&nbsp;– 按<strong>字节</strong>编址且存储字长 32 位（4B）：进栈 $-4$，出栈 $+4$。',
          '<strong>RISC vs CISC 简明区分</strong>（第 6 章习题）：RISC 指令定长、种类少、寻址少、<strong>通用寄存器多</strong>、硬布线控制为主、大多单周期适合流水线；CISC 指令变长功能复杂、微程序控制为主。',
        ],
        trap: '做相对寻址题先圈出两句话：① 题目给的 PC 是<strong>“当前指令地址”</strong>（要自己先加指令长度！）还是<strong>“取指结束后 PC”</strong>（已经加过了，直接加 $A$！）；② 编址单位是<strong>按字节</strong>还是<strong>按字</strong>（按字编址 1 条单字指令 PC 只 `+1`）！',
      },
    ],
  },

  ch6: {
    id: 'ch6',
    num: '第六章',
    title: '输入输出系统（I/O 接口 · 中断 · DMA 周期窃取）',
    pptRef: '复习 PPT p.70–71（DMA 压轴页）+ 雨课堂第五章单元测试（9 题）+ 复习题库',
    weight: '精简高回报（约 10–15 分，选择/判断/填空/简答第 1 题）',
    summary: '掌握 I/O 接口功能与编址、程序查询/程序中断/DMA 三种控制方式本质对比，重点吃透复习 PPT 唯一保留页「DMA 方式与周期窃取」。',
    sections: [
      {
        id: 'ch6-1',
        title: '6.1 I/O 接口功能、分类与编址方式',
        badge: '必考小题',
        why: '外设和 CPU 之间速度差上万倍、电平格式也不同（机械键盘 vs 3GHz CPU），不能直接硬连，必须在中间放一个“翻译兼缓冲器”——这就是 <strong>I/O 接口</strong>。',
        points: [
          '<strong>接口按数据传送方式分类</strong>：<strong>并行接口</strong> & <strong>串行接口</strong>（雨课堂第 5 章测试第 1 题）。',
          '<strong>I/O 接口 4 大核心功能</strong>：① <strong>选址</strong>（通过设备选择线上的设备码识别 CPU 选了哪台设备）；② <strong>传送命令</strong>（含命令寄存器与译码器）；③ <strong>传送数据</strong>（具数据缓冲能力）；④ <strong>反映 I/O 设备状态</strong>（设状态寄存器让 CPU 获知就绪/忙）。',
          '<strong>I/O 端口两种编址方式（易混必考！）</strong>：<br>• <strong>统一编址（存储器映射 I/O）</strong>：把 I/O 端口地址看作<strong>主存地址空间的一部分</strong>，无需专门 I/O 指令，直接用<strong>访存指令（取数/存数）</strong>访问外设。<br>• <strong>不统一编址（独立编址）</strong>：I/O 地址与主存地址<strong>完全分开</strong>，必须使用<strong>专门的 I/O 指令</strong>访问外设。',
        ],
        trap: '雨课堂第 5 章测试 Q4 把两个编址的“地址是否分开”和“用访存指令还是专门 I/O 指令”故意交叉张冠李戴！记住配对：<strong>统一 = 合一起 = 用访存指令</strong>；<strong>独立 = 分开 = 用专门 I/O 指令</strong>。',
      },
      {
        id: 'ch6-2',
        title: '6.2 程序查询 vs 程序中断 vs DMA（核心对比）',
        badge: '必考简答',
        why: '把 CPU 想象成大厨，外设是烧水壶：<strong>程序查询</strong>是大厨啥也不干死盯水壶（原地踏步）；<strong>程序中断</strong>是水壶装了哨子，大厨先切菜，水开了响哨再去倒水（但倒每一杯水还得大厨亲自动手）；<strong>DMA</strong> 是雇了个帮厨，大厨只说一声“把这桶水灌进水箱，灌完喊我”，帮厨直接走专用管道灌完再喊大厨验收！',
        points: [
          '<strong>1. 程序查询方式</strong>：CPU 不断循环读取接口<strong>状态寄存器</strong>检测是否就绪，CPU 与 I/O <strong>完全串行</strong>（“原地踏步”），就绪后由 CPU 逐字搬运，效率最低。',
          '<strong>2. 程序中断方式</strong>：外设准备数据时 CPU 照常执行其他程序（准备并行）；就绪后发中断请求（接口条件：完成触发器 <code>D=1</code>、工作触发器 <code>B=0</code>、中断请求 <code>INTR=1</code>、屏蔽位 <code>MASK=0</code>）。CPU 在<strong>当前指令执行结束</strong>后响应中断，执行中断服务程序：<strong>保护现场 → 中断服务 → 恢复现场 → 中断返回</strong>（逐字传送仍需 CPU 参与）。',
          '<strong>3. DMA 方式（Direct Memory Access，复习 PPT p.71 唯一保留页 + 简答第 1 题！）</strong>：<br>• <strong>核心思想</strong>：在<strong>主存与 I/O 设备之间建立一条直接数据通道</strong>，由专门的 DMA 控制器硬件接管总线成批传数，<strong>不需要 CPU 逐字参与</strong>，且<strong>不中断现行程序</strong>。<br>• <strong>三阶段流程</strong>：① <strong>预处理</strong>（CPU 初始化 DMA 控制器：内存起始地址、传送方向、传送字数/长度，启动外设）；② <strong>数据传送</strong>（DMA 控制器通过<strong>周期挪用/周期窃取</strong>，在 CPU 一个<strong>存取周期结束</strong>后借用总线直接读写主存，CPU 与 I/O 并行工作）；③ <strong>后处理</strong>（整批传完后，DMA 向 CPU 发出<strong>中断请求</strong>做校验和善后）。<br>• <strong>四大必背特征</strong>：数据传送纯硬件控制；响应时机为<strong>存取周期结束后</strong>（比程序中断响应更快，<strong>优先级高于中断</strong>）；适合高速批量设备：<strong>磁盘、网卡、实时数据采集系统</strong>。',
        ],
        svg: `<svg viewBox="0 0 680 190" class="diagram-svg" role="img" aria-label="DMA周期挪用（窃取）CPU与I/O并行时序图">
          <defs><marker id="arr3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
          <rect x="8" y="8" width="664" height="174" rx="10" class="svg-frame"/>
          <text x="340" y="30" text-anchor="middle" class="svg-title">DMA 周期挪用（周期窃取）：CPU 与 I/O 并行工作，不中断现行程序</text>
          <!-- CPU timeline -->
          <text x="24" y="70" class="svg-txt-bold">CPU</text>
          <rect x="70" y="50" width="230" height="32" rx="6" class="svg-box-primary"/>
          <text x="185" y="71" text-anchor="middle" class="svg-txt-bold">执行现行程序（预处理后继续跑）</text>
          <rect x="304" y="50" width="76" height="32" rx="6" class="svg-box-hot"/>
          <text x="342" y="71" text-anchor="middle" class="svg-txt-bold">挪用 1 周期</text>
          <rect x="384" y="50" width="268" height="32" rx="6" class="svg-box-primary"/>
          <text x="518" y="71" text-anchor="middle" class="svg-txt-bold">继续执行现行程序（无现场切换）</text>

          <!-- I/O & DMA timeline -->
          <text x="20" y="136" class="svg-txt-bold">DMA</text>
          <rect x="135" y="116" width="165" height="32" rx="6" class="svg-box-soft"/>
          <text x="217" y="137" text-anchor="middle" class="svg-txt-sm">I/O 准备一个字</text>
          <rect x="304" y="116" width="76" height="32" rx="6" class="svg-box-hot"/>
          <text x="342" y="137" text-anchor="middle" class="svg-txt-bold">直传主存</text>
          <rect x="384" y="116" width="165" height="32" rx="6" class="svg-box-soft"/>
          <text x="466" y="137" text-anchor="middle" class="svg-txt-sm">准备下一个字…</text>
          <rect x="554" y="116" width="98" height="32" rx="6" class="svg-box"/>
          <text x="603" y="137" text-anchor="middle" class="svg-txt-sm">完结发中断</text>

          <!-- Vertical connectors -->
          <line x1="135" y1="82" x2="135" y2="114" class="svg-line" marker-end="url(#arr3)"/>
          <text x="102" y="102" class="svg-note">启动 I/O</text>
          <line x1="304" y1="116" x2="304" y2="84" class="svg-arrow" marker-end="url(#arr3)"/>
          <text x="260" y="102" class="svg-note">DMA 请求</text>
          <line x1="603" y1="116" x2="603" y2="84" class="svg-arrow-blue" marker-end="url(#arr3)"/>
          <text x="612" y="102" class="svg-note">后处理</text>
          <text x="340" y="170" text-anchor="middle" class="svg-note">响应点 = 当前存取周期结束（非指令周期结束）；仅挪用总线 1 个存取周期，不保护/恢复现场</text>
        </svg>`,
        trap: '终极辨析：<strong>程序中断</strong>是在「一条指令执行周期结束」时响应，必须保护/恢复现场；<strong>DMA</strong> 是在「一个存取周期结束」时响应，不中断现行程序，无需保护现场，仅在整批传完后才发一次中断请求做后处理！',
      },
    ],
  },
};
