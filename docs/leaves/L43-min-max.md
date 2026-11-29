# L43-min-max — min, max, min_by, max_by

Claim group G03-sorting. Parents: L11-compare, L12-call.

## Builtins

- `min/0`, `max/0`, `min_by/1`, `max_by/1` (`src/builtins/min-max.js`).

## Semantics (jq 1.8.2)

jq's `minmax_by` (`src/builtin.c` at tag `jq-1.8.2`) walks the input once, comparing
by jq's total order (`compare`, L11):

- `min` / `max` compare the elements themselves; `min_by(f)` / `max_by(f)` compare
  the key of each element, the array of **all** outputs of `f` on that element
  (`src/builtin.jq` defines them through `_min_by_impl` / `_max_by_impl` over
  `map([f])`).
- On ties, `min` keeps the **first** smallest element and `max` the **last**
  largest: min replaces only on a strictly smaller key, max on a key greater than
  or equal to the best so far. So `min_by(empty)` answers the first element and
  `max_by(empty)` the last.
- An empty array gives `null` for all four.
- A comparison deeper than jq's limit raises `Comparison too deep`.

## Errors

- `min` / `max` on a non-array: `<type> (<input>) and <type> (<input>) cannot be iterated over`
  (`typeError2` with the input twice), e.g. `1 | min` raises
  `number (1) and number (1) cannot be iterated over`.
- `min_by` / `max_by` on a value that is neither array nor object:
  `Cannot iterate over <type> (<value>)`, the error of `.[]` inside `map([f])`,
  before `f` runs.
- `min_by` / `max_by` on an object: `f` first runs over the object's values, then
  `<type> (<input>) and <type> (<keys>) cannot be iterated over` (`typeError2`).
- An error of `f` on an element propagates.
