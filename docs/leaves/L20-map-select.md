# L20-map-select: map, select and the type selectors

`map(f)`, `select(f)` and the type selectors `arrays`, `objects`, `iterables`,
`booleans`, `numbers`, `strings`, `nulls`, `values` and `scalars`, in
`src/builtins/map-select.js`, with tests in `test/L20-map-select.test.js`.

- `map(f)` is `[.[] | f]`: it walks the input's elements exactly as `.[]`
  does (arrays yield elements, objects yield values, anything else raises
  `Cannot iterate over <type> (<value>)`), evaluates `f` on each, and
  collects every output into one array.
- `select(f)` is `if f then . else empty end`: it yields the input once for
  each truthy output of `f`, and nothing when `f` outputs nothing or only
  falsy values.
- Each type selector passes the input through unchanged when it matches and
  outputs nothing otherwise: `arrays` for arrays, `objects` for objects,
  `iterables` for arrays or objects, `booleans`, `numbers`, `strings` and
  `nulls` for their types, `values` for anything but `null`, `scalars` for
  anything but an array or object.

All three forms use the `gen` builtin form, since `map` and `select` take
filters (their arguments arrive as closures) and the selectors may output
nothing. Verified against the jq 1.8.2 binary: the public examples whose
needs are all landed (ex1–ex4) pass, the unit tests pass, and a 39-case
differential run against the binary agrees on every case except one that
needs the unlanded L10-multiplicative (`*`).
