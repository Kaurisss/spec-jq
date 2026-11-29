// L20-map-select: map(f), select(f) and the type selectors, checked against jq 1.8.2's own answers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jq } from '../src/index.js';

const run = (filter, input) => [...jq(filter, input)];
// The implementation builds objects with a null prototype, so compare those cases as JSON.
const runJ = (filter, input) => JSON.parse(JSON.stringify(run(filter, input)));
const fails = (filter, input, value) => assert.throws(() => run(filter, input), (e) => e.name === 'JqError' && e.value === value);

test('map collects every element output of f, in order', () => {
  assert.deepEqual(run('map(.+1)', [1, 2, 3]), [[2, 3, 4]]);
  assert.deepEqual(run('map(.+1)', { a: 1, b: 2 }), [[2, 3]]);
  assert.deepEqual(run('map(.)', []), [[]]);
  assert.deepEqual(run('map(.)', {}), [[]]);
  assert.deepEqual(run('map(., .)', [1, 2]), [[1, 1, 2, 2]]);
  assert.deepEqual(run('map(empty)', [1, 2]), [[]]);
  assert.deepEqual(run('map(.a)', [{ a: 1 }, { a: 2 }]), [[1, 2]]);
  assert.deepEqual(run('map(select(. > 1))', [1, 2, 3]), [[2, 3]]);
});

test('map errors exactly where .[] does', () => {
  fails('map(.)', null, 'Cannot iterate over null (null)');
  fails('map(.)', 1, 'Cannot iterate over number (1)');
  fails('map(.)', 'x', 'Cannot iterate over string ("x")');
  fails('map(.)', true, 'Cannot iterate over boolean (true)');
});

test('select passes the input once per truthy output of f', () => {
  assert.deepEqual(run('select(. > 3)', 5), [5]);
  assert.deepEqual(run('select(. > 10)', 5), []);
  assert.deepEqual(run('select(., .)', 1), [1, 1]);
  assert.deepEqual(run('select(empty)', 5), []);
  assert.deepEqual(run('select(false, true)', 7), [7]);
  assert.deepEqual(run('select(false)', false), []);
  assert.deepEqual(run('select(.)', null), []);
  assert.deepEqual(run('.[] | select(type == "number")', [1, 'a', 2]), [1, 2]);
});

test('the type selectors pass the input through or output nothing', () => {
  assert.deepEqual(run('arrays', [1]), [[1]]);
  assert.deepEqual(run('arrays', {}), []);
  assert.deepEqual(runJ('objects', {}), [{}]);
  assert.deepEqual(run('objects', []), []);
  assert.deepEqual(runJ('iterables', {}), [{}]);
  assert.deepEqual(run('iterables', [1]), [[1]]);
  assert.deepEqual(run('iterables', 5), []);
  assert.deepEqual(run('booleans', true), [true]);
  assert.deepEqual(run('booleans', 1), []);
  assert.deepEqual(run('numbers', 5), [5]);
  assert.deepEqual(run('numbers', 'a'), []);
  assert.deepEqual(run('strings', 'a'), ['a']);
  assert.deepEqual(run('strings', 5), []);
  assert.deepEqual(run('nulls', null), [null]);
  assert.deepEqual(run('nulls', 0), []);
  assert.deepEqual(run('values', null), []);
  assert.deepEqual(run('values', 0), [0]);
  assert.deepEqual(run('scalars', null), [null]);
  assert.deepEqual(run('scalars', 's'), ['s']);
  assert.deepEqual(run('scalars', []), []);
  assert.deepEqual(run('scalars', {}), []);
});
