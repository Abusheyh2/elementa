// Tiny, safe scripting language for the programmable chip. No eval / Function: a tokenizer,
// a line-based parser that compiles to a flat instruction list with jumps, and an interpreter.
//
// Language (one statement per line, case-insensitive, '#' or '//' comments):
//   out1 = 1                     assignment (also +=, -=). Variables start at 0 and keep their value.
//   toggle out2                  flip 0 <-> 1
//   wait 200ms   / wait 1.5s     pause the program (outputs keep their values)
//   every 500ms toggle out3      run a statement each time the period has passed (does not pause)
//   every 1s ... end             block form
//   if in1 > 0.5 then out1 = 1 else out1 = 0
//   if count >= 10 then ... else ... end     block form
//   while in2 > 0.5 ... end
// Pins: in1..in4 read 0..1 (fraction of the chip supply); out1..out4 accept 0..1.
// Expressions: numbers, true/false/on/off/high/low, + - * / %, > < >= <= == != (= also compares),
// and/or/not, parentheses, functions: bit(x, n), floor, round, abs, min, max, random().
// Built-in read-only: time (seconds since start).

export const EXAMPLES = [
  {
    id: 'blinker', name: 'Blinker',
    code: '# Blink an LED on out1: on for 0.5 s, off for 0.5 s\nevery 500ms toggle out1\n',
  },
  {
    id: 'alarm', name: 'Light alarm',
    code: [
      '# Light-activated alarm.',
      '# in1 = light sensor (0..1). When light hits it,',
      '# beep the buzzer on out1, light the LED on out3.',
      'if in1 > 0.5 then',
      '  every 200ms toggle out1',
      '  if armed == 1 then',
      '    alarms = alarms + 1',
      '    armed = 0',
      '  end',
      'else',
      '  out1 = 0',
      '  armed = 1',
      'end',
      'out3 = in1 > 0.5',
      '',
    ].join('\n'),
  },
  {
    id: 'counter', name: 'Binary counter',
    code: [
      '# Count up once a second and show the',
      '# number in binary on out1 (1s) .. out4 (8s)',
      'every 1s count = (count + 1) % 16',
      'out1 = bit(count, 0)',
      'out2 = bit(count, 1)',
      'out3 = bit(count, 2)',
      'out4 = bit(count, 3)',
      '',
    ].join('\n'),
  },
];

const KEYWORDS = new Set(['if', 'then', 'else', 'end', 'every', 'wait', 'toggle', 'while', 'and', 'or', 'not']);
const CONSTS = { true: 1, false: 0, on: 1, off: 0, high: 1, low: 0 };
const INPUTS = ['in1', 'in2', 'in3', 'in4'];
const FUNCS = {
  bit: [2, (x, n) => (Math.floor(Math.abs(x)) >> Math.max(0, Math.min(30, Math.floor(n)))) & 1],
  floor: [1, Math.floor], round: [1, Math.round], abs: [1, Math.abs], sqrt: [1, (x) => Math.sqrt(Math.max(0, x))],
  min: [2, Math.min], max: [2, Math.max], random: [0, Math.random],
};

class ParseError extends Error {}

// ------------------------------------------------------------------ tokenizer
function tokenize(line) {
  const toks = [];
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '#' || (c === '/' && line[i + 1] === '/')) break;
    if (/[0-9.]/.test(c)) {
      const m = line.slice(i).match(/^(\d+\.?\d*|\.\d+)(ms|s)?(?![a-z0-9_])/i);
      if (!m) throw new ParseError(`bad number near "${line.slice(i, i + 6)}"`);
      toks.push({ t: 'num', v: parseFloat(m[1]), unit: m[2] ? m[2].toLowerCase() : null });
      i += m[0].length; continue;
    }
    if (/[a-z_]/i.test(c)) {
      const m = line.slice(i).match(/^[a-z_][a-z0-9_]*/i);
      const w = m[0].toLowerCase();
      toks.push({ t: KEYWORDS.has(w) ? 'kw' : 'id', v: w });
      i += m[0].length; continue;
    }
    const two = line.slice(i, i + 2);
    if (['>=', '<=', '==', '!=', '+=', '-=', '&&', '||'].includes(two)) {
      toks.push({ t: 'op', v: two === '&&' ? 'and' : two === '||' ? 'or' : two }); i += 2; continue;
    }
    if ('+-*/%<>=()!,'.includes(c)) { toks.push({ t: 'op', v: c === '!' ? 'not' : c }); i++; continue; }
    throw new ParseError(`unexpected character "${c}"`);
  }
  return toks;
}

