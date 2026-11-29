// L41-group-by: group_by(f) sorts by the key, then groups the runs of equal keys.

import { test } from 'node:test';
import assert from 'node:assert';
import { jq } from '../src/index.js';

const run = (filter, input) => [...jq(filter, input)];
const fails = (filter, input, value) => assert.throws(() => run(filter, input), (e) => e.name === 'JqError' && e.value === value);

test('groups the runs of equal keys, after sorting by the key', () => {
  assert.deepEqual(run('group_by(.)', [1, 2, 1, 3, 2]), [[[1, 1], [2, 2], [3]]]);
  assert.deepEqual(run('group_by(.b)', [{ b: 2 }, { b: 1 }, { b: 2 }]), [[[{ b: 1 }], [{ b: 2 }, { b: 2 }]]]);
  assert.deepEqual(
    run('group_by(.[0])', [[1, 'a'], [1, 'b'], [2, 'c'], [1, 'd']]),
    [[[[1, 'a'], [1, 'b'], [1, 'd']], [[2, 'c']]]],
  );
  assert.deepEqual(
    run('group_by(.a, .b)', [{ a: 1, b: 2 }, { a: 1, b: 3 }, { a: 1, b: 2 }]),
    [[[{ a: 1, b: 2 }, { a: 1, b: 2 }], [{ a: 1, b: 3 }]]],
  );
  assert.deepEqual(run('group_by(empty)', [1, 2]), [[[1, 2]]]);
  assert.deepEqual(run('group_by(.)', []), [[]]);
  assert.deepEqual(
    run('group_by(.a + .b - .c == 2)', [{ a: 1, b: 4, c: 14 }, { a: 4, b: 1, c: 3 }, { a: 1, b: 4, c: 3 }, { a: 0, b: 2, c: 43 }]),
    [[[{ a: 1, b: 4, c: 14 }, { a: 0, b: 2, c: 43 }], [{ a: 4, b: 1, c: 3 }, { a: 1, b: 4, c: 3 }]]],
  );
  assert.deepEqual(run('group_by(.)', [[1], [1], [2]]), [[[[1], [1]], [[2]]]]);
  assert.deepEqual(run('group_by(.)', ['b', 'a', 'b']), [[['a'], ['b', 'b']]]);
});

test('errors, and the non-array cases', () => {
  fails('group_by(.)', 1, 'Cannot iterate over number (1)');
  fails('group_by(.)', 's', 'Cannot iterate over string ("s")');
  fails('group_by(.)', null, 'Cannot iterate over null (null)');
  fails('group_by(.)', { a: 1, b: 2 }, 'object ({"a":1,"b":2}) and array ([[1],[2]]) cannot be sorted, as they are not both arrays');
  fails('group_by(.a)', [1], 'Cannot index number with string ("a")');
});
