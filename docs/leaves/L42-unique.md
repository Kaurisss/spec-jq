# L42-unique — unique, unique_by

Claim group G03-sorting. Parents: L11-compare, L12-call.

## Builtins

- `unique/0`, `unique_by/1` (`src/builtins/unique.js`).

## Semantics (jq 1.8.2)

jq sorts and then drops each element whose key equals the previous kept key
(`src/jv_aux.c` `jv_unique`, `src/builtin.jq` at tag `jq-1.8.2`):

- `unique` sorts by the elements themselves, in jq's total order (`compare`, L11).
- `unique_by(f)` sorts by the key of each element, the array of **all** outputs of
  `f` on that element, compared lexicographically.
- The **first** of each run of equal keys is kept; the rest are dropped. Equality
  of keys is jq's equality (`equals`, L11). An empty input gives `[]`;
  `unique_by(empty)` keeps only the first element.
- A comparison deeper than jq's limit raises `Comparison too deep` (from the sort);
  an equality deeper than the limit raises `Equality check too deep`.

## Errors

- Input that is not an array: `<type> (<value>) cannot be sorted, as it is not an array`
  (`typeError`), e.g. `1 | unique` raises `number (1) cannot be sorted, as it is not an array`.
- `unique_by` on a value that is neither array nor object: `Cannot iterate over <type> (<value>)`,
  the error of `.[]` inside `map([f])`, before `f` runs.
- `unique_by` on an object: `f` first runs over the object's values, then
  `<type> (<input>) and <type> (<keys>) cannot be sorted, as they are not both arrays`
  (`typeError2`).
- An error of `f` on an element propagates before any sorting.
