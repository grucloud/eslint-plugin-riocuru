import assert from "node:assert/strict";
import test from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

const name = "no-duplicate-switchcase-call";
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

const error = (callee) => ({ messageId: "duplicate", data: { name: callee } });

tester.run(name, plugin.rules[name], {
  valid: [
    // Condition reads the pipeline input: factoring f out would lose the input
    "switchCase(isEmpty, append('a'), append('b'))",
    "switchCase(get('active'), exclude(a), exclude(b))",
    "switchCase(eq(get('kind'), 'x'), exclude(a), exclude(b))",
    "switchCase(and(() => flag, isEmpty), exclude(a), exclude(b))",
    // Different callees or non-single-arg calls
    "switchCase(() => flag, f(a), g(b))",
    "switchCase(() => flag, f(a), f(b, c))",
    "switchCase(() => flag, f(a), identity)",
    "switchCase(() => flag, obj.f(a), obj.f(b))",
    // Not 3 arguments or not riocuru switchCase
    "switchCase(() => a, f(1), () => b, f(2), f(3))",
    "other(() => flag, f(a), f(b))",
    "import { switchCase } from 'other'; switchCase(() => flag, f(a), f(b))",
  ],
  invalid: [
    {
      code: "switchCase(() => includeAll, exclude(a), exclude(b))",
      errors: [error("exclude")],
    },
    {
      code: "switchCase(eq(mode, 'fast'), f(o1), f(o2))",
      errors: [error("f")],
    },
    {
      code: "switchCase(not(() => flag), f(o1), f(o2))",
      errors: [error("f")],
    },
    {
      code: "switchCase(or(() => a, () => b), keepTypes(x), keepTypes(y))",
      errors: [error("keepTypes")],
    },
    {
      code: "switchCase(and(() => a, eq(x, 1)), f(o1), f(o2))",
      errors: [error("f")],
    },
    {
      code: "riocuru.switchCase(() => flag, f(o1), f(o2))",
      errors: [error("f")],
    },
  ],
});

test("recommended config reports no-duplicate-switchcase-call", pipe(
  () => new Linter(),
  callProp(
    "verify",
    "switchCase(() => includeAll, exclude(a), exclude(b));",
    [...plugin.configs.recommended, { rules: { "no-undef": "off" } }],
  ),
  pluck("ruleId"),
  tap((ids) => assert.deepEqual(ids, ["riocuru/no-duplicate-switchcase-call"])),
));
