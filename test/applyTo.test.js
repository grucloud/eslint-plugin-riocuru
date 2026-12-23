import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-apply-to";
RuleTester.describe = describe;
RuleTester.it = it;

const error = (arg) => ({ messageId: "preferApplyTo", data: { arg } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "applyTo(x)",
    "applyTo()",
    "fn => fn?.()",
    "fn => fn.run()",
    "async fn => fn()",
    "() => fn()",
    "fn => other()",
    "(fn, x) => fn()",
    "fn => fn(a, b)",
    "fn => fn(...args)",
    "fn => fn?.(x)",
    "fn => fn(fn)",
    "fn => fn(fn.name)",
    "fn => fn(getValue())",
    "fn => fn({})",
    "fn => fn([])",
    "fn => fn(/a/g)",
    "fn => fn(ctx?.req)",
    "fn => fn(obj[k])",
    "async fn => fn(x)",
    "(fn, x) => fn(x)",
    "({ fn }) => fn(x)",
    "x => handler(x)",
    "fn => fn(`${a}`)",
  ],
  invalid: [
    { code: "fn => fn()", errors: [error("")] },
    { code: "when(isFunction, (value) => value())", errors: [error("")] },
    { code: "unless(isString, (value) => value())", errors: [error("")] },
    { code: "handler => handler(x)", errors: [error("x")] },
    { code: 'fn => fn("ok")', errors: [error('"ok"')] },
    { code: "fn => fn(42)", errors: [error("42")] },
    { code: "fn => fn(-1)", errors: [error("-1")] },
    { code: "fn => fn(`ok`)", errors: [error("`ok`")] },
    { code: "handler => handler(ctx.req)", errors: [error("ctx.req")] },
    { code: "handler => handler(a.b.c)", errors: [error("a.b.c")] },
  ],
});
