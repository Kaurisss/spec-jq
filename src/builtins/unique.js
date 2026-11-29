// L42-unique (claim group G03-sorting): the builtins unique and unique_by(f). Its row is in DESIGN.md "Leaves". jq
// sorts and then drops each element whose key equals the previous kept key (src/jv_aux.c jv_unique at tag jq-1.8.2):
// unique sorts by the elements themselves, unique_by by f's outputs, all of them, as the key (src/builtin.jq
// defines unique_by through _unique_by_impl over map([f])). The first of each run of equal keys is kept. A
// non-array fails with jq's message; a _by on an object first runs f over the object's values, then fails because
// the input is no array.

import { evaluate } from '../core/eval.js';
import { JqError } from '../core/errors.js';
import { dumpTrunc } from '../core/dump.js';
import { typeError, typeError2 } from '../core/messages.js';
import { defineBuiltin } from '../core/registry.js';
import { isObject, typeOf } from '../core/value.js';
import { compare, equals } from '../eval/compare.js';

/** `values` sorted by `keys`, keeping the first of each run of equal keys, in key order. */
function sortedUnique(values, keys) {
  const pairs = values.map((value, index) => [keys[index], value, index]);
  pairs.sort((a, b) => compare(a[0], b[0]) || a[2] - b[2]);
  const out = [];
  let kept;
  let haveKept = false;
  for (const [key, value] of pairs) {
    if (!haveKept || !equals(kept, key)) {
      kept = key;
      haveKept = true;
      out.push(value);
    }
  }
  return out;
}

function unique(input) {
  if (!Array.isArray(input)) throw typeError(input, 'cannot be sorted, as it is not an array');
  return sortedUnique(input, input);
}

function* uniqueBy(input, args, _env) {
  const filter = args[0];
  if (!Array.isArray(input) && !isObject(input)) {
    throw new JqError(`Cannot iterate over ${typeOf(input)} (${dumpTrunc(input)})`);
  }
  const values = Array.isArray(input) ? input : Object.values(input);
  const keys = [];
  for (let i = 0; i < values.length; i += 1) keys.push([...evaluate(filter.node, values[i], filter.env)]);
  if (!Array.isArray(input)) throw typeError2(input, keys, 'cannot be sorted, as they are not both arrays');
  yield sortedUnique(values, keys);
}

defineBuiltin({ name: 'unique', arity: 0, fn: unique });
defineBuiltin({ name: 'unique_by', arity: 1, gen: uniqueBy });
