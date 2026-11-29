# L40-sort — sort, sort_by

Claim group G03-sorting. Parents: L11-compare, L12-call.

## Builtins

- `sort/0`, `sort_by/1` (`src/builtins/sort.js`).

## Semantics (jq 1.8.2)

jq defines `sort_by` through `_sort_by_impl` over `map([f])` (`src/builtin.jq`,
`src/builtin.c`, `src/jv_aux.c` at tag `jq-1.8.2`):

- `sort` sorts the input array by the elements themselves, in jq's total order
  (`compare`, L11): null < false < true < numbers < strings < arrays < objects.
- `sort_by(f)` sorts by the key of each element, where the key is the array of
  **all** outputs of `f` on that element, compared lexicographically by the same
  total order. `sort_by(.a, .b)` is therefore a two-key sort, and `sort_by(empty)`
  leaves the order untouched (every key is `[]`).
- The sort is **stable**: ties keep their input order. The C sort breaks ties by
  the element's index; this implementation does the same.
- `f` runs on the elements in order, and an error of `f` propagates before any
  sorting. A comparison deeper than jq's limit raises `Comparison too deep`
  (via `compare`).

## Errors

- Input that is not an array: `<type> (<value>) cannot be sorted, as it is not an array`
  (`typeError`), e.g. `1 | sort` raises `number (1) cannot be sorted, as it is not an array`.
- `sort_by` on a value that is neither array nor object: `Cannot iterate over <type> (<value>)`,
  the error of `.[]` inside `map([f])`, before `f` runs.
- `sort_by` on an object: `f` first runs over the object's values, then
  `<type> (<input>) and <type> (<keys>) cannot be sorted, as they are not both arrays`
  (`typeError2`), e.g. `{"a":1,"b":2} | sort_by(.)` raises
  `object ({"a":1,"b":2}) and array ([[1],[2]]) cannot be sorted, as they are not both arrays`.
