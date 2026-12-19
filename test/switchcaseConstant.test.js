import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-switchcase-constant";
RuleTester.describe = describe;
RuleTester.it = it;

const error = { messageId: "constant" };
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
    'when(isEmpty, () => "none")',
    'tryCatch(parse, () => "none")',
    'other.switchCase(isEmpty, () => "none", identity)',
    'import { switchCase } from "other"; switchCase(isEmpty, () => "none", identity)',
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
  ],
});
