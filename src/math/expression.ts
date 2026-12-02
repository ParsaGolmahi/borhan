export type ExprNode =
  | { type: 'number'; value: number }
  | { type: 'variable'; name: string }
  | { type: 'unary'; op: '+' | '-'; arg: ExprNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { type: 'call'; fn: string; arg: ExprNode };

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const KNOWN_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'abs',
  'ln',
  'log',
  'exp',
  'floor',
  'ceil',
]);

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

function normalizeInput(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .trim();
}

export function tokenize(rawInput: string): Token[] {
  const input = normalizeInput(rawInput);
  if (!input) {
    throw new Error('عبارت ریاضی نمی‌تواند خالی باشد.');
  }

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) throw new Error(`عدد نامعتبر در موقعیت ${i + 1}`);
        numStr += input[i++];
      }
      if (numStr === '.') throw new Error('نقطه اعشار بدون رقم معتبر نیست.');
      rawTokens.push({ type: 'number', value: Number(numStr) });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i++];
      }
      const lower = ident.toLowerCase();
      if (KNOWN_FUNCTIONS.has(lower) || lower in CONSTANTS) {
        rawTokens.push({ type: 'ident', value: lower });
      } else {
        // Split chained single-letter variables like xy -> x * y
        for (const letter of lower) {
          rawTokens.push({ type: 'ident', value: letter });
        }
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    throw new Error(`کاراکتر غیرمجاز «${ch}» در عبارت ریاضی.`);
  }

  // Insert implicit multiplication where mathematically standard
  const tokens: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !KNOWN_FUNCTIONS.has(prev.value));
      const currStartsAtom =
        curr.type === 'number' || curr.type === 'lparen' || curr.type === 'ident';
      if (prevEndsAtom && currStartsAtom) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(curr);
  }

  return tokens;
}

export function parseExpression(input: string): ExprNode {
  const tokens = tokenize(input);
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  function parseAddSub(): ExprNode {
    let node = parseMulDiv();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const right = parseMulDiv();
      node = { type: 'binary', op, left: node, right };
    }
    return node;
  }

  function parseMulDiv(): ExprNode {
    let node = parseUnary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
      const right = parseUnary();
      node = { type: 'binary', op, left: node, right };
    }
    return node;
  }

  function parseUnary(): ExprNode {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const arg = parseUnary();
      return { type: 'unary', op: t.value, arg };
    }
    return parsePower();
  }

  function parsePower(): ExprNode {
    const base = parsePrimary();
    const t = peek();
    if (t?.type === 'op' && t.value === '^') {
      consume();
      // Right-associative: 2^3^2 = 2^(3^2), and -x^2 = -(x^2) handled by unary outside power
      const exponent = parseUnary();
      return { type: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): ExprNode {
    const t = peek();
    if (!t) {
      throw new Error('عبارت ریاضی ناتمام است.');
    }

    if (t.type === 'number') {
      consume();
      return { type: 'number', value: t.value };
    }

    if (t.type === 'ident') {
      consume();
      if (KNOWN_FUNCTIONS.has(t.value)) {
        if (peek()?.type !== 'lparen') {
          throw new Error(`تابع ${t.value} باید با پرانتز باز شود، مانند ${t.value}(x).`);
        }
        consume(); // (
        const arg = parseAddSub();
        if (peek()?.type !== 'rparen') {
          throw new Error(`پرانتز بسته برای تابع ${t.value} یافت نشد.`);
        }
        consume(); // )
        return { type: 'call', fn: t.value, arg };
      }
      if (t.value in CONSTANTS) {
        return { type: 'variable', name: t.value };
      }
      return { type: 'variable', name: t.value };
    }

    if (t.type === 'lparen') {
      consume();
      const inner = parseAddSub();
      if (peek()?.type !== 'rparen') {
        throw new Error('پرانتز بسته در عبارت ریاضی وجود ندارد.');
      }
      consume();
      return inner;
    }

    throw new Error('ساختار عبارت ریاضی نامعتبر است.');
  }

  const ast = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('بخش اضافی و نامعتبر در انتهای عبارت ریاضی وجود دارد.');
  }
  return ast;
}

