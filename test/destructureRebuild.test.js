import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

tester.run("no-destructure-rebuild", plugin.rules["no-destructure-rebuild"], {
  valid: [
    // Direct object return (handled by no-manual-pick / prefer-all)
    "const f = ({ a, b }) => ({ a, b: b + 1 });",
    "const f = ({ a, b }) => ({ a, b });",
    // Only 1 field passed through (below threshold of 2)
    "const f = ({ a, b }) => pipe(a, () => ({ a, b: b + 1 }), next);",
    // Subset projection, not a full rebuild
    "const f = ({ a, b, c }) => pipe(a, () => ({ a, b }), next);",
    // No destructured parameter
    "const f = (state) => pipe(state, tap(backoff), set('count', state.count + 1), retry);",
    // Plain object literal unrelated to parameters
    "const f = ({ a, b }) => pipe(a, () => ({ x: 1, y: 2 }), next);",
    // Computed key or spread in object
    "const f = ({ a, b, c }) => pipe(a, () => ({ ...rest, a, b, c }), next);",
    "const f = ({ a, b, c }) => pipe(a, () => ({ [k]: 1, a, b, c }), next);",
    // Duplicate keys in object
    "const f = ({ a, b, c }) => pipe(a, () => ({ a, a, b, c }), next);",
    // Nested destructuring in parameter (not plain binding)
    "const f = ({ a: { x }, b, c }) => pipe(x, () => ({ a: x, b, c }), next);",
    // Multi-parameter function
    "const f = ({ a, b, c }, extra) => pipe(a, () => ({ a, b, c: c + 1 }), next);",
    // Single-property destructuring
    "const f = ({ a }) => pipe(a, () => ({ a }), next);",
    // No updated fields (just passing through / applying defaults)
    "const f = ({ a, b = 1 }) => ({ data: { a, b } });",
    // Adds new fields to a smaller config object (different shape)
    "const f = ({ a, b }) => pipe(a, (c) => ({ a, b, c }), next);",
  ],
  invalid: [
    {
      code: "const retry = ({ publish, maxAttempts = 5, baseDelay = 2000, wait = delay, npmPackage, count = 1 }) => pipe(npmPackage, tryCatch(publish, () => pipe(count, wait, () => ({ publish, maxAttempts, baseDelay, wait, npmPackage, count: count + 1 }), retry)));",
      errors: [{ messageId: "rebuild" }],
    },
    {
      code: "const f = ({ a, b, c }) => pipe(a, () => ({ a, b, c: c + 1 }), next);",
      errors: [{ messageId: "rebuild" }],
    },
    {
      code: "const f = ({ a: x, b, c }) => pipe(x, () => ({ a: x, b, c: c + 1 }), next);",
      errors: [{ messageId: "rebuild" }],
    },
    {
      code: "const f = function ({ a, b, c }) { return pipe(a, () => ({ a, b, c: c + 1 }), next); };",
      errors: [{ messageId: "rebuild" }],
    },
  ],
});

const linter = new Linter();
const verifyRules = (code) =>
  pipe(
    linter,
    callProp("verify", code, plugin.configs.recommended),
    pluck("ruleId"),
  );

test("recommended config reports nested destructured rebuild once", () =>
  assert.deepEqual(
    verifyRules(
      "import { pipe } from 'riocuru';\nexport const run = ({ a, b, c }) => pipe(a, () => ({ a, b, c: c + 1 }), run);\n",
    ),
    ["riocuru/no-destructure-rebuild"],
  ));
