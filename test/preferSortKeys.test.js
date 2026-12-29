import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const sorted = (compare) => `Object.fromEntries(Object.entries(record).sort(${compare}))`;
const ascending = "(left, right) => left[0].localeCompare(right[0])";
const errors = [{ messageId: "sortKeys" }];

tester.run("prefer-sort-keys", plugin.rules["prefer-sort-keys"], {
  valid: [
    "pipe(record, sortKeys)",
    "Object.fromEntries(Object.entries(record))",
    "Object.fromEntries(entries.sort(compare))",
    "Object.fromEntries(Object.entries(record).sort())",
    `function local(Object) { return ${sorted(ascending)}; }`,
    `other.fromEntries(Object.entries(record).sort(${ascending}))`,
    `Object.fromEntries(other.entries(record).sort(${ascending}))`,
    `Object.fromEntries(Object.entries(...args).sort(${ascending}))`,
    `Object.fromEntries(Object.entries([1, 2]).sort(${ascending}))`,
    `Object.fromEntries(Object.entries(new Map()).sort(${ascending}))`,
    sorted("compare"),
    sorted("async (left, right) => left[0].localeCompare(right[0])"),
    sorted("(left, right) => right[0].localeCompare(left[0])"),
    sorted("(left, right) => left[1].localeCompare(right[1])"),
    sorted("(left, right) => left[0].localeCompare(left[0])"),
    sorted("(left, right) => left[0].localeCompare(right[0], 'en')"),
    sorted("(left, right) => left[0] - right[0]"),
    sorted("([left], [right]) => right.localeCompare(left)"),
    sorted("([left], [right]) => left.localeCompare(other)"),
    sorted("([left], [,right]) => left.localeCompare(right)"),
  ],
  invalid: [
    { code: sorted(ascending), errors },
    { code: sorted("([left], [right]) => left.localeCompare(right)"), errors },
  ],
});
