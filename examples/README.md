# Examples: jq-1.8.2's own tests, by leaf

Public examples, **not scored**. Each file `<leaf id>.json` is a JSON array of cases converted from jq-1.8.2's
`tests/jq.test` (tag `jq-1.8.2`, github.com/jqlang/jq). jq's copyright and permission notice for them is in
[../NOTICE.md](../NOTICE.md).

Each case is in the hidden cases' shape, plus the outcome jq-1.8.2's test file gives and where it came from:

```json
{
  "id": "L15-try.ex1",
  "leaf": "L15-try",
  "needs": ["L04-basics", "L06-access", "L07-iterate", "L08-collections", "L15-try"],
  "filter": "[.[]|.foo?]",
  "input": [1, [2], {"foo": 3, "bar": 4}, {}, {"foo": 5}],
  "expect": {"o": [[3, null, 5]]},
  "source": "tests/jq.test:<line>"
}
```

- **`needs`** lists every leaf of `design/dag.json` the filter uses. A case passes only once all of them have landed.
  - **`leaf`** is the highest of them: the file it sits in.
  - The 159 cases whose `needs` are all wave-1 leaves are what the first landings can run.
- **`expect`** is the record the house compares, before its canonical encoding.
  - `{"o": [outputs]}`: every output, in order.
  - `{"c": true}`: jq refuses to compile the filter (a `%%FAIL` test). No message is compared.
  - `{"o": [outputs before it], "e": <the value try ... catch . sees>}`: a runtime error. Most of jq's error
    tests catch their error, but not all: `L15-try.ex26` (`tests/jq.test:2359`) gives `"hi there!"`, then raises
    `"ho"`, an error jq's test file does not write down.
- **The ids** are `<leaf>.ex<n>` and never collide with a hidden case's.

**What was left out.** Tests that touch what the design scopes out: `$__loc__`, `$ENV`, `input`, `halt`, modules, and
the others in DESIGN.md's last section. Also tests whose number literals jq-1.8.2 would print with their original text
(see DESIGN.md "Values"), and tests whose objects have integer-like keys. That is 106 of jq.test's 550. Regular
expressions are tested in jq's `tests/onig.test`, which is not converted here.

To run one yourself, call `jq(case.filter, case.input)` from `src/index.js` and compare the outputs with
`expect.o` as JSON values.
