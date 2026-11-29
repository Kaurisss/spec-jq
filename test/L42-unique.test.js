// L42-unique: unique and unique_by(f) sort, then keep the first of each run of equal keys.

import { test } from 'node:test';
import assert from 'node:assert';
import { jq } from '../src/index.js';

const run = (filter, input) => [...jq(filter, input)];
const fails = (filter, input, value) => assert.throws(() => run(filter, input), (e) => e.name === 'JqError' && e.value === value);

test('unique sorts and drops the repeats', () => {
  assert.deepEqual(run('unique', [1, 2, 5, 3, 5, 3, 1, 3]), [[1, 2, 3, 5]]);
  assert.deepEqual(run('unique', []), [[]]);
  assert.deepEqual(run('unique', [3, 3, 3]), [[3]]);
  assert.deepEqual(run('unique', ['b', 'a', 'b']), [['a', 'b']]);
  assert.deepEqual(run('unique', [{ a: 1 }, { a: 1 }, { a: 2 }]), [[{ a: 1 }, { a: 2 }]]);
  assert.deepEqual(run('unique', [[2], [1], [2], [1, 2]]), [[[1], [1, 2], [2]]]);
  assert.deepEqual(run('unique', [0, -0]), [[0]]);
  assert.deepEqual(run('unique', [null, false, 0, '', [], {}, null]), [[null, false, 0, '', [], {}]]);
});

test('unique_by keys on every output of f and keeps the first of each run', () => {
  assert.deepEqual(run('unique_by(.a)', [{ a: 1 }, { a: 1 }, { a: 2 }]), [[{ a: 1 }, { a: 2 }]]);
  assert.deepEqual(
    run('unique_by(.a)', [{ a: 1, v: 'x' }, { a: 1, v: 'y' }, { a: 2, v: 'z' }]),
    [[{ a: 1, v: 'x' }, { a: 2, v: 'z' }]],
  );
  assert.deepEqual(
    run('unique_by(.a, .b)', [{ a: 1, b: 2 }, { a: 1, b: 2 }, { a: 1, b: 3 }]),
    [[{ a: 1, b: 2 }, { a: 1, b: 3 }]],
  );
  assert.deepEqual(run('unique_by(empty)', [3, 1, 2]), [[3]]);
  assert.deepEqual(run('unique_by(.)', []), [[]]);
  assert.deepEqual(run('unique_by(.[0])', [[1, 'a'], [2, 'b'], [1, 'c']]), [[[1, 'a'], [2, 'b']]]);
});

test('errors, and the non-array cases', () => {
  fails('unique', 1, 'number (1) cannot be sorted, as it is not an array');
  fails('unique', 'x', 'string ("x") cannot be sorted, as it is not an array');
  fails('unique', {}, 'object ({}) cannot be sorted, as it is not an array');
  fails('unique', null, 'null (null) cannot be sorted, as it is not an array');
  fails('unique_by(.)', 1, 'Cannot iterate over number (1)');
  fails('unique_by(.)', 's', 'Cannot iterate over string ("s")');
  fails('unique_by(.)', { a: 1 }, 'object ({"a":1}) and array ([[1]]) cannot be sorted, as they are not both arrays');
  fails('unique_by(.a)', [1], 'Cannot index number with string ("a")');
});
