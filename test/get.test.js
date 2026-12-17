import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-get";
RuleTester.describe = describe;
RuleTester.it = it;

const selector = (path) => ({ messageId: "selector", data: { path } });
const merge = (path) => ({ messageId: "merge", data: { path } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "(x) => x",
    "(x) => x.length",
    "(x) => x.items.length",
    "(x) => x[0]",
    "(x) => x[key]",
    "(x) => x.a()",
    "(x) => y.a",
    "(x) => x.a ?? fallback",
    "(x, index) => x.a",
    "async (x) => x.a",
    "function f(x) { return x.a }",
    "({ a = 1 }) => a",
    "({ a, b }) => a",
    "({ a: { b } }) => a",
    "({ ...rest }) => rest",
    "({ [key]: value }) => value",
    "({ 0: first }) => first",
    "([first]) => first",
    'pipe(get("a", fallback), get("b"))',
    'pipe(get(path), get("b"))',
    'pipe(get(["a"]), get("b"))',
    'pipe(get("a"), f, get("b"))',
    'import { get } from "lodash"; pipe(get("a"), get("b"))',
    'other.pipe(get("a"), get("b"))',
  ],
  invalid: [
    { code: "(x) => x.a", errors: [selector('"a"')] },
    { code: "(x) => x.a.b", errors: [selector('"a.b"')] },
    { code: "(x) => x?.a?.b", errors: [selector('"a.b"')] },
    { code: '(x) => x["a-b"]', errors: [selector('"a-b"')] },
    { code: '(x) => x["a.b"]', errors: [selector('["a.b"]')] },
    { code: '(x) => x.a["b[0]"]', errors: [selector('["a","b[0]"]')] },
    { code: "({ a }) => a", errors: [selector('"a"')] },
    { code: '({ "a": b }) => b', errors: [selector('"a"')] },
    { code: "({ a: { b: { c } } }) => c", errors: [selector('"a.b.c"')] },
    { code: 'pipe(get("a"), get("b"))', errors: [merge('"a.b"')] },
    { code: 'pipe([f, get("a"), get("b.c")])', errors: [merge('"a.b.c"')] },
    { code: 'pipe(data, get("a"), get("b"), get("c"))', errors: [merge('"a.b"'), merge('"b.c"')] },
  ],
});
