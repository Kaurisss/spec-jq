// L40-sort: sort and sort_by(f), stable, by jq's total order; sort_by keys on every output of f.

import { test } from 'node:test';
import assert from 'node:assert';
import { jq } from '../src/index.js';

const run = (filter, input) => [...jq(filter, input)];
const fails = (filter, input, value) => assert.throws(() => run(filter, input), (e) => e.name === 'JqError' && e.value === value);

test('sorts every kind in jq order', () => {
  assert.deepEqual(run('sort', [3, 1, 2]), [[1, 2, 3]]);
  assert.deepEqual(run('sort', []), [[]]);
  assert.deepEqual(run('sort', [1]), [[1]]);
  assert.deepEqual(run('sort', [1, 2, 5, 3, 5, 3, 1, 3]), [[1, 1, 2, 3, 3, 3, 5, 5]]);
  assert.deepEqual(
    run('sort', [42, [2, 5, 3, 11], 10, { a: 42, b: 2 }, { a: 42 }, true, 2, [2, 6], 'hello', null, [2, 5, 6], { a: [], b: 1 }, 'abc', 'ab', [3, 10], {}, false, 'abcd', null]),
    [[null, null, false, true, 2, 10, 42, 'ab', 'abc', 'abcd', 'hello', [2, 5, 3, 11], [2, 5, 6], [2, 6], [3, 10], {}, { a: 42 }, { a: 42, b: 2 }, { a: [], b: 1 }]],
  );
  assert.deepEqual(run('sort', ['é', 'e', '😀', 'a']), [['a', 'e', 'é', '😀']]);
  assert.deepEqual(run('sort', [[1, 2], [1], [2], []]), [[[], [1], [1, 2], [2]]]);
  assert.deepEqual(run('sort', [{ b: 1 }, { a: 2 }, { a: 1 }]), [[{ a: 1 }, { a: 2 }, { b: 1 }]]);
  assert.deepEqual(run('sort', [Infinity, 1, -Infinity]), [[-Infinity, 1, Infinity]]);
  assert.deepEqual(run('sort', [null, false, 0, '', [], {}]), [[null, false, 0, '', [], {}]]);
});

test('sort_by keys on every output of f, stably', () => {
  assert.deepEqual(run('sort_by(.a)', [{ a: 2 }, { a: 1 }]), [[{ a: 1 }, { a: 2 }]]);
  assert.deepEqual(
    run('sort_by(.a, .b)', [{ a: 2, b: 1 }, { a: 1, b: 2 }, { a: 1, b: 1 }]),
    [[{ a: 1, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 1 }]],
  );
  assert.deepEqual(
    run('sort_by(.k)', [{ k: 1, v: 'a' }, { k: 1, v: 'b' }, { k: 0, v: 'c' }]),
    [[{ k: 0, v: 'c' }, { k: 1, v: 'a' }, { k: 1, v: 'b' }]],
  );
  assert.deepEqual(run('sort_by(empty)', [3, 1, 2]), [[3, 1, 2]]);
  assert.deepEqual(run('sort_by(if . > 1 then . else empty end)', [1, 2, 3]), [[1, 2, 3]]);
  assert.deepEqual(run('sort_by(.)', [[2], [1, 9], [1]]), [[[1], [1, 9], [2]]]);
  assert.deepEqual(run('sort_by(.a + .b)', [{ a: 1, b: 2 }, { a: 3, b: 0 }]), [[{ a: 1, b: 2 }, { a: 3, b: 0 }]]);
  assert.deepEqual(run('sort_by(.)', []), [[]]);
});

test('errors, and the non-array cases', () => {
  fails('sort', 1, 'number (1) cannot be sorted, as it is not an array');
  fails('sort', 'x', 'string ("x") cannot be sorted, as it is not an array');
  fails('sort', {}, 'object ({}) cannot be sorted, as it is not an array');
  fails('sort', null, 'null (null) cannot be sorted, as it is not an array');
  fails('sort', true, 'boolean (true) cannot be sorted, as it is not an array');
  fails('sort', 'abcdefghijklmnopqrstuvwxyz0123456789', 'string ("abcdefghijklmnopqrstuvwx...") cannot be sorted, as it is not an array');
  fails('sort_by(.)', 1, 'Cannot iterate over number (1)');
  fails('sort_by(.)', 's', 'Cannot iterate over string ("s")');
  fails('sort_by(.)', null, 'Cannot iterate over null (null)');
  fails('sort_by(.)', { a: 1, b: 2 }, 'object ({"a":1,"b":2}) and array ([[1],[2]]) cannot be sorted, as they are not both arrays');
  fails('sort_by(.a)', [1], 'Cannot index number with string ("a")');
});