// ------------------------------------------------------------------ expression parser (precedence climbing)
class TokStream {
  constructor(toks) { this.toks = toks; this.i = 0; }
  peek() { return this.toks[this.i]; }
  next() { return this.toks[this.i++]; }
  done() { return this.i >= this.toks.length; }
  is(t, v) { const k = this.toks[this.i]; return !!k && k.t === t && (v === undefined || k.v === v); }
  isOp(v) { const k = this.toks[this.i]; return !!k && (k.t === 'op' || k.t === 'kw') && k.v === v; }
}

function parseExpr(s) { return parseOr(s); }
function parseOr(s) {
  let a = parseAnd(s);
  while (s.isOp('or')) { s.next(); a = { k: 'bin', op: 'or', a, b: parseAnd(s) }; }
  return a;
}
function parseAnd(s) {
  let a = parseNot(s);
  while (s.isOp('and')) { s.next(); a = { k: 'bin', op: 'and', a, b: parseNot(s) }; }
  return a;
}
function parseNot(s) {
  if (s.isOp('not')) { s.next(); return { k: 'not', a: parseNot(s) }; }
  return parseCmp(s);
}
function parseCmp(s) {
  let a = parseAdd(s);
  while (s.peek() && s.peek().t === 'op' && ['>', '<', '>=', '<=', '==', '!=', '='].includes(s.peek().v)) {
    let op = s.next().v; if (op === '=') op = '==';
    a = { k: 'bin', op, a, b: parseAdd(s) };
  }
  return a;
}
function parseAdd(s) {
  let a = parseMul(s);
  while (s.isOp('+') || s.isOp('-')) { const op = s.next().v; a = { k: 'bin', op, a, b: parseMul(s) }; }
  return a;
}
function parseMul(s) {
  let a = parseUnary(s);
  while (s.isOp('*') || s.isOp('/') || s.isOp('%')) { const op = s.next().v; a = { k: 'bin', op, a, b: parseUnary(s) }; }
  return a;
}
function parseUnary(s) {
  if (s.isOp('-')) { s.next(); return { k: 'neg', a: parseUnary(s) }; }
  if (s.isOp('+')) { s.next(); return parseUnary(s); }
  return parsePrimary(s);
}
function parsePrimary(s) {
  const k = s.next();
  if (!k) throw new ParseError('expression is incomplete');
  if (k.t === 'num') {
    if (k.unit) return { k: 'num', v: k.unit === 's' ? k.v : k.v / 1000, dur: true };
    return { k: 'num', v: k.v };
  }
  if (k.t === 'op' && k.v === '(') {
    const e = parseExpr(s);
    if (!s.isOp(')')) throw new ParseError('missing ")"');
    s.next(); return e;
  }
  if (k.t === 'id') {
    if (s.isOp('(')) {
      const f = FUNCS[k.v];
      if (!f) throw new ParseError(`unknown function "${k.v}"`);
      s.next();
      const args = [];
      if (!s.isOp(')')) {
        args.push(parseExpr(s));
        while (s.isOp(',')) { s.next(); args.push(parseExpr(s)); }
      }
      if (!s.isOp(')')) throw new ParseError(`missing ")" after ${k.v}(...`);
      s.next();
      if (args.length !== f[0]) throw new ParseError(`${k.v}() needs ${f[0]} value${f[0] === 1 ? '' : 's'}`);
      return { k: 'call', f: f[1], args };
    }
    if (k.v in CONSTS) return { k: 'num', v: CONSTS[k.v] };
    return { k: 'var', name: k.v };
  }
  if (k.t === 'kw') throw new ParseError(`"${k.v}" can't be used here`);
  throw new ParseError(`unexpected "${k.v}"`);
}

