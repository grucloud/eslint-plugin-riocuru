import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, omit, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const manual = ({ code, keys }) => ({ code, errors: [{ messageId: "manualOmit", data: { keys } }] });

tester.run("no-manual-omit", plugin.rules["no-manual-omit"], {
  valid: [
    'omit(["id"])',
    'omit("id", "status")',
    "({ ...rest }) => rest",
    "({ id, name }) => name",
    "({ id, ...rest }) => id",
    "({ id, ...rest }) => other",
    "({ id, ...rest }) => ({ ...rest, id: normalize(id) })",
    "({ id, ...rest }) => save(rest)",
    "({ id = init(), ...rest }) => rest",
    "({ id, ...rest } = {}) => rest",
    "({ [key]: value, ...rest }) => rest",
    "({ nested: { id }, ...rest }) => rest",
    "({ id, ...rest }, index) => rest",
    "async ({ id, ...rest }) => rest",
    "([id, ...rest]) => rest",
    '({ "user.id": id, ...rest }) => rest',
    '({ "ids[0]": id, ...rest }) => rest',
  ],
  invalid: [
    manual({ code: "({ password, ...user }) => user", keys: '"password"' }),
    manual({ code: "({ id, createdAt, ...data }) => data", keys: '"id", "createdAt"' }),
    manual({ code: "pipe(rows, map(({ id: ignored, ...row }) => row))", keys: '"id"' }),
    manual({ code: '({ "api-key": key, ...headers }) => headers', keys: '"api-key"' }),
    manual({ code: "({ 1: first, ...data }) => data", keys: '"1"' }),
  ],
});

tester.run("no-eager-combinator (omit)", plugin.rules["no-eager-combinator"], {
  valid: [
    'omit(["a", "b"])',
    'omit("a")',
    'omit("a", "b", "c")',
    'omit("a", key)',
    'omit(`profile.${key}`, "b")',
    'const key = "id"; omit(key, "b")',
    'const key = `id`; omit(key, "b")',
    'pipe(row, riocuru.omit("a", "b"))',
    'import { omit as without } from "riocuru"; without("a", "b")',
    'import omit from "lodash/omit"; omit(row, "a")',
    'function f(omit) { return omit(row, "a") }',
  ],
  invalid: [
    { code: 'omit(row, ["a", "b"])', errors: 1 },
    { code: 'omit(row, "a", "b")', errors: 1 },
    { code: 'omit({ a: 1 }, "a")', errors: 1 },
    { code: 'const row = {}; omit(row, "a")', errors: 1 },
    { code: 'riocuru.omit(row, "a")', errors: 1 },
    { code: 'import { omit as without } from "riocuru"; without(row, "id")', errors: 1 },
    { code: 'const { omit: without } = require("riocuru"); without(row, "id")', errors: 1 },
  ],
});

test("recommended rules distinguish omission, configuration and eager data", () =>
  pipe(
    () => new Linter(),
    callProp("verify",
      'map(({ id, ...row }) => row); pipe(omit("id", "secret"), save); omit(row, "id");',
      [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/no-manual-omit", "riocuru/no-eager-combinator"])),
  )());

test("variadic omit removes the configured paths from a plain record", () =>
  pipe(
    { id: 1, name: "Ada", secret: true },
    omit("id", "secret"),
    tap((row) => assert.deepEqual(row, { name: "Ada" })),
  ));
