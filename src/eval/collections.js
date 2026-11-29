// L08-collections: array and object constructors.
import { JqError } from '../core/errors.js';
import { evaluate } from '../core/eval.js';
import { describe } from '../core/messages.js';
import { defineNode, defineSyntax, syntaxOf } from '../core/registry.js';
import { BINDING_POWER } from '../core/syntax.js';
import { objectOf } from '../core/value.js';
import { indexValue } from './access.js';
import { constantValue } from './collections/constant.js';

function parseArray(p) {
  const body = p.at(']') ? null : p.parseQuery();
  p.expect(']');
  return { kind: 'ArrayCons', body };
}

// An unparenthesized object value accepts pipes, but stops before a comma or an "as".
function parseValue(p) {
  const left = p.parseExpr(BINDING_POWER.as.bp);
  return p.accept('|') ? { kind: 'Pipe', left, right: parseValue(p) } : left;
}

function literal(value) {
  return { kind: 'Literal', value };
}

function fieldKey(p, token) {
  if (token.type === 'ident' || token.type === 'keyword') return literal(token.value);
  if (token.type === 'string' || (token.type === 'format' && p.at('string'))) {
    return syntaxOf('prefix', token.type)(p, token);
  }
  p.fail('expected an object key');
}

function parseEntry(p) {
  if (p.accept('(')) {
    const key = p.parseQuery();
    p.expect(')');
    p.expect(':');
    const folded = constantValue(key);
    if (folded !== undefined && typeof folded !== 'string') p.fail(`Cannot use ${describe(folded)} as object key`);
    return { key, value: parseValue(p) };
  }
  const token = p.next();
  if (token.type === 'binding') {
    const variable = syntaxOf('prefix', 'binding')(p, token);
    return p.accept(':') ? { key: variable, value: parseValue(p) } : { key: literal(token.value), value: variable };
  }
  if (token.type === 'keyword' && token.value === '$__loc__') {
    return { key: literal('__loc__'), value: literal({ __proto__: null, file: '<top-level>', line: token.line }) };
  }
  const key = fieldKey(p, token);
  const value = p.accept(':') ? parseValue(p) : { kind: 'Index', target: { kind: 'Identity' }, key };
  return { key, value };
}

function parseObject(p) {
  const entries = [];
  while (!p.at('}')) {
    entries.push(parseEntry(p));
    if (!p.accept(',')) break;
  }
  p.expect('}');
  return { kind: 'ObjectCons', entries };
}

function* entryPairs(entry, input, env) {
  for (const key of evaluate(entry.key, input, env)) {
    // A shorthand's Index shares its key node with the entry. Look up this particular
    // output of the key, including when an interpolation produces several strings.
    const shorthand = entry.value.kind === 'Index' && entry.value.key === entry.key;
    const values = shorthand ? [indexValue(input, key)] : evaluate(entry.value, input, env);
    for (const value of values) {
      if (typeof key !== 'string') throw new JqError(`Cannot use ${describe(key)} as object key`);
      yield [key, value];
    }
  }
}

function* evaluateObject({ entries }, input, env) {
  // One iterator per open entry. Later entries vary fastest and each output
  // gets its own object, even when duplicate keys hide an earlier choice.
  const iterators = [];
  const pairs = [];
  let depth = 0;
  try {
    while (depth >= 0) {
      if (depth === entries.length) {
        yield objectOf(pairs);
        depth -= 1;
        continue;
      }
      const it = iterators[depth] ??= entryPairs(entries[depth], input, env);
      const step = it.next();
      if (step.done) {
        iterators.pop();
        depth -= 1;
      } else {
        pairs[depth] = step.value;
        depth += 1;
      }
    }
  } finally {
    for (const it of iterators.reverse()) it.return();
  }
}

defineSyntax('prefix', '[', parseArray);
defineSyntax('prefix', '{', parseObject);
defineNode('ArrayCons', function* ({ body }, input, env) {
  yield body === null ? [] : Array.from(evaluate(body, input, env));
});
defineNode('ObjectCons', evaluateObject);
