// L43-min-max (claim group G03-sorting): the builtins min, max, min_by(f) and max_by(f). Its row is in DESIGN.md
// "Leaves". jq's minmax_by (src/builtin.c at tag jq-1.8.2) walks the input once: min keeps the first smallest, max
// the last largest, comparing by jq's total order; min_by and max_by compare f's outputs, all of them, as the key
// (src/builtin.jq defines them through _min_by_impl/_max_by_impl over map([f])). An empty array gives null. A
// non-array fails with jq's message; a _by on an object first runs f over the object's values, then fails because
// the input is no array.

import { evaluate } from '../core/eval.js';
import { JqError } from '../core/errors.js';
import { dumpTrunc } from '../core/dump.js';
import { typeError2 } from '../core/messages.js';
import { defineBuiltin } from '../core/registry.js';
import { isObject, typeOf } from '../core/value.js';
import { compare } from '../eval/compare.js';

/** The smallest (`takeMin`) or largest element of `values` by `keys[i]`; the first smallest, the last largest. */
function extreme(values, keys, takeMin) {
  let best = 0;
  for (let i = 1; i < values.length; i += 1) {
    const cmp = compare(keys[i], keys[best]);
    if (takeMin ? cmp < 0 : cmp >= 0) best = i;
  }
  return values[best];
}

function min(input) {
  if (!Array.isArray(input)) throw typeError2(input, input, 'cannot be iterated over');
  return input.length === 0 ? null : extreme(input, input, true);
}

function max(input) {
  if (!Array.isArray(input)) throw typeError2(input, input, 'cannot be iterated over');
  return input.length === 0 ? null : extreme(input, input, false);
}

function* extremeBy(input, args, env, takeMin) {
  const filter = args[0];
  const walkable = Array.isArray(input) || isObject(input);
  if (!walkable) throw new JqError(`Cannot iterate over ${typeOf(input)} (${dumpTrunc(input)})`);
  const values = Array.isArray(input) ? input : Object.values(input);
  const keys = values.map((value) => [...evaluate(filter.node, value, filter.env)]);
  if (!Array.isArray(input)) throw typeError2(input, keys, 'cannot be iterated over');
  yield values.length === 0 ? null : extreme(values, keys, takeMin);
}

defineBuiltin({ name: 'min', arity: 0, fn: min });
defineBuiltin({ name: 'max', arity: 0, fn: max });
defineBuiltin({ name: 'min_by', arity: 1, gen: (input, args, env) => extremeBy(input, args, env, true) });
defineBuiltin({ name: 'max_by', arity: 1, gen: (input, args, env) => extremeBy(input, args, env, false) });
