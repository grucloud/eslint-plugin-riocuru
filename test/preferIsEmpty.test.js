import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const empty = [{ messageId: "empty" }];
const nonempty = [{ messageId: "nonempty" }];

tester.run("prefer-is-empty", plugin.rules["prefer-is-empty"], {
  valid: [
    "pipe(size, eq(identity, 1))",
    "pipe(size, gt(identity, limit))",
    "pipe(size, gt(getCount, 0))",
    "pipe(size, normalize, Boolean)",
    "pipe(size, tap(log), eq(identity, 0))",
    "pipe(size, ...stages, Boolean)",
    "pipe(size, Number)",
    "pipe(size)",
    "pipe(not(isEmpty), Number)",
    "pipe(xs, isEmpty)",
    "pipe(size, gt(identity, '0'))",
    "other.pipe(size, Boolean)",
    "function f(Boolean) { return pipe(size, Boolean) }",
    "function f(identity) { return pipe(size, gt(identity, 0)) }",
    "function f(size) { return pipe(size, Boolean) }",
    "function f(pipe) { return pipe(size, Boolean) }",
    'import { gt } from "other"; pipe(size, gt(identity, 0))',
    'pipe(get("size"), Boolean)',
    'pipe(get("length", 0), Boolean)',
    'pipe(get("items.length"), eq(identity, 0))',

    "isEmpty",
    "not(isEmpty)",
    "eq(size, 1)",
    "gt(size, limit)",
    "gte(size, 0)",
    "eq(0, size)",
    "eq(items, size, 0)",
    "gt(size, '0')",
    "eq(size, false)",
    "eq(size, 0n)",
    'eq(size, "")',
    "eq(size(items), 0)",
    'eq(get("size"), 0)',
    'eq(get("length", 0), 0)',
    'gt(get("rows.length"), 0)',
    'eq(get(["rows", "length"]), 0)',
    "eq(x => x.size, 0)",
    "gt(x => x.items.length, 0)",
    "eq(x => x?.length, 0)",
    "eq(async x => x.length, 0)",
    "function f(size) { return eq(size, 0) }",
    "function f(gt) { return gt(size, 0) }",
    'import get from "lodash/get"; eq(get("length"), 0)',
    'import size from "lodash/size"; eq(size, 0)',
    "other.eq(size, 0)",
    "xs.length === 1",
    "xs.length > 1",
    "xs.length >= 0",
    'xs.length === "0"',
    "xs.length === false",
    "xs.length === n",
    "xs?.length === 0",
    "xs.size === 0",
    "xs.count === 0",
    "xs[length] === 0",
    "xs.length + 0",
    "!xs.size",
    "!xs?.length",
    "!xs",
    "xs.length === xs.length",
    "0 === 0",
  ],
  invalid: [
    { code: "pipe(size, gt(identity, 0), Number)", errors: nonempty },
    { code: "pipe(size, eq(identity, 0))", errors: empty },
    { code: "pipe(size, Boolean)", errors: nonempty },
    { code: 'pipe(data, get("plans"), size, Boolean, Number)', errors: nonempty },
    { code: 'pipe(get("length"), eq(identity, 0))', errors: empty },
    { code: "pipe(xs => xs.length, gt(identity, 0))", errors: nonempty },
    { code: "pipe(xs, [size, Boolean])", errors: nonempty },
    { code: "pipe([size, eq(identity, 0)])", errors: empty },
    { code: "pipe(size, Boolean, size, eq(identity, 0))", errors: [...nonempty, ...empty] },
    { code: 'import { pipe as p, size as count, identity as id, gt as above } from "riocuru"; p(count, above(id, 0))', errors: nonempty },
    { code: 'import * as r from "riocuru"; r.pipe(r.size, r.eq(r.identity, 0))', errors: empty },

    { code: "eq(size, 0)", errors: empty },
    { code: "gt(size, 0)", errors: nonempty },
    { code: 'eq(get("length"), 0)', errors: empty },
    { code: 'gt(get("length"), 0)', errors: nonempty },
    { code: 'riocuru.eq(riocuru.get(["length"]), 0)', errors: empty },
    { code: "eq(xs => xs.length, 0)", errors: empty },
    { code: 'gt(xs => xs["length"], 0)', errors: nonempty },
    { code: 'import { size as count } from "riocuru"; import {gt as above} from "riocuru"; above(count, 0)', errors: nonempty },
    { code: 'const {eq: equal} = require("riocuru"); const { size: count } = require("riocuru"); equal(count, 0)', errors: empty },
    { code: 'xs.length === 0', errors: empty },
    { code: 'xs.length == 0', errors: empty },
    { code: '0 === xs.length', errors: empty },
    { code: 'xs.length <= 0', errors: empty },
    { code: 'xs.length < 1', errors: empty },
    { code: '1 > xs.length', errors: empty },
    { code: 'xs["length"] === 0', errors: empty },
    { code: '!xs.length', errors: empty },
    { code: 'Object.keys(o).length === 0', errors: empty },
    { code: 'xs.length !== 0', errors: nonempty },
    { code: 'xs.length != 0', errors: nonempty },
    { code: 'xs.length > 0', errors: nonempty },
    { code: 'xs.length >= 1', errors: nonempty },
    { code: '0 < xs.length', errors: nonempty },
    { code: '!!xs.length', errors: nonempty },
  ],
});

test("recommended rules report one suggestion for each comparison and keep size for other counts", pipe(
    () => new Linter(),
    callProp("verify", 'eq(get("length"), 0); gt(xs => xs.length, 0); eq(get("length"), 1); eq(get("size"), 0); eq(get("length"), "0");', [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/prefer-is-empty", "riocuru/prefer-is-empty", "riocuru/prefer-size", "riocuru/prefer-size"])),
  ));

test("recommended rules report a length compared with 0 once, with prefer-is-empty", pipe(
    () => new Linter(),
    callProp("verify", "xs.length === 0; xs.length !== 0; xs.length === 1;", [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/prefer-is-empty", "riocuru/prefer-is-empty", "riocuru/no-strict-equality"])),
  ));

test("recommended rules report a consecutive length check once", pipe(
  () => new Linter(),
  callProp("verify", 'pipe(get("length"), Boolean); pipe(xs => xs.length, eq(identity, 0)); pipe(get("length"), Number);', [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
  pluck("ruleId"),
  tap((ids) => assert.deepEqual(ids, ["riocuru/prefer-is-empty", "riocuru/prefer-is-empty", "riocuru/prefer-size"])),
));
