import { AppError } from '../utils/http.js';

// A tiny safe math parser. It only understands numbers and + - * / ^ % ( ).
// eval() and new Function() are never used.
function tokenize(input) {
  const source = String(input).replace(/×/g, '*').replace(/÷/g, '/').replace(/,(?=\d{3}\b)/g, '');
  const pattern = /\s*(\d+(?:\.\d+)?|\.\d+|[-+*/^%()])\s*/y;
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    pattern.lastIndex = index;
    const match = pattern.exec(source);
    if (!match) throw new AppError(`Invalid character in expression: "${source[index]}"`, 400);
    tokens.push(match[1]);
    index = pattern.lastIndex;
  }
  return tokens;
}

export function evaluate(expression) {
  if (typeof expression !== 'string' || !expression.trim()) throw new AppError('Expression is empty.', 400);
  if (expression.length > 200) throw new AppError('Expression is too long.', 400);

  const tokens = tokenize(expression);
  let position = 0;
  const peek = () => tokens[position];
  const next = () => tokens[position++];

  // expression = term { (+|-) term }
  function parseExpression() {
    let value = parseTerm().value;
    while (peek() === '+' || peek() === '-') {
      const operator = next();
      const term = parseTerm();
      // "200 + 10%" means 200 plus 10% of 200
      const amount = term.isPercent ? value * term.value : term.value;
      value = operator === '+' ? value + amount : value - amount;
    }
    return value;
  }

  // term = unary { (*|/) unary }
  function parseTerm() {
    let result = parseUnary();
    while (peek() === '*' || peek() === '/') {
      const operator = next();
      const right = parseUnary().value;
      if (operator === '/' && right === 0) throw new AppError('Cannot divide by zero.', 400);
      result = { value: operator === '*' ? result.value * right : result.value / right, isPercent: false };
    }
    return result;
  }

  function parseUnary() {
    if (peek() === '-' || peek() === '+') {
      const sign = next() === '-' ? -1 : 1;
      const inner = parseUnary();
      return { ...inner, value: sign * inner.value };
    }
    return parsePower();
  }

  function parsePower() {
    let result = parsePostfix();
    if (peek() === '^') {
      next();
      result = { value: result.value ** parseUnary().value, isPercent: false };
    }
    return result;
  }

  function parsePostfix() {
    let value = parsePrimary();
    let isPercent = false;
    if (peek() === '%') {
      next();
      value /= 100;
      isPercent = true;
    }
    return { value, isPercent };
  }

  function parsePrimary() {
    const token = next();
    if (token === '(') {
      const value = parseExpression();
      if (next() !== ')') throw new AppError('Missing closing bracket.', 400);
      return value;
    }
    const number = Number(token);
    if (token === undefined || Number.isNaN(number)) throw new AppError('The expression is incomplete or invalid.', 400);
    return number;
  }

  const result = parseExpression();
  if (position !== tokens.length) throw new AppError('The expression is invalid.', 400);
  if (!Number.isFinite(result)) throw new AppError('The result is too large to calculate.', 400);
  return Number(result.toPrecision(12));
}

const format = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 10 });

export default {
  name: 'calculator',
  label: 'Calculator',
  icon: 'Calculator',
  description: 'Safe arithmetic: add, subtract, multiply, divide, powers and percentages.',
  parameters: '{"expression": "math using only numbers and + - * / ^ % ( ). Write 15% of 200 as 15% * 200"}',
  provider: () => 'Built-in parser',
  validate: ({ expression } = {}) => {
    if (typeof expression !== 'string' || !expression.trim()) throw new AppError('No math expression was found.', 400);
    return { expression: expression.trim() };
  },
  execute: async ({ expression }) => ({ expression, result: evaluate(expression), source: 'Built-in parser' }),
  describe: ({ expression, result }) =>
    `${expression.replace(/\*/g, '×').replace(/\//g, '÷')} = ${format(result)}`,
};
