import { test } from "node:test";
import assert from "node:assert/strict";
import { Linter } from "eslint";
import { callProp, map, pipe, pluck } from "riocuru";
import plugin from "../index.js";

const verify = (code) =>
  pipe(
    { configType: "flat" },
    (config) => new Linter(config),
    callProp("verify", `import { last, pipe, scan } from "riocuru";\n${code}`, plugin.configs.recommended),
    pluck("ruleId"),
  );

const CASES = [
  ["export const totals = scan((sum, n) => sum + n, 0);", []],
  ["export const total = pipe(scan((sum, n) => sum + n, 0), last);", []],
  // Every result is one of the arrays: map does not replace it
  ["export const heads = scan((acc, n) => [...acc, n], []);", []],
  ["export const totals = scan((sum, n) => sum + n, 0)([1, 2]);", ["riocuru/no-data-last-combinator"]],
  ["export const totals = (xs) => scan((sum, n) => sum + n, 0)(xs);", ["riocuru/no-data-last-combinator"]],
];

pipe(CASES, map(([code, rules]) => test(`scan is a riocuru function: ${code}`, () => assert.deepEqual(verify(code), rules))));