export function evaluateAST(node: ExprNode, vars: Record<string, number> = {}): number {
  switch (node.type) {
    case 'number':
      return node.value;
    case 'variable': {
      if (node.name in vars) return vars[node.name];
      if (node.name in CONSTANTS) return CONSTANTS[node.name];
      throw new Error(`مقدار متغیر «${node.name}» مشخص نشده است.`);
    }
    case 'unary': {
      const val = evaluateAST(node.arg, vars);
      return node.op === '-' ? -val : val;
    }
    case 'binary': {
      const l = evaluateAST(node.left, vars);
      const r = evaluateAST(node.right, vars);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return r === 0 ? NaN : l / r;
        case '^':
          return Math.pow(l, r);
      }
    }
    case 'call': {
      const x = evaluateAST(node.arg, vars);
      switch (node.fn) {
        case 'sin':
          return Math.sin(x);
        case 'cos':
          return Math.cos(x);
        case 'tan':
          return Math.tan(x);
        case 'cot':
          return Math.tan(x) === 0 ? NaN : 1 / Math.tan(x);
        case 'sec':
          return Math.cos(x) === 0 ? NaN : 1 / Math.cos(x);
        case 'csc':
          return Math.sin(x) === 0 ? NaN : 1 / Math.sin(x);
        case 'asin':
          return Math.asin(x);
        case 'acos':
          return Math.acos(x);
        case 'atan':
          return Math.atan(x);
        case 'sqrt':
          return x < 0 ? NaN : Math.sqrt(x);
        case 'abs':
          return Math.abs(x);
        case 'ln':
          return x <= 0 ? NaN : Math.log(x);
        case 'log':
          return x <= 0 ? NaN : Math.log10(x);
        case 'exp':
          return Math.exp(x);
        case 'floor':
          return Math.floor(x);
        case 'ceil':
          return Math.ceil(x);
        default:
          throw new Error(`تابع ناشناخته: ${node.fn}`);
      }
    }
  }
}

export function evaluateExpression(expr: string, vars: Record<string, number> = {}): number {
  const ast = parseExpression(expr);
  return evaluateAST(ast, vars);
}

function isConstantForVar(node: ExprNode, variable: string): boolean {
  switch (node.type) {
    case 'number':
      return true;
    case 'variable':
      return node.name !== variable;
    case 'unary':
      return isConstantForVar(node.arg, variable);
    case 'binary':
      return isConstantForVar(node.left, variable) && isConstantForVar(node.right, variable);
    case 'call':
      return isConstantForVar(node.arg, variable);
  }
}

function num(value: number): ExprNode {
  return { type: 'number', value };
}

function bin(op: '+' | '-' | '*' | '/' | '^', left: ExprNode, right: ExprNode): ExprNode {
  return { type: 'binary', op, left, right };
}

