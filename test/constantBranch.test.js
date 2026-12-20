import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-constant-branch";
RuleTester.describe = describe;
RuleTester.it = it;

const error = { messageId: "constant" };
const errorFor = (fn) => ({ messageId: "constant", data: { name: fn } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'switchCase(identity, "UP", "DOWN")',
    "switchCase(isAdmin, grant, deny)",
    "switchCase(() => true, grant, deny)",
    "switchCase(isEmpty, () => [], identity)",
    "switchCase(isEmpty, () => ({}), identity)",
    "switchCase(isEmpty, () => /x/, identity)",
    "switchCase(isEmpty, () => `${a}`, identity)",
    "switchCase(isEmpty, () => name, identity)",
    'switchCase(isEmpty, async () => "none", identity)',
    'switchCase(isEmpty, (list) => "none", identity)',
    'switchCase(isEmpty, () => { return "none"; }, identity)',
    "switchCase(isEmpty, () => -size, identity)",
    'switchCase(...cases, () => "none")',
    "when(isEmpty, () => [])",
    "when(() => true, f)",
    'unless(...args, () => "")',
    "when(isEmpty)",
    'tryCatch(parse, () => "none")',
    'other.switchCase(isEmpty, () => "none", identity)',
    'import { switchCase } from "other"; switchCase(isEmpty, () => "none", identity)',
    'import { unless } from "other"; unless(Boolean, () => "")',
  ],
  invalid: [
    {
      code: 'switchCase(identity, () => "UP", () => "DOWN")',
      output: 'switchCase(identity, "UP", "DOWN")',
      errors: [error, error],
    },
    {
      code: "switchCase(isAdmin, () => 1, isGuest, () => -1, () => 0)",
      output: "switchCase(isAdmin, 1, isGuest, -1, 0)",
      errors: [error, error, error],
    },
    {
      code: "switchCase(isAdmin, grant, () => null)",
      output: "switchCase(isAdmin, grant, null)",
      errors: [error],
    },
    {
      code: "switchCase(isAdmin, () => true, () => undefined)",
      output: "switchCase(isAdmin, true, undefined)",
      errors: [error, error],
    },
    {
      code: "switchCase(isEmpty, () => ``, () => `full`)",
      output: "switchCase(isEmpty, ``, `full`)",
      errors: [error, error],
    },
    {
      code: 'switchCase(isEmpty, () => ("none"), identity)',
      output: 'switchCase(isEmpty, "none", identity)',
      errors: [error],
    },
    {
      code: 'switchCase(isAdmin, () => "admin")',
      output: 'switchCase(isAdmin, "admin")',
      errors: [error],
    },
    {
      code: 'import { switchCase as branch } from "riocuru"; branch(isAdmin, () => "admin", () => "guest")',
      output: 'import { switchCase as branch } from "riocuru"; branch(isAdmin, "admin", "guest")',
      errors: [error, error],
    },
    {
      code: 'riocuru.switchCase(isAdmin, () => "admin", deny)',
      output: 'riocuru.switchCase(isAdmin, "admin", deny)',
      errors: [error],
    },
    {
      code: 'when(isEmpty, () => "none")',
      output: 'when(isEmpty, "none")',
      errors: [{ ...errorFor("when"), data: { name: "when", value: '"none"' } }],
    },
    {
      code: 'unless(Boolean, () => "")',
      output: 'unless(Boolean, "")',
      errors: [{ ...errorFor("unless"), data: { name: "unless", value: '""' } }],
    },
    {
      code: "when(isAdmin, () => 1)",
      output: "when(isAdmin, 1)",
      errors: [{ ...errorFor("when"), data: { name: "when", value: "1" } }],
    },
    {
      code: "unless(isEmpty, () => undefined)",
      output: "unless(isEmpty, undefined)",
      errors: [{ ...errorFor("unless"), data: { name: "unless", value: "undefined" } }],
    },
    {
      code: 'import { unless as otherwise } from "riocuru"; otherwise(Boolean, () => "")',
      output: 'import { unless as otherwise } from "riocuru"; otherwise(Boolean, "")',
      errors: [{ ...errorFor("unless"), data: { name: "unless", value: '""' } }],
    },
    {
      code: 'riocuru.when(isEmpty, () => "none")',
      output: 'riocuru.when(isEmpty, "none")',
      errors: [{ ...errorFor("when"), data: { name: "when", value: '"none"' } }],
    },
  ],
});
