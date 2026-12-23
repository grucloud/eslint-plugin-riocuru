import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, get, gt, pipe, pluck, prepend, switchCase, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-switchcase-thunks";
const input = [{ messageId: "input" }];
const field = (key) => [{ messageId: "field", data: { field: key } }];
const fields = [{ messageId: "fields" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "switchCase(p, f, g)",
    "pipe(get('x'), switchCase(p, f, g))",
    "() => switchCase(() => p(x), () => f(x), () => g(x))()",
    "(x, y) => switchCase(() => p(x), () => f(y), () => g(x))()",
    "(...xs) => switchCase(() => p(xs), () => f(xs), () => g(xs))()",
    "([x]) => switchCase(() => p(x), () => f(x), () => g(x))()",
    "async (x) => switchCase(() => p(x), () => f(x), () => g(x))()",
    "(x) => switchCase(() => p(x), () => f(x), () => g(x))",
    "(x) => switchCase(() => p(x), () => f(x), () => g(x))(x)",
    "(x) => switchCase(() => p(x), f(x), () => g(x))()",
    "(x) => switchCase(() => p(x), () => f(x), x)()",
    "(x) => switchCase(() => p, () => f(), () => g())()",
    "(x) => pipe(() => p(x), f)()",
    "(x) => run()",
    "(x) => x",
    "import { switchCase } from 'other'; (x) => switchCase(() => p(x), () => f(x), () => g(x))()",
  ],
  invalid: [
    { code: "(x) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: input },
    { code: "(x) => switchCase(() => p(x), 'yes', 'no')()", errors: input },
    { code: "tap((res) => switchCase(() => expected, () => check(res), () => res)())", errors: input },
    { code: "const h = ({ x }) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: field("x") },
    { code: "({ x: y }) => switchCase(() => p(y), () => f(y), () => g(y))()", errors: field("x") },
    { code: "({ x, y }) => switchCase(() => p(x), () => f(y), () => g(x))()", errors: fields },
    { code: "({ x = 1 }) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: fields },
    { code: "({ [k]: x }) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: fields },
    { code: "({ 'x-y': x }) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: fields },
    { code: "({ ...x }) => switchCase(() => p(x), () => f(x), () => g(x))()", errors: fields },
    { code: "import * as r from 'riocuru'; (x) => r.switchCase(() => p(x), () => f(x), () => g(x))()", errors: input },
  ],
});

const isLarge = gt(get("x"), 1);
const large = pipe(get("x"), String, prepend("large "));
const small = pipe(get("x"), String, prepend("small "));
const thunks = (input) => switchCase(() => isLarge(input), () => large(input), () => small(input))(); // eslint-disable-line riocuru/no-switchcase-thunks
const stages = switchCase(isLarge, large, small);

[1, 2].forEach((x) =>
  test(`both forms give the same result for ${x}`, () => assert.equal(stages({ x }), thunks({ x }))));

test("recommended rules report the thunks and accept each replacement", pipe(
  () => new Linter(),
  callProp("verify", `
    const before = ({ x }) => switchCase(() => p(x), () => f(x), () => g(x))();
    const input = switchCase(p, f, g);
    const field = pipe(get("x"), switchCase(p, f, g));
    const fields = switchCase(pipe(get("x"), p), pipe(get("y"), f), pipe(get("x"), g));
  `, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
  pluck("ruleId"),
  tap((ids) => assert.deepEqual(ids, ["riocuru/no-switchcase-thunks"])),
));
