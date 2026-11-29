# L41-group-by — group_by

Claim group G03-sorting. Parents: L11-compare, L12-call.

## Builtins

- `group_by/1` (`src/builtins/group-by.js`).

## Semantics (jq 1.8.2)

jq defines `group_by` through `_group_by_impl` over `map([f])` (`src/builtin.jq`,
`src/builtin.c`, `src/jv_aux.c` at tag `jq-1.8.2`):

- The key of each element is the array of **all** outputs of `f` on that element.
- The input is sorted by key, stably, in jq's total order (`compare`, L11), and
  then the runs of equal keys become the groups, in key order. Elements that are
  apart in the input but share a key land in one group.
- Equality of keys is jq's equality (`equals`, L11), not the order: two keys that
  compare equal but are not equal would not group. A comparison or equality
  deeper than jq's limit raises `Comparison too deep` / `Equality check too deep`.
- An empty input gives `[]`; `group_by(empty)` puts everything in one group.

## Errors

- Input that is neither array nor object: `Cannot iterate over <type> (<value>)`,
  the error of `.[]` inside `map([f])`, before `f` runs.
- `group_by` on an object: `f` first runs over the object's values, then
  `<type> (<input>) and <type> (<keys>) cannot be sorted, as they are not both arrays`
  (`typeError2`).
- An error of `f` on an element propagates before any grouping.
