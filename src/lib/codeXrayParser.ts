import type { LineNote } from "@/lib/levelSchema";

export type XraySource = "curated" | "comment" | "auto";

export interface XrayLine {
  lineNumber: number;
  code: string;
  plain: string;
  source: XraySource;
}

const CJK_RE = /[\u4e00-\u9fff]/;

function splitInlineComment(line: string): { codePart: string; commentPart: string | null } {
  let quote: '"' | "'" | null = null;
  let escaped = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "#") {
      return {
        codePart: line.slice(0, i).trim(),
        commentPart: line.slice(i + 1).trim(),
      };
    }
  }

  return { codePart: line.trim(), commentPart: null };
}

function summarizeModule(mod: string): string {
  const m = mod.trim();
  const dict: Record<string, string> = {
    json: "JSON 打包/拆包工具箱（接口与大模型输出必备）",
    re: "正则表达式工具箱（精准提取/清洗文本）",
    csv: "CSV 表格读写工具箱",
    sqlite3: "轻量级内置 SQLite 数据库引擎",
    datetime: "日期与时间计算工具箱",
    collections: "进阶容器工具箱（分组、计数神器）",
    statistics: "统计计算工具箱（均值、中位数等）",
    asyncio: "异步并发调度引擎",
    threading: "线程与锁工具箱",
    dataclasses: "数据卡片类生成器（少写模板代码）",
    typing: "类型标注工具箱（让代码可读性翻倍）",
    pathlib: "跨平台文件路径工具箱",
    math: "数学公式工具箱",
    random: "随机数工具箱",
    os: "操作系统与环境变量工具箱",
    sys: "Python 解释器系统参数工具箱",
    urllib: "网址解析与请求工具箱",
    html: "HTML 网页解析与转义工具箱",
    argparse: "命令行参数解析工具箱",
    tomllib: "TOML 配置文件解析器",
    copy: "深浅拷贝工具箱",
    functools: "函数增强工具箱",
    itertools: "迭代器组合工具箱",
    abc: "抽象基类（接口规范）工具箱",
  };
  const root = m.split(".")[0];
  return dict[root] ?? `「${m}」模块`;
}

