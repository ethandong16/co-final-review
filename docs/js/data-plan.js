// 11-Day Fragmented Study Roadmap (Dec 28 -> Jan 8), Exam Blueprint & 15-Min Pre-Exam Cheat Sheet
window.CO_PLAN = {
  examDate: '2027-01-08T09:00:00+08:00',
  examLabel: '1 月 8 日期末笔试',
  courseTitle: '计算机组成原理 · 冲 90+ 作战站',
  courseSub: '王聪班 · 2026秋 · 71页复习PPT主线 + 原理精讲 + 5合1演算器',
  highlights: [
    {
      badge: 'T0 必考压轴（老师点名）',
      tone: 'hot',
      title: '三大王牌手算/画图大题',
      desc: '老师明确提示重点复习：① 定点数原码一位乘法（例 6.21 / 作业 2 Q3）② 补码浮点数加减全流程（对阶→求和→规格化特例）③ CPU 与主存连接 + 74LS138 片选逻辑与地址范围（例 4.1 / 作业 1 / 低位交叉 8 体）。',
      route: 'big',
    },
    {
      badge: 'T0.5 高权重计算',
      tone: 'amber',
      title: 'Cache 地址划分 & 指令系统',
      desc: '71 页复习 PPT 里指令系统占 25 页、存储系统占 15 页，合计超半壁江山！四路/二路组相联地址拆分（例 4.11）、扩展操作码换算、10 种寻址方式与相对寻址按字节偏移极易出大题或拉分计算题。',
      route: 'ch5',
    },
    {
      badge: 'T1 基础全拿满',
      tone: 'primary',
      title: '150 复习题库 + 10 道简答 + I/O 补齐',
      desc: '题库覆盖全部选择/判断/填空/简答高频点（含性能公式 CPI/主频、IEEE 754、总线判优与互锁、局部性原理、DMA 对比）。整学期在指令系统结课，第七章 CPU 流水线未讲授，无需分散精力。',
      route: 'bank',
    },
  ],
  days: [
    {
      day: 'Day 1',
      date: '12/28–29',
      focus: '第 1 章系统概述 & 性能公式',
      duration: '约 1.5h',
      tasks: [
        { id: 'd1_1', title: '精读第 1 章原理笔记：冯·诺依曼 6 特点、现代结构、MAR/MDR、取指 9 步', mins: 30, route: 'ch1' },
        { id: 'd1_2', title: '吃透 CPU 性能公式（时钟周期、机器周期、CPI、CPU 执行时间、吞吐量）', mins: 20, route: 'ch1' },
        { id: 'd1_3', title: '刷完题库「第 1 章」全部单选/判断/填空（约 28 题）', mins: 30, route: 'bank?ch=ch1' },
      ],
    },
    {
      day: 'Day 2',
      date: '12/30',
      focus: '第 2 章编码底层原理 & 边界反推',
      duration: '约 1.5h',
      tasks: [
        { id: 'd2_1', title: '打通原/反/补/移码同余本质、0 的表示、双符号位溢出（01/10）与算术移位', mins: 35, route: 'ch2' },
        { id: 'd2_2', title: '用「编码剖析器」手验补码边界条件（如 [x]补>−1/2、x<−16、9BH 转真值）', mins: 20, route: 'tools?tab=code' },
        { id: 'd2_3', title: '刷题库「第 2 章」客观题（重点抓码制反推与 IEEE 754 格式）', mins: 35, route: 'bank?ch=ch2' },
      ],
    },
    {
      day: 'Day 3',
      date: '12/31',
      focus: '【王牌大题①②】原码一位乘 + 补码浮点加减',
      duration: '约 2h',
      tasks: [
        { id: 'd3_1', title: '纸笔手算例 6.21 与作业 2 Q3（原码一位乘），用步进演算器逐拍核对', mins: 35, route: 'tools?tab=mul' },
        { id: 'd3_2', title: '纸笔手算复习 PPT p.19 与作业 2 Q1（补码浮点加减 + 规格化特例 -1/2、-1）', mins: 45, route: 'tools?tab=fp' },
        { id: 'd3_3', title: '完成大题专训模块①②的变式题 +（选学）扫一眼原码加减交替除法', mins: 35, route: 'big?focus=fp' },
      ],
    },
    {
      day: 'Day 4',
      date: '1/1',
      focus: '第 3 章系统总线（判优 · 互锁 · 带宽）',
      duration: '约 1.5h',
      tasks: [
        { id: 'd4_1', title: '精读第 3 章笔记：三大分类、四大特性、集中式判优 3 方式对比表与 BS 信号', mins: 30, route: 'ch3' },
        { id: 'd4_2', title: '看懂异步通信 3 种互锁 SVG 波形 + 算一遍总线带宽 & 串行波特率/比特率', mins: 25, route: 'ch3' },
        { id: 'd4_3', title: '刷完题库「第 3 章」全部客观题与总线作业计算题', mins: 30, route: 'bank?ch=ch3' },
      ],
    },
    {
      day: 'Day 5',
      date: '1/2',
      focus: '【王牌大题③】CPU 与主存连接 + 74LS138',
      duration: '约 2h',
      tasks: [
        { id: 'd5_1', title: '精读第 4 章前半：存储体系、SRAM vs DRAM、地址线复用、字/位扩展', mins: 30, route: 'ch4' },
        { id: 'd5_2', title: '掌握 74LS138 连接 5 步 SOP：纸上独立画完例 4.1 + 第 4 章作业 1 连接图', mins: 45, route: 'big?focus=mem' },
        { id: 'd5_3', title: '攻克「64KB 低位交叉 8 体并行连接图」并用 74LS138 地址器验算地址范围', mins: 35, route: 'tools?tab=mem' },
      ],
    },
    {
      day: 'Day 6',
      date: '1/3',
      focus: '【压轴大题④】多体并行耗时 & Cache 映射',
      duration: '约 1.5h',
      tasks: [
        { id: 'd6_1', title: '搞懂高位 vs 低位交叉流水时序（nT vs T+(n-1)r）与 Cache 写直达/写回', mins: 25, route: 'ch4' },
        { id: 'd6_2', title: '独立推导例 4.11 四路组相联 + 章节测试主观题 2，用 Cache 计算器核对', mins: 30, route: 'tools?tab=cache' },
        { id: 'd6_3', title: '刷完题库「第 4 章」全部单选/判断/填空（注意 A0 高位逆序陷阱）', mins: 35, route: 'bank?ch=ch4' },
      ],
    },
    {
      day: 'Day 7',
      date: '1/4',
      focus: '【核心大题⑤】指令系统（扩展操作码 + 10 种寻址）',
      duration: '约 2h',
      tasks: [
        { id: 'd7_1', title: '吃透扩展操作码空间守恒公式 + 四/三/二/一/零地址访存次数与寻址范围', mins: 30, route: 'ch5' },
        { id: 'd7_2', title: '打通 10 种寻址方式（重点：基址 vs 变址、相对寻址按字节算偏移、堆栈 SP）', mins: 40, route: 'ch5' },
        { id: 'd7_3', title: '刷完题库「第 5 章指令系统」精选习题 + 用指令小工具验算偏移量', mins: 40, route: 'bank?ch=ch5' },
      ],
    },
    {
      day: 'Day 8',
      date: '1/5',
      focus: 'I/O 系统（程序查询 · 中断 · DMA 周期窃取）',
      duration: '约 1h',
      tasks: [
        { id: 'd8_1', title: '精读 I/O 笔记：接口功能、编址方式、三种 I/O 控制对比 + DMA 周期窃取时序', mins: 30, route: 'ch6' },
        { id: 'd8_2', title: '刷完「I/O 系统」题库（含雨课堂第 5 章单元测试全部 9 题）', mins: 25, route: 'bank?ch=ch6' },
      ],
    },
    {
      day: 'Day 9',
      date: '1/6',
      focus: '10 道简答题原理背诵 + 题库错题清零',
      duration: '约 1.5h',
      tasks: [
        { id: 'd9_1', title: '过完 10 道复习题库简答题：遮住答案口述得分点，自评全部打勾', mins: 40, route: 'bank?type=short' },
        { id: 'd9_2', title: '打开「个人错题本」，把前面所有做错的题全部重刷归零', mins: 45, route: 'bank?onlyWrong=1' },
      ],
    },
    {
      day: 'Day 10',
      date: '1/7',
      focus: '两套闭卷全真仿真模拟卷（A 稳 80 / B 冲 90+）',
      duration: '约 2h',
      tasks: [
        { id: 'd10_1', title: '计时闭卷完成 A 卷（保 80 标准卷），纸笔手算三大题并录分核对', mins: 60, route: 'mocks?paper=A' },
        { id: 'd10_2', title: '计时闭卷完成 B 卷（冲 90+ 综合避坑卷），复盘丢分步骤', mins: 60, route: 'mocks?paper=B' },
      ],
    },
    {
      day: 'Day 11',
      date: '1/8 考前',
      focus: '考前 15 分钟急救总表 & SOP 检查清单',
      duration: '约 30min',
      tasks: [
        { id: 'd11_1', title: '速览「考前急救总表」6 张易混对比表与 5 大题考场防错清单', mins: 15, route: 'cheatsheet' },
        { id: 'd11_2', title: '快速回扫错题本残留项与 10 道简答题采分关键词，稳稳进考场', mins: 15, route: 'bank?onlyWrong=1' },
      ],
    },
  ],
  cheatSheets: [
    {
      id: 'cs-codes',
      title: '1. 8 位定点整数四种机器数速查（必考边界）',
      tag: '第 2 章',
      table: {
        headers: ['码制', '0 的表示', '表示范围 (8位)', '真值 -1', '真值 -128', '符号位特征 / 记忆法'],
        rows: [
          ['原码', '+0: 00000000<br>-0: 10000000（2种）', '$-127 \\sim +127$（255个数）', '1000 0001', '无法表示', '最高位符号，其余绝对值'],
          ['反码', '+0: 00000000<br>-0: 11111111（2种）', '$-127 \\sim +127$（255个数）', '1111 1110', '无法表示', '负数：原码除符号位按位取反'],
          ['补码', '唯一：00000000', '$-128 \\sim +127$（256个数）', '1111 1111', '1000 0000', '负数：按位取反+1；小数 `1.00..0` = -1'],
          ['移码', '唯一：10000000', '$-128 \\sim +127$（偏置 $2^7=128$）', '0111 1111', '0000 0000', '补码符号位取反；全 0 最小，全 1 最大 (+127)'],
        ],
      },
      tip: '双符号位补码加法：<code>00</code> 正无溢、<code>11</code> 负无溢、<code>01</code> 正溢出、<code>10</code> 负溢出。两异号数相加永不溢出！',
    },
    {
      id: 'cs-fp',
      title: '2. 浮点数格式 & 规格化特例（防 90+ 丢分）',
      tag: '第 2 章',
      table: {
        headers: ['考点', '核心规则', '高频陷阱'],
        rows: [
          ['IEEE 754 单精度 (32位)', '1 位符号 $S$ + 8 位移码阶码 $E$（偏置 127）+ 23 位尾数 $M$（隐含前导 1）', '尾数字段占 <strong>23 位</strong>（不含隐含位），不是 24 位！'],
          ['对阶原则', '<strong>小阶向大阶看齐</strong>（小阶尾数右移，每右移 1 位阶码加 1）', '大阶向小阶左移会丢最高有效位导致严重误差'],
          ['原码规格化 ($r=2$)', '不论正负，小数点后第 1 位为 <code>1</code>（即 $0.1\\times\\times$ 或 $1.1\\times\\times$）', '原码看数值最高位是否为 1'],
          ['补码规格化 ($r=2$)', '<strong>符号位与第一数值位不同</strong>（正 `0.1xx`，负 `1.0xx`）', '<strong>两大特例</strong>：$[-1/2]_补 = 1.1000$ <strong>不是</strong>规格化数；$[-1]_补 = 1.0000$ <strong>是</strong>规格化数！'],
          ['左规 / 右规', '左规：尾数左移 1 位、阶码减 1；右规（双符号位 `01`/`10`）：尾数右移 1 位、阶码加 1', '补码右规时保留<strong>高符号位</strong>作为新符号位'],
        ],
      },
      tip: '原码一位乘 3 特点：① 符号位单独异或 $x_0 \\oplus y_0$ ② 绝对值运算，用乘数末尾定 $+x^*$ 还是 $+0$ ③ <strong>逻辑右移</strong>，移位次数 = 尾数位数 $n$。',
    },
    {
      id: 'cs-bus',
      title: '3. 系统总线判优 & 通信方式速查',
      tag: '第 3 章',
      table: {
        headers: ['集中式判优 ($n$ 设备)', '控制线数', '优先级特点', '优缺点'],
        rows: [
          ['链式查询', '<strong>3</strong>（BR=1, BG=1, BS=1）', '离控制器越近优先级越高（固定）', '结构最简、易扩充；<strong>对电路故障最敏感</strong>，低优设备可能饥饿'],
          ['计数器定时查询', '$\\lceil \\log_2 n \\rceil + 2$', '从 0 计则设备号小优先；从上次结束计则循环公平', '优先级灵活、对故障不敏感；线数较多'],
          ['独立请求', '<strong>$2n + 1$</strong>（BR=$n$, BG=$n$, BS=1）', '排队器可编程动态调整', '<strong>响应最快</strong>；控制线最多、硬件最复杂'],
        ],
      },
      tip: '<code>BS（总线忙）</code>由<strong>获得总线控制权的设备</strong>建立！异步通信：不互锁（最快最不可靠）→ 半互锁（主等从，从不等主）→ 全互锁（最可靠最慢，从等主撤请求才撤回答）。总线带宽 = <code>(数据宽度/8) × (主频 / 每周期时钟数)</code>。',
    },
    {
      id: 'cs-mem',
      title: '4. 存储系统：SRAM/DRAM · 多体并行 · Cache 映射',
      tag: '第 4 章',
      table: {
        headers: ['对比项', '左侧', '右侧'],
        rows: [
          ['存储层次分工', '<strong>Cache—主存</strong>：解决 CPU 与主存速度不匹配，<strong>纯硬件</strong>自动完成（对程序员透明）', '<strong>主存—辅存</strong>：解决主存容量不够（虚存），<strong>硬件 + 操作系统</strong>共同完成'],
          ['SRAM vs DRAM', '<strong>SRAM</strong>：双稳态触发器、非破坏性读、<strong>无需刷新</strong>、快/贵，做 Cache', '<strong>DRAM</strong>：电容电荷、破坏性读、<strong>需定期刷新</strong>、支持行列地址线复用（引脚减半），做主存'],
          ['多体并行连续取 $n$ 字', '<strong>高位交叉（顺序编址）</strong>：连续访问落在同一体，耗时 $= nT$（扩容不提速）', '<strong>低位交叉（轮流编址）</strong>：体号在低位，流水启动，耗时 $= T + (n-1)r$（要求体数 $m \\ge T/r$）'],
          ['Cache 写一致性', '<strong>写直达（Write-through）</strong>：同时写 Cache 和主存，写耗时=访主存', '<strong>写回（Write-back）</strong>：只写 Cache 并置<strong>脏位（Dirty）</strong>，替换时才写回主存'],
          ['Cache 三种地址格式', '直接：$[\\text{标记 } t \\mid \\text{Cache块号 } c \\mid \\text{块内 } b]$，$i = j \\bmod C$<br>全相联：$[\\text{标记 } t+c \\mid \\text{块内 } b]$（任意块）', '<strong>$2^r$ 路组相联</strong>：$[\\text{标记 } s=t+r \\mid \\text{组号 } q=c-r \\mid \\text{块内 } b]$，$i = j \\bmod Q$（指定组内任意一路）'],
        ],
      },
      tip: '74LS138 使能条件：<code>G1=1</code> 且 <code>G2A#=0</code> 且 <code>G2B#=0</code>；不使能时 8 个输出全为<strong>高电平 (1)</strong>；使能且 <code>CBA=101</code> 时 <code>Y5#=0</code>。',
    },
    {
      id: 'cs-isa',
      title: '5. 10 种数据寻址方式全景速查（复习 PPT 25 页核心）',
      tag: '第 5 章',
      table: {
        headers: ['寻址方式', '有效地址 EA / 操作数', '执行阶段访存', '典型用途 & 易错点'],
        rows: [
          ['1. 立即寻址', '操作数就是形式地址 $A$（补码）', '<strong>0 次</strong>', '给常量赋值；$A$ 位数限制数值范围'],
          ['2. 直接寻址', '$EA = A$', '1 次', '访问固定内存单元；不易修改地址'],
          ['3. 隐含寻址', '操作数地址隐含在操作码中（如 ACC）', '0 次（隐含项）', '缩短指令字长（一地址指令常用）'],
          ['4. 间接寻址', '一次间址：$EA = (A)$', '<strong>2 次</strong>（多次则多次）', '扩大寻址范围、子程序返回（`JMP @A`）'],
          ['5. 寄存器寻址', '$EA = R_i$（操作数在寄存器中）', '<strong>0 次</strong>', '执行最快、缩短指令字长'],
          ['6. 寄存器间址', '$EA = (R_i)$（地址在寄存器中）', '1 次', '便于编制循环程序（指针遍历）'],
          ['7. 基址寻址', '$EA = (BR) + A$', '1 次', '<strong>OS 设定 $BR$ 且执行中不变，$A$ 可变</strong> → 多道程序 & 程序重定位'],
          ['8. 变址寻址', '$EA = (IX) + A$', '1 次', '<strong>用户设定 $IX$ 且执行中可变，$A$ 不变</strong> → 数组遍历/循环'],
          ['9. 相对寻址', '$EA = (PC) + A$（$A$ 为补码位移）', '1 次（取操作数）', '程序浮动、<strong>转移指令</strong>；⚠️<strong>先取指让 PC 加指令字节数，再加 $A$</strong>！'],
          ['10. 堆栈寻址', '由堆栈指针 $SP$ 指示栈顶（LIFO）', '硬堆栈 0 / 软堆栈 1', '按字编址进栈 `SP-1` 出栈 `SP+1`；按字节编址字长 16/32 位则 `±2` / `±4`'],
        ],
      },
      tip: '扩展操作码守恒规律：若某级有 $k$ 位扩展位，高一级每留出 1 个编码不用，下一级就多出 $2^k$ 条指令（如 4 位每省 1 条多 16 条）。',
    },
    {
      id: 'cs-io',
      title: '6. I/O 三种控制方式 & DMA 核心考点',
      tag: '第 6 章',
      table: {
        headers: ['方式', 'CPU 与外设关系', '数据传送路径', '特点 & 适用场景'],
        rows: [
          ['程序查询', '串行（CPU 踏步轮询状态）', '外设 ↔ 接口 ↔ CPU ↔ 主存', '硬件最简，CPU 效率最低'],
          ['程序中断', '准备时并行；传送时 CPU 暂停现行程序', '外设 ↔ 接口 ↔ CPU（中断服务）↔ 主存', '响应在<strong>指令执行周期结束</strong>；需保护/恢复现场；适合低中速设备（键盘）'],
          ['<strong>DMA 方式</strong>', '<strong>CPU 与外设并行，数据传送与主程序并行</strong>', '外设 ↔ DMA 控制器 ↔ 主存（直接通道）', '响应在<strong>存取周期结束</strong>；<strong>周期挪用（窃取）</strong>不中断现行程序；优先级高于中断；仅前后期需 CPU（初始化 + 结束中断后处理）；适合<strong>磁盘/网卡/高速采数</strong>'],
        ],
      },
      tip: '中断接口请求条件：<code>D=1, B=0, INTR=1, MASK=0</code>；中断服务流程：<code>保护现场 → 中断服务 → 恢复现场 → 中断返回</code>。',
    },
  ],
};
