import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import pluck from "rubico/x/pluck.js";
import plugin from "../index.js";

const { pipe, tap } = rubico;
const name = "no-empty-defaults-deep";
RuleTester.describe = describe;
RuleTester.it = it;

const errors = [{ messageId: "empty" }];
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "defaultsDeep({ location })",
    "defaultsDeep([1])",
    "defaultsDeep(defaults)",
    "defaultsDeep(properties, { tags })",
    "defaultsDeep({}, defaults)",
    "defaultsDeep()",
    "defaultsDeep(a, b, {})",
    'import defaultsDeep from "lodash/defaultsDeep"; defaultsDeep({})',
    "other.defaultsDeep({})",
  ],
  invalid: [
    { code: "defaultsDeep({})", errors },
    { code: "defaultsDeep([])", errors },
    { code: "pipe([() => otherProps, defaultsDeep({})])()", errors },
    { code: "defaultsDeep(properties, {})", errors },
    { code: 'const { defaultsDeep } = require("rubico/x"); defaultsDeep({})(properties)', errors },
    { code: 'import defaultsDeep from "rubico/x/defaultsDeep.js"; pipe(properties, defaultsDeep({}))', errors },
  ],
});

test("recommended rules: a data-last defaultsDeep and empty defaults", () =>
  pipe(
    () => new Linter(),
    callProp(
      "verify",
      'import defaultsDeep from "rubico/x/defaultsDeep.js"; defaultsDeep(defaults)(properties); pipe(properties, defaultsDeep({}));',
      plugin.configs.recommended,
    ),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["rubico/no-data-last-combinator", "rubico/no-empty-defaults-deep"])),
  )());
