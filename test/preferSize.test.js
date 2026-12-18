import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import pluck from "rubico/x/pluck.js";
import plugin from "../index.js";

const { pipe, tap } = rubico;
RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "preferSize" }];

tester.run("prefer-size", plugin.rules["prefer-size"], {
  valid: [
    'map(items => items["size"])',
    "items => items.size",
    'riocuru.get(["size"])',
    'get("size")',
    "eq(size, 1)",
    "pipe([filter(isValid), size])",
    "map(size)",
    'pipe([f, get("size")])',
    'map(get("size"))',
    'get(["size"])',
    'get("length", 0)',
    'get(rows, "length")',
    'get("rows.length")',
    'get(["rows", "size"])',
    'get(["size", "unit"])',
    'get([,])',
    'get(key)',
    'get("byteLength")',
    'cache.get("length")',
    'import get from "lodash/get"; get("length")',
    'function f(get) { return get("length") }',
    "rows.length",
    "rows => rows.items.length",
    "rows => other.length",
    "rows => rows[length]",
    "rows => rows?.length",
    "rows => rows.length + 1",
    "async rows => rows.length",
    "(rows, index) => rows.length",
    "({ rows }) => rows.length",
  ],
  invalid: [
    { code: 'eq(get("length"), 1)', errors },
    { code: 'gte(get("length"), 30)', errors },
    { code: 'pipe([filter(isValid), get("length")])', errors },
    { code: 'get(["length"])', errors },
    { code: 'riocuru.get("length")', errors },
    { code: 'import { get as read } from "riocuru"; read("length")', errors },
    { code: 'const { get: read } = require("riocuru"); read("length")', errors },
    { code: "items => items.length", errors },
    { code: 'items => items["length"]', errors },
  ],
});

test("recommended rules prefer size for counts and pluck for other mapped fields", () =>
  pipe(
    () => new Linter(),
    callProp("verify", 'map(get("length")); map(get("size")); map(get("id")); map(size);', plugin.configs.recommended),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/prefer-size", "riocuru/no-map-get", "riocuru/no-map-get"])),
  )());
