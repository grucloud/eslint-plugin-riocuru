import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-get";
RuleTester.describe = describe;
RuleTester.it = it;

const selector = (path) => ({ messageId: "selector", data: { path } });
const call = ({ path, callee }) => ({ messageId: "call", data: { path, callee } });
const wrap = ({ path, call, name = "value" }) => ({ messageId: "wrap", data: { path, name, call } });
const logs = ({ path, callee }) => ({ messageId: "console", data: { path, callee } });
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
    "(x) => Boolean(x)",
    "(x) => Boolean(x.length)",
    "(x) => Boolean(x[key])",
    "(x) => x.f(x.a)",
    "(x) => f(x.a, x.b)",
    "(x) => o.f(x.a, 1)",
    "(x) => console.log(x.a, 1)",
    "(x) => f(1, x.a.b)",
    '(x) => assert.equal(x.status, "valid")',
    "const walk = (node) => walk(node.child, 1)",
    "(x) => f(x.length)",
    "(x) => f(...x.a)",
    "(x) => new F(x.a)",
    "(f) => f(f.a)",
    "(x) => f(y.a)",
    "const walk = (node) => walk(node.child)",
    "const early = (x) => later(x.a); const later = (a) => a;",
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
    { code: '(req) => Boolean(req.headers["x-amz-target"])', errors: [call({ path: '"headers.x-amz-target"', callee: "Boolean" })] },
    { code: "(x) => f(x?.a.b)", errors: [call({ path: '"a.b"', callee: "f" })] },
    { code: '(x) => f(x["a.b"])', errors: [call({ path: '["a.b"]', callee: "f" })] },
    { code: "const before = (a) => a; const after = (x) => before(x.a);", errors: [call({ path: '"a"', callee: "before" })] },
    { code: "function hoisted(a) { return a } const p = (x) => hoisted(x.a);", errors: [call({ path: '"a"', callee: "hoisted" })] },
    { code: 'import { parse } from "m"; const p = (x) => parse(x.body);', errors: [call({ path: '"body"', callee: "parse" })] },
    { code: "(f) => (x) => f(x.a)", errors: [call({ path: '"a"', callee: "f" })] },
    {
      code: 'const formType = /^a/i; const isForm = (req) => formType.test(req.headers["content-type"]);',
      errors: [wrap({ path: '"headers.content-type"', call: "formType.test(value)" })],
    },
    { code: "(x) => console.log(x?.a)", errors: [logs({ path: '"a"', callee: "console.log" })] },
    { code: "(error) => console.error(error.message)", errors: [logs({ path: '"message"', callee: "console.error" })] },
    { code: '(req) => console.log(req.headers["content-type"])', errors: [logs({ path: '"headers.content-type"', callee: "console.log" })] },
    { code: "(x) => logger.log(x.a)", errors: [wrap({ path: '"a"', call: "logger.log(value)" })] },
    { code: "(x) => o[f](x.a)", errors: [wrap({ path: '"a"', call: "o[f](value)" })] },
    { code: "(x) => o?.f(x.a)", errors: [wrap({ path: '"a"', call: "o?.f(value)" })] },
    { code: "(x) => o.p.f(x.a)", errors: [wrap({ path: '"a"', call: "o.p.f(value)" })] },
    { code: "(x) => this.f(x.a)", errors: [wrap({ path: '"a"', call: "this.f(value)" })] },
    { code: "(x) => f?.(x.a)", errors: [wrap({ path: '"a"', call: "f?.(value)" })] },
    { code: "(x) => value.f(x.a)", errors: [wrap({ path: '"a"', call: "value.f(x)", name: "x" })] },
    { code: "const p = (x) => later.f(x.a); const later = { f: (a) => a };", errors: [wrap({ path: '"a"', call: "later.f(value)" })] },
    { code: 'pipe(get("a"), get("b"))', errors: [merge('"a.b"')] },
    { code: 'pipe([f, get("a"), get("b.c")])', errors: [merge('"a.b.c"')] },
    { code: 'pipe(data, get("a"), get("b"), get("c"))', errors: [merge('"a.b"'), merge('"b.c"')] },
  ],
});
