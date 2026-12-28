import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "no-multiple-params";
RuleTester.describe = describe;
RuleTester.it = it;

const error = { messageId: "multipleParams" };
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "const readField = ({ bytes, cursor }) => pipe(a, f);",
    "const f = (x) => x;",
    "const f = () => 1;",
    "const f = (...args) => args;",
    "const f = (a, b) => ({ c, d }) => pipe(a, b, c, d);",
    "const f = (a, b) => (c) => a + b + c;",
    "const f = (a, b) => function (c) { return c; };",
    "map((item, index) => item + index);",
    "reduce((acc, x) => acc + x, 0);",
    "tryCatch(f, (err, input) => recover(err, input));",
    "new Promise((resolve, reject) => resolve(1));",
    "const handler = { get: (target, name, receiver) => target[name] };",
    "new Proxy({}, { set(target, prop, value) { target[prop] = value; return true; } });",
    // Only a callback which gets two arguments
    "const add = (acc, x) => acc + x; const sum = reduce(add, 0);",
    "const add = (acc, x) => acc + x; const sum = reduceRight(add, 0);",
    "const add = (acc, x) => acc + x; pipe(xs, scan(add, 0)); pipe(ys, reduce(add, 0));",
    "const recover = (error, input) => log(error, input); const read = tryCatch(parse, recover);",
    "function add(acc, x) { return acc + x; } const sum = reduce(add, 0);",
    "const sum = reduce(add, 0); function add(acc, x) { return acc + x; }",
  ],
  invalid: [
    // Also called, exported, or passed where one argument is expected
    { code: "const add = (acc, x) => acc + x; const sum = reduce(add, 0); add(1, 2);", errors: [error] },
    { code: "export const add = (acc, x) => acc + x; const sum = reduce(add, 0);", errors: [error] },
    { code: "export function add(acc, x) { return acc + x; } const sum = reduce(add, 0);", errors: [error] },
    { code: "const add = (acc, x) => acc + x; const sum = reduce(add, 0); export { add };", errors: [error] },
    { code: "const start = (a, b) => a + b; const sum = reduce(add, start);", errors: [error] },
    { code: "const read = (a, b) => a + b; const run = tryCatch(read, recover);", errors: [error] },
    { code: "const add = (a, b) => a + b; use(add);", errors: [error] },
    { code: "const reduce = f; const add = (a, b) => a + b; reduce(add, 0);", errors: [error] },
    { code: "const add = (options) => (acc, x) => acc + x; const sum = reduce(add({}), 0);", errors: [error] },
    { code: "const readField = (bytes, cursor) => pipe(a, f);", errors: [error] },
    { code: "const f = (a, b) => a + b;", errors: [error] },
    { code: "const f = (a, b) => (c, d) => pipe(a, b, c, d);", errors: [error] },
    { code: "function readField(bytes, cursor) { return bytes[cursor]; }", errors: [error] },
    { code: "const readField = function (bytes, cursor) { return bytes[cursor]; };", errors: [error] },
    { code: "((a, b) => a + b)(1, 2);", errors: [error] },
  ],
});