export function differentiateAST(node: ExprNode, variable = 'x', rulesUsed?: Set<string>): ExprNode {
  if (isConstantForVar(node, variable)) {
    rulesUsed?.add('قانون مشتق عدد ثابت: d/dx(c) = 0');
    return num(0);
  }

  switch (node.type) {
    case 'number':
      return num(0);
    case 'variable':
      rulesUsed?.add(`مشتق متغیر مستقل: d/d${variable}(${variable}) = 1`);
      return num(1);
    case 'unary': {
      const dArg = differentiateAST(node.arg, variable, rulesUsed);
      return node.op === '-' ? { type: 'unary', op: '-', arg: dArg } : dArg;
    }
    case 'binary': {
      const u = node.left;
      const v = node.right;
      if (node.op === '+' || node.op === '-') {
        rulesUsed?.add('قانون جمع و تفریق: (u ± v)′ = u′ ± v′');
        return bin(
          node.op,
          differentiateAST(u, variable, rulesUsed),
          differentiateAST(v, variable, rulesUsed)
        );
      }
      if (node.op === '*') {
        if (isConstantForVar(u, variable)) {
          rulesUsed?.add('قانون ضریب ثابت: (c·u)′ = c·u′');
          return bin('*', u, differentiateAST(v, variable, rulesUsed));
        }
        if (isConstantForVar(v, variable)) {
          rulesUsed?.add('قانون ضریب ثابت: (c·u)′ = c·u′');
          return bin('*', v, differentiateAST(u, variable, rulesUsed));
        }
        rulesUsed?.add('قانون ضرب: (u·v)′ = u′v + uv′');
        const du = differentiateAST(u, variable, rulesUsed);
        const dv = differentiateAST(v, variable, rulesUsed);
        return bin('+', bin('*', du, v), bin('*', u, dv));
      }
      if (node.op === '/') {
        if (isConstantForVar(v, variable)) {
          return bin('/', differentiateAST(u, variable, rulesUsed), v);
        }
        rulesUsed?.add('قانون خارج‌قسمت: (u/v)′ = (u′v − uv′) / v²');
        const du = differentiateAST(u, variable, rulesUsed);
        const dv = differentiateAST(v, variable, rulesUsed);
        return bin('/', bin('-', bin('*', du, v), bin('*', u, dv)), bin('^', v, num(2)));
      }
      if (node.op === '^') {
        if (isConstantForVar(v, variable)) {
          rulesUsed?.add('قانون توان و زنجیره‌ای: (uⁿ)′ = n·uⁿ⁻¹·u′');
          const du = differentiateAST(u, variable, rulesUsed);
          return bin('*', bin('*', v, bin('^', u, bin('-', v, num(1)))), du);
        }
        if (isConstantForVar(u, variable)) {
          rulesUsed?.add('مشتق تابع نمایی: (aᵘ)′ = aᵘ·ln(a)·u′');
          const dv = differentiateAST(v, variable, rulesUsed);
          return bin('*', bin('*', node, { type: 'call', fn: 'ln', arg: u }), dv);
        }
        // General u(x)^v(x) = exp(v*ln(u))
        rulesUsed?.add('مشتق‌گیری لگاریتمی برای تابع u(x)^v(x)');
        const du = differentiateAST(u, variable, rulesUsed);
        const dv = differentiateAST(v, variable, rulesUsed);
        return bin(
          '*',
          node,
          bin('+', bin('*', dv, { type: 'call', fn: 'ln', arg: u }), bin('*', v, bin('/', du, u)))
        );
      }
      return num(0);
    }
    case 'call': {
      const u = node.arg;
      const du = differentiateAST(u, variable, rulesUsed);
      const isChain = u.type !== 'variable' || u.name !== variable;
      if (isChain) {
        rulesUsed?.add('قانون زنجیره‌ای: [f(g(x))]′ = f′(g(x))·g′(x)');
      }
      let outer: ExprNode;
      switch (node.fn) {
        case 'sin':
          rulesUsed?.add('مشتق سینوس: (sin u)′ = cos(u)·u′');
          outer = { type: 'call', fn: 'cos', arg: u };
          break;
        case 'cos':
          rulesUsed?.add('مشتق کسینوس: (cos u)′ = −sin(u)·u′');
          outer = { type: 'unary', op: '-', arg: { type: 'call', fn: 'sin', arg: u } };
          break;
        case 'tan':
          rulesUsed?.add('مشتق تانژانت: (tan u)′ = (1 / cos²(u))·u′');
          outer = bin('/', num(1), bin('^', { type: 'call', fn: 'cos', arg: u }, num(2)));
          break;
        case 'cot':
          rulesUsed?.add('مشتق کتانژانت: (cot u)′ = (−1 / sin²(u))·u′');
          outer = bin('/', num(-1), bin('^', { type: 'call', fn: 'sin', arg: u }, num(2)));
          break;
        case 'sqrt':
          rulesUsed?.add('مشتق رادیکال: (√u)′ = u′ / (2√u)');
          outer = bin('/', num(1), bin('*', num(2), { type: 'call', fn: 'sqrt', arg: u }));
          break;
        case 'ln':
          rulesUsed?.add('مشتق لگاریتم طبیعی: (ln u)′ = u′ / u');
          outer = bin('/', num(1), u);
          break;
        case 'log':
          rulesUsed?.add('مشتق لگاریتم پایه ۱۰: (log u)′ = u′ / (u·ln(10))');
          outer = bin('/', num(1), bin('*', u, { type: 'call', fn: 'ln', arg: num(10) }));
          break;
        case 'exp':
          rulesUsed?.add('مشتق نمایی طبیعی: (eᵘ)′ = eᵘ·u′');
          outer = { type: 'call', fn: 'exp', arg: u };
          break;
        case 'asin':
          rulesUsed?.add('مشتق آرک‌سینوس: (arcsin u)′ = u′ / √(1 − u²)');
          outer = bin('/', num(1), { type: 'call', fn: 'sqrt', arg: bin('-', num(1), bin('^', u, num(2))) });
          break;
        case 'acos':
          rulesUsed?.add('مشتق آرک‌کسینوس: (arccos u)′ = −u′ / √(1 − u²)');
          outer = bin('/', num(-1), { type: 'call', fn: 'sqrt', arg: bin('-', num(1), bin('^', u, num(2))) });
          break;
        case 'atan':
          rulesUsed?.add('مشتق آرک‌تانژانت: (arctan u)′ = u′ / (1 + u²)');
          outer = bin('/', num(1), bin('+', num(1), bin('^', u, num(2))));
          break;
        case 'abs':
          rulesUsed?.add('مشتق قدرمطلق: (|u|)′ = (u / |u|)·u′');
          outer = bin('/', u, { type: 'call', fn: 'abs', arg: u });
          break;
        default:
          throw new Error(`مشتق نمادین برای تابع ${node.fn} تعریف نشده است.`);
      }
      return bin('*', outer, du);
    }
  }
}