// duration in seconds: "500ms", "2s", or an expression (milliseconds) optionally followed by ms/s
function parseDuration(s) {
  const e = parseExpr(s);
  if (s.is('id', 'ms')) { s.next(); return e; /* already ms -> converted below */ }
  if (s.is('id', 's')) { s.next(); return { k: 'bin', op: '*', a: e, b: { k: 'num', v: 1000 }, sec: true }; }
  return e;
}
function durToSecondsNode(e) {
  if (e.k === 'num' && e.dur) return e;                 // literal with unit, already seconds
  return { k: 'bin', op: '/', a: e, b: { k: 'num', v: 1000 } }; // plain value means milliseconds
}

// ------------------------------------------------------------------ statements
function assignTarget(name, lineNo) {
  if (INPUTS.includes(name)) throw new ParseError(`${name} is an input pin; it can't be changed`);
  if (name === 'time') throw new ParseError('"time" is read-only');
  if (name in CONSTS) throw new ParseError(`"${name}" is a constant`);
  return name;
}

// parse one simple statement from the stream, append ops to code
function parseSimple(s, code, line, ctx) {
  const k = s.peek();
  if (!k) throw new ParseError('missing statement');
  if (k.t === 'kw' && k.v === 'toggle') {
    s.next();
    const id = s.next();
    if (!id || id.t !== 'id') throw new ParseError('toggle needs a pin or variable, e.g. "toggle out1"');
    code.push({ op: 'toggle', name: assignTarget(id.v), line });
    return;
  }
  if (k.t === 'kw' && k.v === 'wait') {
    s.next();
    if (s.done()) throw new ParseError('wait needs a time, e.g. "wait 200ms"');
    code.push({ op: 'wait', e: durToSecondsNode(parseDuration(s)), line });
    return;
  }
  if (k.t === 'kw' && k.v === 'every') {
    s.next();
    if (s.done()) throw new ParseError('every needs a time, e.g. "every 500ms toggle out1"');
    const e = durToSecondsNode(parseDuration(s));
    const op = { op: 'every', e, idx: ctx.timers++, to: -1, line };
    code.push(op);
    if (s.done()) return op; // block form, caller closes it
    parseSimple(s, code, line, ctx);
    op.to = code.length;
    return null;
  }
  if (k.t === 'id') {
    s.next();
    const o = s.next();
    if (!o || o.t !== 'op' || !['=', '+=', '-='].includes(o.v)) {
      throw new ParseError(`expected "=" after "${k.v}" (e.g. "${k.v} = 1")`);
    }
    const name = assignTarget(k.v);
    let e = parseExpr(s);
    if (o.v === '+=') e = { k: 'bin', op: '+', a: { k: 'var', name }, b: e };
    if (o.v === '-=') e = { k: 'bin', op: '-', a: { k: 'var', name }, b: e };
    code.push({ op: 'set', name, e, line });
    return;
  }
  if (k.t === 'kw') throw new ParseError(`"${k.v}" can't start a statement here`);
  throw new ParseError(`can't understand "${k.v}"`);
}