function explainPythonLineAuto(rawLine: string): string {
  const { codePart, commentPart } = splitInlineComment(rawLine);
  const trimmed = codePart;

  if (!trimmed) {
    if (commentPart) {
      return `这是一条英文备注说明：「${commentPart}」，电脑会直接跳过，专门给人和协作伙伴看的。`;
    }
    return "空行分隔，把不同逻辑块隔开，让代码像段落一样清爽好读。";
  }

  // Closing brackets / pure punctuation
  if (/^[}\])]+[,;]?$/.test(trimmed)) {
    return "收尾括号，告诉电脑上面这段列表/字典/函数参数到这里就全部装完啦。";
  }

  // Decorator
  if (trimmed.startsWith("@dataclass")) {
    return "贴上 @dataclass 装饰器贴纸：Python 会自动帮你生成初始化和打印方法，省得手写一大堆样板代码。";
  }
  if (trimmed.startsWith("@")) {
    const deco = trimmed.slice(1).split("(")[0].trim();
    return `贴上「@${deco}」装饰器标签，在不改动下面函数/类本体的前提下给它加装增强能力。`;
  }

  // Import statements
  const fromImport = trimmed.match(/^from\s+([\w.]+)\s+import\s+(.+)$/);
  if (fromImport) {
    return `从 ${summarizeModule(fromImport[1])} 里按需请出「${fromImport[2].trim()}」，不用把整个工具箱全搬进来。`;
  }
  const plainImport = trimmed.match(/^import\s+(.+)$/);
  if (plainImport) {
    return `导入 ${summarizeModule(plainImport[1])}，接下来就能直接调用里面的现成能力。`;
  }

  // Function & Class definitions
  const asyncDefMatch = trimmed.match(/^async\s+def\s+(\w+)\s*\((.*)$/);
  if (asyncDefMatch) {
    return `定义一个异步任务函数「${asyncDefMatch[1]}」：遇到等待（如调接口）时可以先去干别的，不用干瞪眼排队。`;
  }
  const defMatch = trimmed.match(/^def\s+(\w+)\s*\((.*)$/);
  if (defMatch) {
    if (defMatch[1] === "__init__") {
      return "定义类的初始化方法 __init__：每次新建对象时自动跑一遍，把专属属性装进去。";
    }
    if (defMatch[1].startsWith("__") && defMatch[1].endsWith("__")) {
      return `定义 Python 魔术方法「${defMatch[1]}」，让你的对象支持内置操作（如打印、比较、长度等）。`;
    }
    return `把一段逻辑打包成叫「${defMatch[1]}」的函数工具，以后哪里需要喊它名字就能重复用。`;
  }
  const classMatch = trimmed.match(/^class\s+(\w+)(?:\(([^)]*)\))?\s*:/);
  if (classMatch) {
    if (classMatch[2]) {
      return `创建新蓝图（类）「${classMatch[1]}」，并继承「${classMatch[2].trim()}」的本领，少写重复代码。`;
    }
    return `创建一张名为「${classMatch[1]}」的蓝图（类），用来批量造出带属性和技能的对象。`;
  }

  // Context manager: with open / with
  if (/^with\s+open\s*\(/.test(trimmed)) {
    return "安全打开文件（with 管家模式）：读写完不管有没有报错，都会自动帮你把文件关好存盘。";
  }
  if (/^with\s+/.test(trimmed)) {
    return "开启上下文管理器（with 管家模式）：进门自动准备资源，出门自动清理收尾。";
  }

  // Exception handling
  if (/^try\s*:/.test(trimmed)) {
    return "划出“防翻车保护区”：先大胆试着跑下面的代码，万一报错也不会让整个程序当场崩溃。";
  }
  const exceptMatch = trimmed.match(/^except\s+([^:]+):/);
  if (exceptMatch) {
    return `如果保护区里真的撞上「${exceptMatch[1].trim()}」报错，就拐到这里来做温柔兜底处理。`;
  }
  if (/^except\s*:/.test(trimmed)) {
    return "如果保护区里发生异常，就拐到这里来做兜底处理，保证程序优雅不崩。";
  }
  if (/^finally\s*:/.test(trimmed)) {
    return "收尾必执行区：不管上面有没有报错，这里的代码最后一定会跑一遍（常用于关连接/清理现场）。";
  }
  const raiseMatch = trimmed.match(/^raise\s+(.+)$/);
  if (raiseMatch) {
    return `主动拉响警报并抛出异常「${raiseMatch[1].trim()}」，提醒上层调用方这里出问题了。`;
  }

  // Control flow: if / elif / else / match / case
  const ifMatch = trimmed.match(/^if\s+(.+):$/);
  if (ifMatch) {
    return `做个判断：只要满足「${ifMatch[1].trim()}」，就执行下面缩进的代码块。`;
  }
  const elifMatch = trimmed.match(/^elif\s+(.+):$/);
  if (elifMatch) {
    return `如果前面的条件没中，再接着检查「${elifMatch[1].trim()}」成不成立。`;
  }
  if (/^else\s*:/.test(trimmed)) {
    return "兜底分支：上面所有条件都没成立时，就走这里！";
  }
  const matchMatch = trimmed.match(/^match\s+(.+):$/);
  if (matchMatch) {
    return `开始模式匹配（match），盯着「${matchMatch[1].trim()}」的值，看它能对上下面的哪个分支。`;
  }
  const caseMatch = trimmed.match(/^case\s+(.+):$/);
  if (caseMatch) {
    const label = caseMatch[1].trim() === "_" ? "其他任意情况（兜底）" : `「${caseMatch[1].trim()}」`;
    return `当匹配命中 ${label} 时，执行下面缩进的动作。`;
  }

  // Loops
  const forMatch = trimmed.match(/^for\s+(.+?)\s+in\s+(.+):$/);
  if (forMatch) {
    return `开启循环遍历：把「${forMatch[2].trim()}」里的每一项依次取出，临时叫它「${forMatch[1].trim()}」，逐个处理。`;
  }
  const whileMatch = trimmed.match(/^while\s+(.+):$/);
  if (whileMatch) {
    return `开启条件循环：只要「${whileMatch[1].trim()}」一直成立，就继续重复执行下面的步骤。`;
  }
  if (trimmed === "break") {
    return "提前踩刹车，立刻跳出当前这层循环。";
  }
  if (trimmed === "continue") {
    return "跳过本轮剩下的动作，直接去处理循环里的下一项。";
  }

  // Return / Yield
  const returnMatch = trimmed.match(/^return\b\s*(.*)$/);
  if (returnMatch) {
    if (!returnMatch[1]) return "函数执行到这里直接收工返回。";
    return `把计算好的结果「${returnMatch[1].trim()}」交还给调用这个函数的地方。`;
  }
  const yieldMatch = trimmed.match(/^yield\b\s*(.*)$/);
  if (yieldMatch) {
    return `流式吐出一个结果「${yieldMatch[1].trim() || "当前值"}」并暂时暂停，等下次要的时候再接着往下算（超省内存）。`;
  }

  // Common stdlib calls (standalone or inside expressions)
  if (trimmed.includes("json.loads(")) {
    return "调用 json.loads() 把 JSON 字符串“拆箱”成 Python 能直接查键的字典或列表。";
  }
  if (trimmed.includes("json.dumps(")) {
    return "调用 json.dumps() 把 Python 字典/列表“打包”成标准的 JSON 字符串，方便传输或存盘。";
  }
  if (trimmed.includes("re.findall(")) {
    return "用正则 re.findall() 在整段文本里把所有符合规则的片段一次性抓出来做成列表。";
  }
  if (trimmed.includes("re.sub(")) {
    return "用正则 re.sub() 批量查找并替换掉文本里符合规则的片段（常用于清洗/脱敏）。";
  }
  if (trimmed.includes("re.search(") || trimmed.includes("re.match(")) {
    return "用正则表达式去文本里按规则搜索关键信息（比如订单号、版本号或危险词）。";
  }

  // Assert
  const assertMatch = trimmed.match(/^assert\s+(.+)$/);
  if (assertMatch) {
    return `自动验收哨兵（assert）：检查「${assertMatch[1].trim()}」必须为真，不然立刻红灯报错抓现行！`;
  }

  // Print
  if (/^print\s*\(/.test(trimmed)) {
    return "调用 print() 把括号里的内容打印到屏幕终端，方便我们一眼看到运行结果。";
  }

  // Container mutations
  if (/\.append\s*\(/.test(trimmed)) {
    return "调用 .append() 往列表末尾再追加一条新数据。";
  }
  if (/\.execute\s*\(/.test(trimmed)) {
    return "执行一条 SQL 数据库语句（查询、建表或写入记录）。";
  }
  if (/\.commit\s*\(/.test(trimmed)) {
    return "把刚才对数据库的改动正式提交保存，不然关掉后就白改了。";
  }
  if (/\.close\s*\(/.test(trimmed)) {
    return "关闭连接或文件句柄，及时释放系统资源。";
  }

  // Dict entry line inside multi-line dict literal
  const dictEntry = trimmed.match(/^["']([^"']+)["']\s*:\s*(.+?),?$/);
  if (dictEntry) {
    return `在字典里登记一项：键名「${dictEntry[1]}」对应的值是「${dictEntry[2].trim()}」。`;
  }

  // List/dict literal item line
  if (/^\{.*\},?$/.test(trimmed)) {
    return "构造一条字典记录（用花括号装成对的“标签: 值”），方便按名字查字段。";
  }

  // Augmented assignments
  const augAssign = trimmed.match(/^([a-zA-Z_][\w.[\]"']*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
  if (augAssign) {
    const opWord =
      augAssign[2] === "+=" ? "累加" : augAssign[2] === "-=" ? "减去" : augAssign[2] === "*=" ? "乘上" : "除以";
    return `把右边的值「${augAssign[3].trim()}」直接${opWord}到「${augAssign[1]}」里，顺手更新它。`;
  }

  // Variable assignment
  const assignMatch = trimmed.match(/^([a-zA-Z_][\w,\s]*?)\s*(?::[^=]+)?=\s*(.+)$/);
  if (assignMatch && !trimmed.includes("==")) {
    const lhs = assignMatch[1].trim();
    const rhs = assignMatch[2].trim();
    if (rhs.includes("defaultdict(")) {
      return `准备一个“自动初始化”的分组字典「${lhs}」，遇到新键会自动给默认值，不用手动判空。`;
    }
    if (rhs.includes("Counter(")) {
      return `用 Counter 创建计数器「${lhs}」，自动统计每项出现了几次。`;
    }
    if (rhs.startsWith("[")) {
      return `创建一个列表（有序容器）「${lhs}」，把多项数据按顺序放进方括号里。`;
    }
    if (rhs.startsWith("{")) {
      return `创建一个字典/集合「${lhs}」，把成对的键值（或去重元素）装进花括号里。`;
    }
    if (rhs.startsWith("await ")) {
      return `等待异步任务「${rhs.slice(6).trim()}」跑出结果，然后存进变量「${lhs}」。`;
    }
    if (rhs.startsWith("f\"") || rhs.startsWith("f'")) {
      return `用 f-string 把变量直接嵌进模板文字里拼成完整句子，存给「${lhs}」。`;
    }
    return `把右边算出来的结果「${rhs}」装进名叫「${lhs}」的变量盒子里，方便后面继续用。`;
  }

  // Fallback docstring / string item
  if (/^["'].*["'],?$/.test(trimmed)) {
    return `这是一段文本数据项 ${trimmed.replace(/,$/, "")}，作为上方列表、参数或说明的内容。`;
  }

  return `执行这一行指令「${trimmed}」，推进当前步骤的逻辑处理。`;
}

/**
 * 解析任意 Python 代码为逐行大白话透视结构。
 * 优先级：
 *   1. curated —— 手工精修注解（customNotes）
 *   2. comment —— 代码行内已有中文 `#` 注释
 *   3. auto    —— 确定性 Python 语法规则匹配器（永不留空）
 */
export function parseCodeXrayLines(
  code: string,
  customNotes?: LineNote[]
): XrayLine[] {
  const noteMap = new Map<number, string>();
  if (customNotes) {
    for (const note of customNotes) {
      noteMap.set(note.line, note.plain.trim());
    }
  }

  const lines = code.split(/\r?\n/);

  return lines.map((rawLine, idx) => {
    const lineNumber = idx + 1;
    const curated = noteMap.get(lineNumber);
    if (curated) {
      return {
        lineNumber,
        code: rawLine,
        plain: curated,
        source: "curated" as const,
      };
    }

    const { codePart, commentPart } = splitInlineComment(rawLine);
    if (commentPart && CJK_RE.test(commentPart)) {
      const plain = codePart
        ? `老 K 注释提示：${commentPart}`
        : `这行是注释说明：${commentPart}（电脑不执行，专门给我们看）`;
      return {
        lineNumber,
        code: rawLine,
        plain,
        source: "comment" as const,
      };
    }

    return {
      lineNumber,
      code: rawLine,
      plain: explainPythonLineAuto(rawLine),
      source: "auto" as const,
    };
  });
}
