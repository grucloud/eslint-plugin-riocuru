import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import pluck from "rubico/x/pluck.js";
import plugin from "../index.js";

const { pipe, tap } = rubico;
const name = "prefer-when-unless";
RuleTester.describe = describe;
RuleTester.it = it;

const error = (messageId, predicate, transform) => ({ messageId, data: { predicate, transform } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "switchCase([isEmpty, () => [], identity, extra])",
    "switchCase([isEmpty, identity, identity])",
    "switchCase([isEmpty, f, g])",
    "switchCase([isEmpty, identity])",
    "switchCase(branches)",
    "switchCase([isEmpty, identity, (a, b) => b])",
    "switchCase([isEmpty, identity, (...args) => args])",
    "switchCase([(a, b) => b, identity, f])",
    "switchCase([not(isEmpty, extra), identity, f])",
    "switchCase([isEmpty, identity, parseInt])",
    "map(switchCase([isString, fetch, identity]))",
    "map(switchCase([isString, structuredClone, identity]))",
    "switchCase([isEmpty, identity, Array])",
    "switchCase([isEmpty, identity, undefined])",
    { code: "switchCase([isEmpty, identity, process])", languageOptions: { globals: { process: "readonly" } } },
    { code: "switchCase([DEBUG, f, identity])", languageOptions: { globals: { DEBUG: "readonly" } } },
    'import { isToken } from "./crypto.js"; pipe(switchCase([isToken, identity, f]), g)',
    'import { isToken } from "./crypto.js"; pipe(data, map(switchCase([isToken, identity, f])))',
    'import { isToken } from "./crypto.js"; pipe(a, b, [switchCase([isToken, identity, f])])',
    'import { DEFAULTS } from "./config.js"; pipe(data, switchCase([isNil, DEFAULTS, identity]))',
    'import { make } from "./make.js"; pipe(data, switchCase([isEmpty, identity, make(1)]))',
    { code: "pipe(data, switchCase([isEmpty, identity, process]))", languageOptions: { globals: { process: "readonly" } } },
    'import { pipe } from "other"; import { isToken } from "./crypto.js"; pipe(data, switchCase([isToken, identity, f]))',
    'import { isToken } from "./crypto.js"; tap(switchCase([isToken, identity, f]))',
    "switchCase([isEmpty, identity, tap(f)])",
    "const f = (a, b) => b; switchCase([isEmpty, identity, f])",
    "const f = g; switchCase([isEmpty, identity, f])",
    "function f(a, b) {} switchCase([isEmpty, identity, f])",
    "const make = (cfg) => (a, b) => b; switchCase([isEmpty, identity, make(cfg)])",
    "const make = (cfg) => g(cfg); switchCase([isEmpty, identity, make(cfg)])",
    "function make(cfg) { return () => cfg } switchCase([isEmpty, identity, make(cfg)])",
    "switchCase([isEmpty, identity, make(cfg)])",
    "switchCase([isEmpty, identity, factories.make(cfg)])",
    'import switchCase from "other"; switchCase([isEmpty, identity, f])',
    "other.switchCase([isEmpty, identity, f])",
  ],
  invalid: [
    { code: "switchCase([isEmpty, f, identity])", errors: [error("when", "isEmpty", "f")] },
    { code: "switchCase([isEmpty, identity, f])", errors: [error("unless", "isEmpty", "f")] },
    { code: "switchCase([not(isEmpty), identity, f])", errors: [error("when", "isEmpty", "f")] },
    { code: "switchCase([not(isEmpty), f, identity])", errors: [error("unless", "isEmpty", "f")] },
    {
      code: 'switchCase([Array.isArray, identity, (x) => [x]])',
      errors: [error("unless", "Array.isArray", "(x) => [x]")],
    },
    {
      code: 'switchCase([isString, callProp("trim"), identity])',
      errors: [error("when", "isString", 'callProp("trim")')],
    },
    { code: 'switchCase([get("draft"), omit("draft"), identity])', errors: [error("when", 'get("draft")', 'omit("draft")')] },
    { code: "switchCase([isEmpty, identity, () => fallback])", errors: [error("unless", "isEmpty", "() => fallback")] },
    {
      code: `switchCase([
  get("headers.location"),
  identity,
  () =>
    reject(new Error("ACME server did not return a Location header.")),
])`,
      errors: [error("unless", 'get("headers.location")', '() => reject(new Error("ACME server did…')],
    },
    {
      code: "switchCase([isEmpty, identity, () => reject(new Error(message))])",
      errors: [error("unless", "isEmpty", "() => reject(new Error(message))")],
    },
    { code: "const f = (x) => x + 1; switchCase([isEmpty, identity, f])", errors: [error("unless", "isEmpty", "f")] },
    { code: 'import { switchCase as branch } from "rubico"; branch([isEmpty, f, identity])', errors: [error("when", "isEmpty", "f")] },
    { code: 'import same from "rubico/x/identity.js"; switchCase([isEmpty, f, same])', errors: [error("when", "isEmpty", "f")] },
    { code: "rubico.switchCase([isEmpty, f, identity])", errors: [error("when", "isEmpty", "f")] },
    { code: "switchCase([isNaN, () => 0, identity])", errors: [error("when", "isNaN", "() => 0")] },
    {
      code: 'import { isToken } from "./crypto.js"; pipe(data, switchCase([isToken, identity, () => reject(error)]))',
      errors: [error("unless", "isToken", "() => reject(error)")],
    },
    { code: "pipe(parse, switchCase([(a, b) => b, f, identity]))", errors: [error("when", "(a, b) => b", "f")] },
    {
      code: "function fail(error, input) {} pipe(data, [switchCase([not(isToken), fail, identity])])",
      errors: [error("unless", "isToken", "fail")],
    },
    {
      code: "const fail = (code) => (error, input) => code; pipe(data, switchCase([isEmpty, identity, fail(1)]))",
      errors: [error("unless", "isEmpty", "fail(1)")],
    },
    { code: "pipe([parse, switchCase([isEmpty, identity, fetch])])", errors: [error("unless", "isEmpty", "fetch")] },
    {
      code: "const fetchNonce = (cfg) => () => pipe(cfg, fetchHead); switchCase([not(isEmpty), identity, fetchNonce(cfg)])",
      errors: [error("when", "isEmpty", "fetchNonce(cfg)")],
    },
  ],
});

test("recommended rules suggest when and unless once each", () =>
  pipe(
    () => new Linter(),
    callProp(
      "verify",
      "pipe(xs, switchCase([isEmpty, identity, f])); pipe(x, switchCase([isString, f, identity]));",
      plugin.configs.recommended,
    ),
    pluck("message"),
    tap((messages) => assert.deepEqual(messages, [
      "Use unless(isEmpty, f) from rubico/x/unless.js.",
      "Use when(isString, f) from rubico/x/when.js.",
    ])),
  )());
