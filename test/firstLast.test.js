import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import pluck from "rubico/x/pluck.js";
import plugin from "../index.js";

const { pipe, tap } = rubico;
const name = "prefer-first-last";
RuleTester.describe = describe;
RuleTester.it = it;

const suggestion = (helper) => ({ messageId: "prefer", data: { helper } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'pipe([get("authConfig.admins"), first])',
    'pipe([callProp("split", "/"), last])',
    'get(0, "fallback")',
    'get(rows, 0)',
    'get(-1)',
    'get("users.0")',
    'get([0, "id"])',
    'get([,])',
    'get(key)',
    'callProp("at", -2)',
    'callProp("at", offset + 1)',
    'callProp("at", 0, extra)',
    'callProp("slice", 0)',
    'items.at(index)',
    'items[0] = value',
    'items => items[other.length - 1]',
    'items => items[items.length - 2]',
    'items => items[items.size - 1]',
    'items => other[0]',
    'async items => items[0]',
    'import get from "lodash/get"; get(0)',
    'function f(callProp) { return callProp("at", -1) }',
    'cache.get(0)',
    'users.filter(isAdmin).at(0)',
  ],
  invalid: [
    { code: 'pipe([get("authConfig.admins"), get(0)])', errors: [suggestion("first")] },
    { code: 'get("0")', errors: [suggestion("first")] },
    { code: 'get([0])', errors: [suggestion("first")] },
    { code: 'import { get as read } from "riocuru"; read(0)', errors: [suggestion("first")] },
    { code: 'const { get: read } = require("riocuru"); read(0)', errors: [suggestion("first")] },
    { code: 'riocuru.get(0)', errors: [suggestion("first")] },
    { code: 'callProp("at", 0)', errors: [suggestion("first")] },
    { code: 'import { callProp as method } from "riocuru"; method("at", -1)', errors: [suggestion("last")] },
    { code: 'xs => xs[0]', errors: [suggestion("first")] },
    { code: 'xs => xs[xs.length - 1]', errors: [suggestion("last")] },
    { code: 'xs => xs.at(0)', errors: [suggestion("first")] },
    { code: 'rows.at(-1)', errors: [suggestion("last")] },
  ],
});

test("recommended rules give a single suggestion for each endpoint selector", () =>
  pipe(
    () => new Linter(),
    callProp("verify", 'xs => xs.at(-1); path.split("/").at(0);', plugin.configs.recommended),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/prefer-first-last", "riocuru/prefer-first-last"])),
  )());
