import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

tester.run("prefer-reduce-right", plugin.rules["prefer-reduce-right"], {
  valid: [
    "pipe(xs, reduceRight(add, 0))",
    "pipe(xs, reduceRight(add))",
    "xs.reduce(add, 0)",
    "xs.reduceRight()",
    "xs.reduceRight(add, 0, extra)",
    "xs?.reduceRight(add, 0)",
    "xs.reduceRight?.(add, 0)",
    "xs['reduceRight'](add, 0)",
    "xs.toReversed().reduce((acc, v, i) => acc + v + i, 0)",
    "xs.reverse().reduce(function (acc, v, i) { return acc + v + i; }, 0)",
    "xs.toReversed(1).reduce(add, 0)",
    "pipe(xs, callProp('toReversed'), reduce((acc, v, i) => acc + v + i, 0))",
    "pipe(xs, callProp('toReversed'), map(inc))",
    "pipe(xs, reverse, map(inc))",
    "import { reverse } from 'other'; pipe(xs, reverse, reduce(add, 0))",
    "pipe(xs, callProp('slice', 0), reduce(add, 0))",
    "import { reduce } from 'other'; pipe(xs, callProp('toReversed'), reduce(add, 0))",
    "import { callProp } from 'other'; pipe(xs, callProp('toReversed'), reduce(add, 0))",
  ],
  invalid: [
    { code: "xs.reduceRight(add, 0)", errors: [{ messageId: "method" }] },
    { code: "xs.reduceRight(add)", errors: [{ messageId: "method" }] },
    { code: "xs.toReversed().reduce(add, 0)", errors: [{ messageId: "reversed" }] },
    { code: "xs.toReversed().reduce(add)", errors: [{ messageId: "reversed" }] },
    { code: "[...xs].reverse().reduce((acc, v) => acc + v, 0)", errors: [{ messageId: "reversed" }] },
    { code: "xs.slice().reverse().reduce(add, 0)", errors: [{ messageId: "reversed" }] },
    { code: "pipe(xs, callProp('toReversed'), reduce(add, 0))", errors: [{ messageId: "reversed" }] },
    { code: "pipe(xs, reverse, reduce(add, 0))", errors: [{ messageId: "reversed" }] },
    { code: "import { pipe, reduce, reverse } from 'riocuru'; pipe(reverse, reduce(add, 0))", errors: [{ messageId: "reversed" }] },
    { code: "pipe(xs, callProp('reverse'), reduce(add))", errors: [{ messageId: "reversed" }] },
    { code: "pipe(callProp('toReversed'), reduce((acc, v) => acc + v, 0))", errors: [{ messageId: "reversed" }] },
  ],
});

const linter = new Linter();
const verifyRules = (code) => pipe(
  linter,
  callProp("verify", code, plugin.configs.recommended),
  pluck("ruleId"),
);

test("recommended config reports reduceRight wrappers once", () =>
  assert.deepEqual(
    verifyRules("import { pipe } from 'riocuru';\nexport const run = (xs) => xs.reduceRight((a, b) => a + b, 0);\n"),
    ["riocuru/prefer-reduce-right"],
  ));

test("recommended config reports callProp reduceRight once", () =>
  assert.deepEqual(
    verifyRules("import { callProp, pipe } from 'riocuru';\nexport const run = pipe(callProp('reduceRight', (a, b) => a + b, 0));\n"),
    ["riocuru/no-callprop-collection"],
  ));
