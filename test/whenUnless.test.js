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
    { code: "const f = (x) => x + 1; switchCase([isEmpty, identity, f])", errors: [error("unless", "isEmpty", "f")] },
    { code: 'import { switchCase as branch } from "rubico"; branch([isEmpty, f, identity])', errors: [error("when", "isEmpty", "f")] },
    { code: 'import same from "rubico/x/identity.js"; switchCase([isEmpty, f, same])', errors: [error("when", "isEmpty", "f")] },
    { code: "rubico.switchCase([isEmpty, f, identity])", errors: [error("when", "isEmpty", "f")] },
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
