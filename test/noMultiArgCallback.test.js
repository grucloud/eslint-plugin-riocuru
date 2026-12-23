import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, map, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-multi-arg-callback";
const radix = (fn) => [{ messageId: "radix", data: { fn } }];
const options = (fn) => [{ messageId: "options", data: { fn } }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "map(Number)",
    "map((x) => parseInt(x, 10))",
    "xs.map((x) => parseInt(x))",
    "map((item, index) => [index, item])",
    "map(parse)",
    "pipe(text, parseInt)",
    "when(isString, parseInt)",
    "groupBy(parseInt)",
    "xs[map](parseInt)",
    "map(...parseInt)",
    "function f(parseInt) { return map(parseInt) }",
    "import { fetch } from './http.js'; map(fetch)",
    "import { map } from 'other'; map(parseInt)",
  ],
  invalid: [
    { code: '["1", "2", "3"].map(parseInt)', errors: radix("parseInt") },
    { code: 'pipe(["1", "2", "3"], map(parseInt))', errors: radix("parseInt") },
    { code: "map(Number.parseInt)", errors: radix("Number.parseInt") },
    { code: "map(parseInt)", languageOptions: { globals: { parseInt: "readonly" } }, errors: radix("parseInt") },
    { code: "xs?.flatMap(parseInt)", errors: radix("parseInt") },
    { code: "filterOut(parseInt)", errors: radix("parseInt") },
    { code: "map.series(fetch)", errors: options("fetch") },
    { code: "map.pool(2, fetch)", errors: options("fetch") },
    { code: "forEach.series(fetch)", errors: options("fetch") },
    { code: "map(structuredClone)", errors: options("structuredClone") },
    { code: "import { map as each } from 'riocuru'; each(parseInt)", errors: radix("parseInt") },
    { code: "import * as r from 'riocuru'; r.map(parseInt)", errors: radix("parseInt") },
  ],
});

[
  { title: "parseInt reads the index as its radix", callback: parseInt, expected: [1, NaN, NaN] },
  { title: "Number ignores the index", callback: Number, expected: [1, 2, 3] },
  { title: "an arrow drops the index", callback: (x) => parseInt(x, 10), expected: [1, 2, 3] },
].forEach(({ title, callback, expected }) =>
  test(title, () => assert.deepEqual(pipe(["1", "2", "3"], map(callback)), expected)));

[structuredClone, fetch].forEach((callback) =>
  test(`${callback.name} rejects the index as its options`, () =>
    assert.rejects(pipe(Promise.resolve(["data:,a"]), map(callback)))));

test("recommended rules report the callback and accept each replacement", pipe(
  () => new Linter(),
  callProp("verify", "map(parseInt); map(Number); map((x) => parseInt(x, 10)); map((x) => fetch(x));", [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
  pluck("ruleId"),
  tap((ids) => assert.deepEqual(ids, ["riocuru/no-multi-arg-callback"])),
));
