// L21-alternative: the alternative operator `a // b` (DESIGN.md "Leaves"), after jq-1.8.2's `//`
// (src/compile.c gen_definedor). `a // b` yields every output of `a` that is neither false nor null;
// only when `a` yields no such output — it yields nothing, or only false and null — does `b` run, on
// the same input, and its outputs are yielded instead. An error of `a` is NOT suppressed: it
// propagates after the outputs `a` already yielded, and `b` never runs (probed on real jq 1.8.2:
// `error("x") // 1` raises "x", `(.[] | if . == 2 then error("x") else . end) // 99` on [1,2,3]
// yields 1 then raises; the `try` in jq.test's `try error(0) // 1` is what swallows the error, not
// `//`). An error of `b` propagates the same way. `//` is right-associative at power 30, so `a // b
// // c` is `a // (b // c)`, `1 + 2 // 3` is `(1 + 2) // 3`, and `a // b, c` is `(a // b), c`. Path
// mode of `Alternative` is L27's, not this leaf's.

import { evaluate } from '../core/eval.js';
import { defineNode, defineSyntax } from '../core/registry.js';

function parseAlternative(p, left, token) {
  return { kind: 'Alternative', left, right: p.parseRight(token) };
}

function* evaluateAlternative(node, input, env) {
  let found = false;
  for (const left of evaluate(node.left, input, env)) {
    if (left !== false && left !== null) {
      found = true;
      yield left;
    }
  }
  if (!found) yield* evaluate(node.right, input, env);
}

defineSyntax('infix', '//', parseAlternative);
defineNode('Alternative', evaluateAlternative);
