// L41-group-by (claim group G03-sorting): the builtin group_by(f). Its row is in DESIGN.md "Leaves". jq defines
// group_by through _group_by_impl over map([f]) (src/builtin.jq, src/builtin.c and src/jv_aux.c at tag jq-1.8.2):
// f's outputs, all of them, are the key; the input is sorted by key, stably, and then the runs of equal keys
// (jq's equality, which is equals here) become the groups, in key order. An empty input gives []. A non-array
// fails with jq's message; on an object f first runs over the object's values, then the sort step fails because
// the input is no array.

import { evaluate } from '../core/eval.js';
import { JqError } from '../core/errors.js';
import { dumpTrunc } from '../core/dump.js';
import { typeError2 } from '../core/messages.js';
import { defineBuiltin } from '../core/registry.js';
import { isObject, typeOf } from '../core/value.js';
import { compare, equals } from '../eval/compare.js';

function* groupBy(input, args, _env) {
  const filter = args[0];
  const values = [];
  if (Array.isArray(input)) values.push(...input);
  else if (isObject(input)) for (const key of Object.keys(input)) values.push(input[key]);
  else throw new JqError(`Cannot iterate over ${typeOf(input)} (${dumpTrunc(input)})`);
  const keys = [];
  for (const value of values) keys.push([...evaluate(filter.node, value, filter.env)]);
  if (!Array.isArray(input)) throw typeError2(input, keys, 'cannot be sorted, as they are not both arrays');
  const pairs = values.map((value, index) => ({ value, key: keys[index], index }));
  pairs.sort((a, b) => compare(a.key, b.key) || a.index - b.index);
  const groups = [];
  let current = null;
  for (const pair of pairs) {
    if (current !== null && equals(current[0], pair.key)) current[1].push(pair.value);
    else {
      current = [pair.key, [pair.value]];
      groups.push(current[1]);
    }
  }
  yield groups;
}

defineBuiltin({ name: 'group_by', arity: 1, gen: groupBy });