export function simplifyAST(node: ExprNode): ExprNode {
  switch (node.type) {
    case 'number':
    case 'variable':
      return node;
    case 'unary': {
      const arg = simplifyAST(node.arg);
      if (node.op === '+') return arg;
      if (arg.type === 'number') return num(-arg.value);
      if (arg.type === 'unary' && arg.op === '-') return arg.arg;
      return { type: 'unary', op: '-', arg };
    }
    case 'call': {
      const arg = simplifyAST(node.arg);
      if (node.fn === 'ln' && arg.type === 'variable' && arg.name === 'e') {
        return num(1);
      }
      return { type: 'call', fn: node.fn, arg };
    }
    case 'binary': {
      const l = simplifyAST(node.left);
      const r = simplifyAST(node.right);

      if (l.type === 'number' && r.type === 'number') {
        if (node.op === '+') return num(l.value + r.value);
        if (node.op === '-') return num(l.value - r.value);
        if (node.op === '*') return num(l.value * r.value);
        if (node.op === '/' && r.value !== 0 && Number.isInteger(l.value / r.value)) {
          return num(l.value / r.value);
        }
        if (node.op === '^' && Number.isInteger(r.value) && Math.abs(r.value) <= 6) {
          return num(Math.pow(l.value, r.value));
        }
      }

      if (node.op === '+') {
        if (l.type === 'number' && l.value === 0) return r;
        if (r.type === 'number' && r.value === 0) return l;
      }
      if (node.op === '-') {
        if (r.type === 'number' && r.value === 0) return l;
        if (l.type === 'number' && l.value === 0) return simplifyAST({ type: 'unary', op: '-', arg: r });
      }
      if (node.op === '*') {
        if ((l.type === 'number' && l.value === 0) || (r.type === 'number' && r.value === 0)) {
          return num(0);
        }
        if (l.type === 'number' && l.value === 1) return r;
        if (r.type === 'number' && r.value === 1) return l;
        if (l.type === 'number' && l.value === -1) return simplifyAST({ type: 'unary', op: '-', arg: r });
        if (r.type === 'number' && r.value === -1) return simplifyAST({ type: 'unary', op: '-', arg: l });
        // Combine constant * (constant * expr)
        if (l.type === 'number' && r.type === 'binary' && r.op === '*' && r.left.type === 'number') {
          return simplifyAST(bin('*', num(l.value * r.left.value), r.right));
        }
        if (r.type === 'number' && l.type === 'binary' && l.op === '*' && l.left.type === 'number') {
          return simplifyAST(bin('*', num(r.value * l.left.value), l.right));
        }
        // Put number on the left for cleaner formatting
        if (r.type === 'number' && l.type !== 'number') {
          return bin('*', r, l);
        }
      }
      if (node.op === '/') {
        if (l.type === 'number' && l.value === 0) return num(0);
        if (r.type === 'number' && r.value === 1) return l;
      }
      if (node.op === '^') {
        if (r.type === 'number' && r.value === 0) return num(1);
        if (r.type === 'number' && r.value === 1) return l;
        if (l.type === 'number' && l.value === 0) return num(0);
        if (l.type === 'number' && l.value === 1) return num(1);
      }

      return bin(node.op, l, r);
    }
  }
}