export function compileProgram(src) {
  const lines = String(src ?? '').split('\n');
  const code = [];
  const errors = [];
  const stack = []; // open blocks: { kind:'if'|'else'|'every'|'while', op, line, jmp?, start? }
  const ctx = { timers: 0 };
  const used = new Set();
  for (let li = 0; li < lines.length; li++) {
    const line = li + 1;
    try {
      const toks = tokenize(lines[li]);
      if (!toks.length) continue;
      for (const t of toks) if (t.t === 'id') used.add(t.v);
      const s = new TokStream(toks);
      const first = toks[0];
      if (first.t === 'kw' && first.v === 'if') {
        s.next();
        const rest = toks.slice(1);
        const thenIdx = rest.findIndex((t) => t.t === 'kw' && t.v === 'then');
        if (thenIdx < 0) throw new ParseError('"if" needs "then", e.g. "if in1 > 0.5 then out1 = 1"');
        const condS = new TokStream(rest.slice(0, thenIdx));
        if (condS.done()) throw new ParseError('"if" needs a condition');
        const cond = parseExpr(condS);
        if (!condS.done()) throw new ParseError(`unexpected "${condS.peek().v}" in condition`);
        const after = rest.slice(thenIdx + 1);
        const jf = { op: 'jf', e: cond, to: -1, line };
        code.push(jf);
        if (!after.length) { stack.push({ kind: 'if', op: jf, line }); continue; }
        // single-line form, maybe with else
        let depth = 0, elseIdx = -1;
        for (let i = 0; i < after.length; i++) {
          if (after[i].t === 'op' && after[i].v === '(') depth++;
          if (after[i].t === 'op' && after[i].v === ')') depth--;
          if (depth === 0 && after[i].t === 'kw' && after[i].v === 'else') { elseIdx = i; break; }
        }
        const thenS = new TokStream(elseIdx < 0 ? after : after.slice(0, elseIdx));
        const r1 = parseSimple(thenS, code, line, ctx);
        if (r1 || !thenS.done()) throw new ParseError(r1 ? 'use the block form for "every" inside "if"' : `unexpected "${thenS.peek().v}"`);
        if (elseIdx < 0) { jf.to = code.length; continue; }
        const jmp = { op: 'jmp', to: -1, line };
        code.push(jmp);
        jf.to = code.length;
        const elseS = new TokStream(after.slice(elseIdx + 1));
        if (elseS.done()) throw new ParseError('"else" needs a statement');
        const r2 = parseSimple(elseS, code, line, ctx);
        if (r2 || !elseS.done()) throw new ParseError(r2 ? 'use the block form for "every" inside "if"' : `unexpected "${elseS.peek().v}"`);
        jmp.to = code.length;
        continue;
      }
      if (first.t === 'kw' && first.v === 'else') {
        const top = stack[stack.length - 1];
        if (!top || top.kind !== 'if') throw new ParseError('"else" without a matching "if ... then"');
        if (toks.length > 1) throw new ParseError('put the else-statements on the next lines (or write "else if" as a nested if)');
        const jmp = { op: 'jmp', to: -1, line };
        code.push(jmp);
        top.op.to = code.length;
        top.kind = 'else'; top.op = jmp;
        continue;
      }
      if (first.t === 'kw' && first.v === 'end') {
        if (toks.length > 1) throw new ParseError('"end" should be alone on its line');
        const top = stack.pop();
        if (!top) throw new ParseError('"end" without a block to close');
        if (top.kind === 'while') { code.push({ op: 'jmp', to: top.start, line }); top.op.to = code.length; }
        else top.op.to = code.length;
        continue;
      }
      if (first.t === 'kw' && first.v === 'while') {
        s.next();
        if (s.done()) throw new ParseError('"while" needs a condition');
        const start = code.length;
        const cond = parseExpr(s);
        if (s.is('kw', 'then')) s.next();
        if (!s.done()) throw new ParseError('"while" starts a block: put the body on the next lines and finish with "end"');
        const jf = { op: 'jf', e: cond, to: -1, line };
        code.push(jf);
        stack.push({ kind: 'while', op: jf, start, line });
        continue;
      }
      const blk = parseSimple(s, code, line, ctx);
      if (blk) { stack.push({ kind: 'every', op: blk, line }); continue; }
      if (!s.done()) throw new ParseError(`unexpected "${s.peek().v}"`);
    } catch (e) {
      if (e instanceof ParseError) errors.push({ line, msg: e.message });
      else errors.push({ line, msg: 'could not read this line' });
    }
  }
  for (const b of stack) errors.push({ line: b.line, msg: `"${b.kind === 'else' ? 'if' : b.kind}" block is missing its "end"` });
  code.push({ op: 'end', line: lines.length });
  const writesOut = [...used].some((v) => /^out[1-4]$/.test(v));
  return { ok: errors.length === 0, errors, code, timers: ctx.timers, writesOut };
}

// ------------------------------------------------------------------ interpreter
export function createChipState() {
  return { vars: Object.create(null), pc: 0, waitUntil: 0, timers: [], outs: [0, 0, 0, 0], passes: 0, steps: 0, lastRun: -1 };
}

