// L43-min-max: min, max, min_by(f) and max_by(f); an empty array gives null, min keeps the first smallest and max
// the last largest.

import { test } from 'node:test';
import assert from 'node:assert';
import { jq } from '../src/index.js';

const run = (filter, input) => [...jq(filter, input)];
const fails = (filter, input, value) => assert.throws(() => run(filter, input), (e) => e.name === 'JqError' && e.value === value);

test('min and max over every kind', () => {
  assert.deepEqual(run('min', [5, 3, 9, 1]), [1]);
  assert.deepEqual(run('max', [5, 3, 9, 1]), [9]);
  assert.deepEqual(run('min', []), [null]);
  assert.deepEqual(run('max', []), [null]);
  assert.deepEqual(run('min', [null]), [null]);
  assert.deepEqual(run('min', [null, 1]), [null]);
  assert.deepEqual(run('max', [null, 1]), [1]);
  assert.deepEqual(run('max', [null, false, 0, '', [], {}]), [{}]);
  assert.deepEqual(run('min', [[2], [1]]), [[1]]);
  assert.deepEqual(run('max', [{ a: 1 }, { a: 2 }]), [{ a: 2 }]);
  assert.deepEqual(run('min', ['b', 'a', 'c']), ['a']);
  assert.deepEqual(run('min', [Infinity, 1]), [1]);
  assert.deepEqual(run('max', [Infinity, 1]), [Infinity]);
});

test('min_by and max_by key on every output of f', () => {
  assert.deepEqual(run('min_by(.[1])', [[4, 2], [3, 1], [2, 4], [1, 3]]), [[3, 1]]);
  assert.deepEqual(run('max_by(.[1])', [[4, 2], [3, 1], [2, 4], [1, 3]]), [[2, 4]]);
  assert.deepEqual(run('min_by(.[0], .[1])', [[2, 9], [1, 8], [1, 7]]), [[1, 7]]);
  assert.deepEqual(run('max_by(.[0], .[1])', [[2, 9], [1, 8], [1, 7]]), [[2, 9]]);
  assert.deepEqual(run('min_by(.)', []), [null]);
  assert.deepEqual(run('max_by(.)', []), [null]);
  assert.deepEqual(run('min_by(empty)', [3, 1]), [3]);
  assert.deepEqual(run('max_by(empty)', [3, 1]), [1]);
  assert.deepEqual(run('min_by(.k)', [{ k: 1, v: 'a' }, { k: 1, v: 'b' }]), [{ k: 1, v: 'a' }]);
  assert.deepEqual(run('max_by(.k)', [{ k: 1, v: 'a' }, { k: 1, v: 'b' }]), [{ k: 1, v: 'b' }]);
  assert.deepEqual(run('max_by(.[1])', [[1, 2], [2, 2], [3, 1]]), [[2, 2]]);
});

test('errors, and the non-array cases', () => {
  fails('min', 1, 'number (1) and number (1) cannot be iterated over');
  fails('max', 'a', 'string ("a") and string ("a") cannot be iterated over');
  fails('min', {}, 'object ({}) and object ({}) cannot be iterated over');
  fails('max', null, 'null (null) and null (null) cannot be iterated over');
  fails('min_by(.)', 1, 'Cannot iterate over number (1)');
  fails('max_by(.)', null, 'Cannot iterate over null (null)');
  fails('min_by(.)', { a: 1 }, 'object ({"a":1}) and array ([[1]]) cannot be iterated over');
  fails('max_by(.)', { a: 1 }, 'object ({"a":1}) and array ([[1]]) cannot be iterated over');
  fails('min_by(.a)', [1], 'Cannot index number with string ("a")');
  fails('max_by(.a)', [1], 'Cannot index number with string ("a")');
});
