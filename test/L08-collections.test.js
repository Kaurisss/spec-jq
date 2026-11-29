import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../src/compile.js';
import { jq, JqCompileError, JqError } from '../src/index.js';

function outputs(filter, input = null) {
  return JSON.parse(JSON.stringify([...jq(filter, input)]));
}

function runtime(message) {
  return (error) => error instanceof JqError && error.value === message;
}

test('arrays collect one full stream per input, including an empty stream', () => {
  assert.deepEqual(outputs('(1, {a:2}) | [.a?]'), [[], [2]]);
  assert.deepEqual(outputs('[1, (2,3), [4,5], [], {}]'), [[1, 2, 3, [4, 5], [], {}]]);
  const it = jq('0, [1, (2 | .bad)]', null);
  assert.equal(it.next().value, 0);
  assert.throws(() => it.next(), runtime('Cannot index number with string ("bad")'));
});

test('the parser keeps constructor and shorthand nodes available to other leaves', () => {
  const key = { kind: 'Literal', value: 'a' };
  assert.deepEqual(compile('[{a}, {}]'), {
    kind: 'ArrayCons',
    body: {
      kind: 'Comma',
      left: { kind: 'ObjectCons', entries: [{ key, value: { kind: 'Index', target: { kind: 'Identity' }, key } }] },
      right: { kind: 'ObjectCons', entries: [] },
    },
  });
  assert.deepEqual(compile('[]'), { kind: 'ArrayCons', body: null });
});

test('keyword, qualified, quoted and variable keys each select their own value', () => {
  const input = { if: 'yes', 'm::id': 17, 'two words': 'here', name: 'input' };
  const f = '"output" as $name | {if, m::id, "two words", $name, $name: .name, ($name): 42,}';
  assert.deepEqual(outputs(f, input), [{ if: 'yes', 'm::id': 17, 'two words': 'here', name: 'output', output: 42 }]);
  assert.deepEqual(outputs('1 as $if | {$if}'), [{ if: 1 }]);
  assert.throws(() => jq('0, {$unbound}', null), JqCompileError);
  assert.throws(() => jq('{$unbound: .}', null), JqCompileError);
});

test('an interpolated shorthand looks up exactly the string just generated', () => {
  const input = { a1: 'I', a2: 'II', b1: 'III', b2: 'IV' };
  assert.deepEqual(outputs('{"\\("a","b")\\(1,2)"}', input), [{ a1: 'I' }, { b1: 'III' }, { a2: 'II' }, { b2: 'IV' }]);
  assert.deepEqual(outputs('{"\\("x","x")"}', {}), [{ x: null }, { x: null }]);
});

test('keys, values and subsequent entries form an ordered product on the original input', () => {
  const filter = '{(.x,.y): (.a,.b), tail: (.b,.a)}';
  assert.deepEqual(outputs(filter, { x: 'l', y: 'r', a: 1, b: 2 }), [
    { l: 1, tail: 2 }, { l: 1, tail: 1 }, { l: 2, tail: 2 }, { l: 2, tail: 1 },
    { r: 1, tail: 2 }, { r: 1, tail: 1 }, { r: 2, tail: 2 }, { r: 2, tail: 1 },
  ]);
  assert.deepEqual(outputs('{a:(1,2), a:3}'), [{ a: 3 }, { a: 3 }]);
});

test('objects have null prototypes, retain insertion order and remain independent across backtracking', () => {
  const [first, second] = jq('{__proto__: 0, constructor: 1, z: 2, __proto__: (3,4)}', null);
  assert.equal(Object.getPrototypeOf(first), null);
  assert.equal(Object.getPrototypeOf(second), null);
  assert.deepEqual(Object.keys(first), ['__proto__', 'constructor', 'z']);
  assert.equal(first['__proto__'], 3);
  assert.equal(second['__proto__'], 4);
  assert.equal(first.constructor, 1);
  assert.notEqual(first, second);
});

test('an invalid key is checked after its value produces an output and before the next entry', () => {
  assert.deepEqual(outputs('{(.):.missing?, later: .bad}', 1), []);
  assert.throws(() => outputs('{(.):.bad}', 1), runtime('Cannot index number with string ("bad")'));
  assert.throws(() => outputs('{(.):4, later:.bad}', 1), runtime('Cannot use number (1) as object key'));
  assert.throws(() => outputs('{(.early): .late?}', 1), runtime('Cannot index number with string ("early")'));
});

test('an object stream can be stopped before a later error', () => {
  const f = '{("ok", .): (1,2)}';
  const it = jq(f, null);
  assert.equal(it.next().value.ok, 1);
  assert.equal(it.next().value.ok, 2);
  assert.throws(() => it.next(), runtime('Cannot use null (null) as object key'));
  const prefix = jq(f, null);
  assert.equal(prefix.next().value.ok, 1);
  assert.equal(prefix.return().done, true);
});

test('object key checks distinguish folded constants from filters with the same output', () => {
  for (const key of ['1', '. | (1 | .)', '[]', '[1,2,3]', '[(1,2) | .]', '{a: 2}', '{"a":[]}']) {
    assert.throws(() => jq('0, {(' + key + '): .}', null), JqCompileError, key);
  }
  for (const [key, description] of [
    ['1 | 1', 'number (1)'], ['[1,(2,3)]', 'array ([1,2,3])'], ['{a:.}', 'object ({"a":null})'],
  ]) {
    const it = jq('0, {(' + key + '): .}', null);
    assert.equal(it.next().value, 0);
    assert.throws(() => it.next(), runtime('Cannot use ' + description + ' as object key'));
  }
});

test('object values admit pipes and grouped queries, and suffixes apply to the complete constructor', () => {
  assert.deepEqual(outputs('{a:.x | .y, b:(3 as $z | $z),}.a[1]', { x: { y: [0, 17] } }), [17]);
  assert.deepEqual(outputs('[{x:9}].[0]."x"'), [9]);
  for (const f of ['{.a}', '{("a")}', '{("a").x:1}', '{a: . as $x | $x}', '{1:2}', '{,}', '{a,,}', '[1,]']) {
    assert.throws(() => jq(f, null), JqCompileError, f);
  }
});
