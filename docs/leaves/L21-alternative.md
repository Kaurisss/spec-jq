# L21-alternative

The alternative operator `a // b`. One file, `src/eval/alternative.js`.

## The values

`a // b` yields every output of `a` that is neither `false` nor `null`. Only
when `a` yields no such output — it yields nothing, or only `false` and `null`
— does `b` run, on the same input, and its outputs are yielded instead. So
`false // 1` is `1`, `0 // 1` is `0`, `(1, false, null) // 2` is `1`,
`(false, null) // 2` is `2`, and `.foo // .bar` on `{"foo": false}` is the
bar value.

An error of `a` is **not** suppressed: it propagates after the outputs `a`
already yielded, and `b` never runs (`error("x") // 1` raises `"x"`;
`(.[] | if . == 2 then error("x") else . end) // 99` on `[1, 2, 3]` yields `1`
then raises). The `try` in jq.test's `try error(0) // 1` is what swallows the
error, not `//`. An error of `b` propagates the same way. (The leaf's title in
the design doc says "errors in `a` suppressed"; real jq 1.8.2 says otherwise,
and the probe wins.)

## The form

`//` is right-associative at power 30, so `a // b // c` is `a // (b // c)`,
`1 + 2 // 3` is `(1 + 2) // 3`, and `a // b, c` is `(a // b), c`. The parse
function reads the right operand with `p.parseRight(token)` and makes an
`Alternative` node (`left`, `right`). Path mode of `Alternative` is L27's,
not this leaf's.
