// L20-map-select: the builtins map(f), select(f) and the type selectors arrays, objects, iterables, booleans,
// numbers, strings, nulls, values and scalars. Its row is in DESIGN.md "Leaves".

import { evaluate } from '../core/eval.js';
import { defineBuiltin } from '../core/registry.js';
import { isObject, truthy } from '../core/value.js';
import { entriesOf } from '../eval/iterate.js';

/** map(f) is [.[] | f]: every element's outputs of f, collected in order; jq's iteration error otherwise. */
function* mapGen(input, args, _env) {
  const filter = args[0];
  const out = [];
  for (const [, value] of entriesOf(input)) {
    for (const result of evaluate(filter.node, value, filter.env)) out.push(result);
  }
  yield out;
}

/** select(f) is if f then . else empty end: the input once for each truthy output of f. */
function* selectGen(input, args, _env) {
  const filter = args[0];
  for (const value of evaluate(filter.node, input, filter.env)) {
    if (truthy(value)) yield input;
  }
}

/** A type selector: the input unchanged when it matches, nothing otherwise. */
function pass(predicate) {
  return function* (input) {
    if (predicate(input)) yield input;
  };
}

defineBuiltin({ name: 'map', arity: 1, gen: mapGen });
defineBuiltin({ name: 'select', arity: 1, gen: selectGen });
defineBuiltin({ name: 'arrays', arity: 0, gen: pass(Array.isArray) });
defineBuiltin({ name: 'objects', arity: 0, gen: pass(isObject) });
defineBuiltin({ name: 'iterables', arity: 0, gen: pass((value) => Array.isArray(value) || isObject(value)) });
defineBuiltin({ name: 'booleans', arity: 0, gen: pass((value) => typeof value === 'boolean') });
defineBuiltin({ name: 'numbers', arity: 0, gen: pass((value) => typeof value === 'number') });
defineBuiltin({ name: 'strings', arity: 0, gen: pass((value) => typeof value === 'string') });
defineBuiltin({ name: 'nulls', arity: 0, gen: pass((value) => value === null) });
defineBuiltin({ name: 'values', arity: 0, gen: pass((value) => value !== null) });
defineBuiltin({ name: 'scalars', arity: 0, gen: pass((value) => !Array.isArray(value) && !isObject(value)) });