function precedence(node: ExprNode): number {
  if (node.type === 'binary') {
    if (node.op === '+' || node.op === '-') return 1;
    if (node.op === '*' || node.op === '/') return 2;
    if (node.op === '^') return 4;
  }
  if (node.type === 'unary') return 3;
  return 5;
}

export function formatNumber(n: number, decimals = 6): string {
  if (!Number.isFinite(n)) return 'تعریف‌نشده';
  if (Math.abs(n) < 1e-12) return '0';
  const rounded = Number(n.toFixed(decimals));
  return String(rounded);
}

export function formatAST(node: ExprNode): string {
  switch (node.type) {
    case 'number':
      return formatNumber(node.value, 6);
    case 'variable':
      return node.name;
    case 'unary': {
      const inner = formatAST(node.arg);
      if (node.arg.type === 'binary' && (node.arg.op === '+' || node.arg.op === '-')) {
        return `${node.op}(${inner})`;
      }
      return `${node.op}${inner}`;
    }
    case 'call':
      return `${node.fn}(${formatAST(node.arg)})`;
    case 'binary': {
      const p = precedence(node);
      const lp = precedence(node.left);
      const rp = precedence(node.right);
      const leftStr = lp < p ? `(${formatAST(node.left)})` : formatAST(node.left);
      const rightNeedsParen =
        rp < p || (rp === p && (node.op === '-' || node.op === '/' || node.op === '^'));
      const rightStr = rightNeedsParen ? `(${formatAST(node.right)})` : formatAST(node.right);

      if (node.op === '*') {
        // Cleaner implicit multiplication for 3*x or 2*sin(x)
        if (
          node.left.type === 'number' &&
          (node.right.type === 'variable' || node.right.type === 'call' || (node.right.type === 'binary' && node.right.op === '^'))
        ) {
          return `${leftStr}${rightStr}`;
        }
        return `${leftStr} * ${rightStr}`;
      }
      if (node.op === '^') {
        return `${leftStr}^${rightStr}`;
      }
      return `${leftStr} ${node.op} ${rightStr}`;
    }
  }
}

export interface SymbolicDerivativeResult {
  original: string;
  derivative: string;
  rules: string[];
  evaluateDerivativeAt: (x: number) => number;
}

export function symbolicDifferentiate(expr: string, variable = 'x'): SymbolicDerivativeResult {
  const ast = parseExpression(expr);
  const rules = new Set<string>();
  const rawDeriv = differentiateAST(ast, variable, rules);
  const simplified = simplifyAST(rawDeriv);
  return {
    original: formatAST(simplifyAST(ast)),
    derivative: formatAST(simplified),
    rules: Array.from(rules),
    evaluateDerivativeAt: (x: number) => evaluateAST(simplified, { [variable]: x }),
  };
}

export function numericalDerivative(expr: string, x0: number, variable = 'x'): number {
  const ast = parseExpression(expr);
  const h = 1e-5;
  const f = (t: number) => evaluateAST(ast, { [variable]: t });
  // 4th-order central difference
  return (-f(x0 + 2 * h) + 8 * f(x0 + h) - 8 * f(x0 - h) + f(x0 - 2 * h)) / (12 * h);
}

export function simpsonIntegral(expr: string, a: number, b: number, intervals = 200): number {
  const ast = parseExpression(expr);
  if (a === b) return 0;
  const n = intervals % 2 === 0 ? intervals : intervals + 1;
  const h = (b - a) / n;
  let sum = evaluateAST(ast, { x: a }) + evaluateAST(ast, { x: b });
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const fx = evaluateAST(ast, { x });
    if (!Number.isFinite(fx)) return NaN;
    sum += (i % 2 === 0 ? 2 : 4) * fx;
  }
  return (h / 3) * sum;
}

export type RiemannMethod = 'left' | 'right' | 'midpoint' | 'trapezoid';

