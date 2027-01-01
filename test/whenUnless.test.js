import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

const name = "prefer-when-unless";
RuleTester.describe = describe;
RuleTester.it = it;

const error = ({ messageId, predicate, transform }) => ({ messageId, data: { predicate, transform } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "switchCase(isEmpty, () => [], identity, extra)",
    "switchCase(isEmpty, identity, identity)",
    "switchCase(isEmpty, f, g)",
    "switchCase(isEmpty, identity)",
    "switchCase(branches)",
    "switchCase(isEmpty, identity, (a, b) => b)",
    "switchCase(isEmpty, identity, (...args) => args)",
    "switchCase((a, b) => b, identity, f)",
    "switchCase(not(isEmpty, extra), identity, f)",
    "switchCase(isEmpty, identity, parseInt)",
    "map(switchCase(isString, fetch, identity))",
    "map(switchCase(isString, structuredClone, identity))",
    "switchCase(isEmpty, identity, Array)",
    "switchCase(isEmpty, identity, undefined)",
    { code: "switchCase(isEmpty, identity, process)", languageOptions: { globals: { process: "readonly" } } },
    { code: "switchCase(DEBUG, f, identity)", languageOptions: { globals: { DEBUG: "readonly" } } },
    'import { isToken } from "./crypto.js"; pipe(switchCase(isToken, identity, f), g)',
    'import { isToken } from "./crypto.js"; pipe(data, map(switchCase(isToken, identity, f)))',
    'import { isToken } from "./crypto.js"; pipe(a, b, [switchCase(isToken, identity, f)])',
    'import { DEFAULTS } from "./config.js"; pipe(data, switchCase(isNil, DEFAULTS, identity))',
    'import { make } from "./make.js"; pipe(data, switchCase(isEmpty, identity, make(1)))',
    { code: "pipe(data, switchCase(isEmpty, identity, process))", languageOptions: { globals: { process: "readonly" } } },
    'import { pipe } from "other"; import { isToken } from "./crypto.js"; pipe(data, switchCase(isToken, identity, f))',
    'import { isToken } from "./crypto.js"; tap(switchCase(isToken, identity, f))',
    "switchCase(isEmpty, identity, tap(f))",
    "const f = (a, b) => b; switchCase(isEmpty, identity, f)",
    "const f = g; switchCase(isEmpty, identity, f)",
    "function f(a, b) {} switchCase(isEmpty, identity, f)",
    "const make = (cfg) => (a, b) => b; switchCase(isEmpty, identity, make(cfg))",
    "const make = (cfg) => g(cfg); switchCase(isEmpty, identity, make(cfg))",
    "function make(cfg) { return () => cfg } switchCase(isEmpty, identity, make(cfg))",
    "switchCase(isEmpty, identity, make(cfg))",
    "switchCase(isEmpty, identity, factories.make(cfg))",
    'import switchCase from "other"; switchCase(isEmpty, identity, f)',
    "other.switchCase(isEmpty, identity, f)",
    "switchCase(isEmpty, identity, pipe((a, b) => b, f))",
    "switchCase(isEmpty, identity, pipe([(a, b) => b, f]))",
    "switchCase(isEmpty, identity, pipe(tap(f), g))",
    "switchCase(isEmpty, identity, pipe(rows, map(f)))",
    "switchCase(isEmpty, identity, pipe(rows, [map(f)]))",
    "switchCase(isEmpty, identity, pipe(...stages))",
    "switchCase(isEmpty, identity, pipe())",
    'import { pipe } from "other"; switchCase(isEmpty, identity, pipe(prepend("["), f))',
  ],
  invalid: [
    { code: "switchCase(isEmpty, f, identity)", errors: [error({ messageId: "when", predicate: "isEmpty", transform: "f" })] },
    { code: "switchCase(isEmpty, identity, f)", errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "f" })] },
    { code: "switchCase(not(isEmpty), identity, f)", errors: [error({ messageId: "when", predicate: "isEmpty", transform: "f" })] },
    { code: "switchCase(not(isEmpty), f, identity)", errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "f" })] },
    {
      code: 'switchCase(Array.isArray, identity, (x) => [x])',
      errors: [error({ messageId: "unless", predicate: "Array.isArray", transform: "(x) => [x]" })],
    },
    {
      code: 'switchCase(isString, callProp("trim"), identity)',
      errors: [error({ messageId: "when", predicate: "isString", transform: 'callProp("trim")' })],
    },
    { code: 'switchCase(get("draft"), omit("draft"), identity)', errors: [error({ messageId: "when", predicate: 'get("draft")', transform: 'omit("draft")' })] },
    { code: "switchCase(isEmpty, identity, () => fallback)", errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "() => fallback" })] },
    {
      code: `switchCase(
  get("headers.location"),
  identity,
  () =>
    reject(new Error("ACME server did not return a Location header.")),
)`,
      errors: [error({ messageId: "unless", predicate: 'get("headers.location")', transform: '() => reject(new Error("ACME server did…' })],
    },
    {
      code: "switchCase(isEmpty, identity, () => reject(new Error(message)))",
      errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "() => reject(new Error(message))" })],
    },
    { code: "const f = (x) => x + 1; switchCase(isEmpty, identity, f)", errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "f" })] },
    { code: 'import { switchCase as branch } from "riocuru"; branch(isEmpty, f, identity)', errors: [error({ messageId: "when", predicate: "isEmpty", transform: "f" })] },
    { code: 'import { identity as same } from "riocuru"; switchCase(isEmpty, f, same)', errors: [error({ messageId: "when", predicate: "isEmpty", transform: "f" })] },
    { code: "riocuru.switchCase(isEmpty, f, identity)", errors: [error({ messageId: "when", predicate: "isEmpty", transform: "f" })] },
    {
      code: `import { append, callProp, identity, pipe, prepend, switchCase } from "riocuru";
switchCase(callProp("includes", ":"), pipe(prepend("["), append("]")), identity)`,
      errors: [error({ messageId: "when", predicate: 'callProp("includes", ":")', transform: 'pipe(prepend("["), append("]"))' })],
    },
    {
      code: 'import { identity, includes, prepend, switchCase } from "riocuru"; switchCase(includes(":"), identity, prepend("mailto:"))',
      errors: [error({ messageId: "unless", predicate: 'includes(":")', transform: 'prepend("mailto:")' })],
    },
    {
      code: 'switchCase(pipe(get("id"), isEmpty), identity, pipe([pipe(get("id"), f), g]))',
      errors: [error({ messageId: "unless", predicate: 'pipe(get("id"), isEmpty)', transform: 'pipe([pipe(get("id"), f), g])' })],
    },
    {
      code: 'const clean = pipe((x) => x.id, f); switchCase(isEmpty, identity, clean)',
      errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "clean" })],
    },
    {
      code: 'import { identity, isString, switchCase, trim } from "riocuru"; switchCase(isString, trim, identity)',
      errors: [error({ messageId: "when", predicate: "isString", transform: "trim" })],
    },
    {
      code: 'import { identity, isNil, switchCase } from "riocuru"; switchCase(isNil, () => "", identity)',
      errors: [error({ messageId: "when", predicate: "isNil", transform: '() => ""' })],
    },
    {
      code: 'import { identity, isNil, pipe, switchCase } from "riocuru"; switchCase(pipe(isNil, f), g, identity)',
      errors: [error({ messageId: "when", predicate: "pipe(isNil, f)", transform: "g" })],
    },
    { code: "switchCase(isNaN, () => 0, identity)", errors: [error({ messageId: "when", predicate: "isNaN", transform: "() => 0" })] },
    {
      code: 'import { isToken } from "./crypto.js"; pipe(data, switchCase(isToken, identity, () => reject(error)))',
      errors: [error({ messageId: "unless", predicate: "isToken", transform: "() => reject(error)" })],
    },
    { code: "pipe(parse, switchCase((a, b) => b, f, identity))", errors: [error({ messageId: "when", predicate: "(a, b) => b", transform: "f" })] },
    {
      code: "function fail(error, input) {} pipe(data, [switchCase(not(isToken), fail, identity)])",
      errors: [error({ messageId: "unless", predicate: "isToken", transform: "fail" })],
    },
    {
      code: "const fail = (code) => (error, input) => code; pipe(data, switchCase(isEmpty, identity, fail(1)))",
      errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "fail(1)" })],
    },
    { code: "pipe([parse, switchCase(isEmpty, identity, fetch)])", errors: [error({ messageId: "unless", predicate: "isEmpty", transform: "fetch" })] },
    {
      code: "const fetchNonce = (cfg) => () => pipe(cfg, fetchHead); switchCase(not(isEmpty), identity, fetchNonce(cfg))",
      errors: [error({ messageId: "when", predicate: "isEmpty", transform: "fetchNonce(cfg)" })],
    },
  ],
});

test("recommended rules suggest when and unless once each", pipe(
    () => new Linter(),
    callProp(
      "verify",
      "pipe(xs, switchCase(isEmpty, identity, f)); pipe(x, switchCase(isString, f, identity));",
      [...plugin.configs.recommended, { rules: { "no-undef": "off" } }],
    ),
    pluck("message"),
    tap((messages) => assert.deepEqual(messages, [
      "Use unless(isEmpty, f) from riocuru.",
      "Use when(isString, f) from riocuru.",
    ])),
  ));