function evalE(e, st, ins, t) {
  switch (e.k) {
    case 'num': return e.v;
    case 'var': {
      const n = e.name;
      if (n.length === 3 && n[0] === 'i' && n[1] === 'n') { const i = n.charCodeAt(2) - 49; if (i >= 0 && i < 4) return ins[i]; }
      if (n.length === 4 && n[0] === 'o' && n.startsWith('out')) { const i = n.charCodeAt(3) - 49; if (i >= 0 && i < 4) return st.outs[i]; }
      if (n === 'time') return t;
      return st.vars[n] || 0;
    }
    case 'neg': return -evalE(e.a, st, ins, t);
    case 'not': return evalE(e.a, st, ins, t) ? 0 : 1;
    case 'call': {
      const a = e.args.map((x) => evalE(x, st, ins, t));
      const r = e.f(...a);
      return Number.isFinite(r) ? r : 0;
    }
    case 'bin': {
      if (e.op === 'and') return evalE(e.a, st, ins, t) && evalE(e.b, st, ins, t) ? 1 : 0;
      if (e.op === 'or') return evalE(e.a, st, ins, t) || evalE(e.b, st, ins, t) ? 1 : 0;
      const a = evalE(e.a, st, ins, t), b = evalE(e.b, st, ins, t);
      switch (e.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? 0 : a / b;
        case '%': return b === 0 ? 0 : ((a % b) + b) % b;
        case '>': return a > b ? 1 : 0;
        case '<': return a < b ? 1 : 0;
        case '>=': return a >= b ? 1 : 0;
        case '<=': return a <= b ? 1 : 0;
        case '==': return Math.abs(a - b) < 1e-9 ? 1 : 0;
        case '!=': return Math.abs(a - b) >= 1e-9 ? 1 : 0;
      }
    }
  }
  return 0;
}

function setVar(st, name, v) {
  if (!Number.isFinite(v)) v = 0;
  if (name.length === 4 && name.startsWith('out')) {
    const i = name.charCodeAt(3) - 49;
    if (i >= 0 && i < 4) { st.outs[i] = Math.max(0, Math.min(1, v)); return; }
  }
  st.vars[name] = v;
}

// Run the program at time t (seconds). ins: [4] numbers 0..1. Executes until a wait, or until
// the end of the program (one pass per call), or until the step budget runs out.
export function runChip(prog, st, t, ins, budget = 3000) {
  if (!prog || !prog.ok) return;
  st.lastRun = t;
  if (t < st.waitUntil) return;
  const code = prog.code;
  let pc = st.pc;
  if (pc >= code.length) pc = 0;
  while (budget-- > 0) {
    const ins_ = code[pc];
    st.steps++;
    switch (ins_.op) {
      case 'end': st.pc = 0; st.passes++; return;
      case 'set': setVar(st, ins_.name, evalE(ins_.e, st, ins, t)); pc++; break;
      case 'toggle': {
        const v = evalE({ k: 'var', name: ins_.name }, st, ins, t);
        setVar(st, ins_.name, v ? 0 : 1); pc++; break;
      }
      case 'wait': {
        const d = Math.max(0, evalE(ins_.e, st, ins, t));
        st.waitUntil = t + d - 1e-9;
        st.pc = pc + 1;
        return;
      }
      case 'jf': pc = evalE(ins_.e, st, ins, t) ? pc + 1 : ins_.to; break;
      case 'jmp': pc = ins_.to; break;
      case 'every': {
        const period = Math.max(0.001, evalE(ins_.e, st, ins, t));
        let last = st.timers[ins_.idx];
        if (last === undefined) { last = t; st.timers[ins_.idx] = t; } // first time seen: start the period now
        if (t - last >= period - 1e-9) {
          st.timers[ins_.idx] = (t - last > 2 * period) ? t : last + period;
          pc++;
        } else pc = ins_.to;
        break;
      }
      default: pc++;
    }
  }
  st.pc = pc; // budget exhausted: carry on from here next tick
}