export function riemannSum(
  expr: string,
  a: number,
  b: number,
  n: number,
  method: RiemannMethod = 'midpoint'
): number {
  const ast = parseExpression(expr);
  const count = Math.max(1, Math.floor(n));
  const dx = (b - a) / count;
  let total = 0;

  for (let i = 0; i < count; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    if (method === 'left') {
      total += evaluateAST(ast, { x: x0 }) * dx;
    } else if (method === 'right') {
      total += evaluateAST(ast, { x: x1 }) * dx;
    } else if (method === 'midpoint') {
      total += evaluateAST(ast, { x: (x0 + x1) / 2 }) * dx;
    } else {
      total += ((evaluateAST(ast, { x: x0 }) + evaluateAST(ast, { x: x1 })) / 2) * dx;
    }
  }
  return total;
}

export interface LimitExploration {
  target: number;
  leftSamples: { x: number; fx: number }[];
  rightSamples: { x: number; fx: number }[];
  leftLimit: number | null;
  rightLimit: number | null;
  exists: boolean;
  value: number | null;
  directValue: number | null;
}

export function exploreLimit(expr: string, target: number): LimitExploration {
  const ast = parseExpression(expr);
  const deltas = [0.1, 0.01, 0.001, 0.0001, 0.00001];
  const leftSamples = deltas.map((d) => {
    const x = target - d;
    return { x, fx: evaluateAST(ast, { x }) };
  });
  const rightSamples = deltas.map((d) => {
    const x = target + d;
    return { x, fx: evaluateAST(ast, { x }) };
  });

  const lastL = leftSamples[leftSamples.length - 1].fx;
  const prevL = leftSamples[leftSamples.length - 2].fx;
  const lastR = rightSamples[rightSamples.length - 1].fx;
  const prevR = rightSamples[rightSamples.length - 2].fx;

  const leftConverges = Number.isFinite(lastL) && Number.isFinite(prevL) && Math.abs(lastL - prevL) < 1e-2;
  const rightConverges = Number.isFinite(lastR) && Number.isFinite(prevR) && Math.abs(lastR - prevR) < 1e-2;

  const leftLimit = leftConverges ? Number(lastL.toFixed(6)) : null;
  const rightLimit = rightConverges ? Number(lastR.toFixed(6)) : null;
  const exists = leftLimit !== null && rightLimit !== null && Math.abs(leftLimit - rightLimit) < 1e-3;
  const direct = evaluateAST(ast, { x: target });

  return {
    target,
    leftSamples,
    rightSamples,
    leftLimit,
    rightLimit,
    exists,
    value: exists && leftLimit !== null && rightLimit !== null ? Number(((leftLimit + rightLimit) / 2).toFixed(6)) : null,
    directValue: Number.isFinite(direct) ? Number(direct.toFixed(6)) : null,
  };
}

export function findRealRoots(expr: string, min = -20, max = 20, samples = 800): number[] {
  const ast = parseExpression(expr);
  const f = (x: number) => evaluateAST(ast, { x });
  const step = (max - min) / samples;
  const roots: number[] = [];

  const addRoot = (r: number) => {
    if (!Number.isFinite(r)) return;
    if (Math.abs(f(r)) > 1e-4) return;
    const normalized = Math.abs(r) < 1e-8 ? 0 : Number(r.toFixed(6));
    if (!roots.some((existing) => Math.abs(existing - normalized) < 1e-4)) {
      roots.push(normalized);
    }
  };

  for (let i = 0; i < samples; i++) {
    const x1 = min + i * step;
    const x2 = x1 + step;
    const y1 = f(x1);
    const y2 = f(x2);

    if (Number.isFinite(y1) && Math.abs(y1) < 1e-9) {
      addRoot(x1);
      continue;
    }

    if (Number.isFinite(y1) && Number.isFinite(y2) && y1 * y2 < 0) {
      let lo = x1;
      let hi = x2;
      let flo = y1;
      for (let iter = 0; iter < 60; iter++) {
        const mid = (lo + hi) / 2;
        const fmid = f(mid);
        if (!Number.isFinite(fmid)) break;
        if (Math.abs(fmid) < 1e-12) {
          lo = hi = mid;
          break;
        }
        if (flo * fmid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          flo = fmid;
        }
      }
      addRoot((lo + hi) / 2);
    }
  }

  return roots.sort((a, b) => a - b);
}
