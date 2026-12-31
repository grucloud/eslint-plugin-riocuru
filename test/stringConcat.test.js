import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

const concat = [{ messageId: "concat" }];

tester.run("no-string-concat", plugin.rules["no-string-concat"], {
  valid: [
    "(action) => `, operations.${action}.token`",
    "a + b",
    "count + 1",
    "x + ''",
    "a - 'b'",
    // Only a long text over several lines
    "const usage = 'a long text ' + 'which goes on';",
    "const usage = 'a long text ' + `which goes on ${here} ` + 'and on';",
    // A template would have to escape these ones
    "(resource) => () => '`' + resource + '`'",
    "const code = a + '${' + name + '}';",
    // no-template-prepend-append recommends prepend(...) and append(...)
    "(x) => 'a' + x",
    "(x) => x + 'b'",
    "(x) => base + '/' + x",
  ],
  invalid: [
    { code: '(action) => ", operations." + action + ".token"', errors: concat },
    { code: "const url = host + '/' + path;", errors: concat },
    { code: "assert(ok, 'Invalid ' + text);", errors: concat },
    { code: "const SEPARATOR = '/'; const path = dir + SEPARATOR + name;", errors: concat },
    { code: "const path = dir + ('/' + name);", errors: concat },
    { code: "'a' + `b${c}` + d", errors: concat },
    { code: "count + 1 + 'px'", errors: concat },
    { code: "({ x }) => x + '.js'", errors: concat },
    { code: "(a, b) => a + '/' + b", errors: concat },
    { code: "(id) => 'x' + id + id", errors: concat },
    // A part computed at each call: prepend(...) would compute it once
    { code: "(x) => getPrefix() + '/' + x", errors: concat },
    // One error for each string
    { code: "'a' + f('b' + c)", errors: [...concat, ...concat] },
  ],
});

const call = ({ callee, param }) => [{ messageId: "call", data: { callee, param } }];

tester.run("no-call-in-template", plugin.rules["no-call-in-template"], {
  valid: [
    "pipe(JSON.stringify, (json) => `token:${json},`)",
    "(name) => `token:${name},`",
    "(name) => JSON.stringify(name)",
    "(x) => f(x) + g",
    "(name) => `${f(name)}:${name}`",
    "(name) => `${f(name, 1)}`",
    "(name) => `${f(other)}${name}`",
    "(name) => `${f('a')}${name}`",
    "(name) => `${list.map((item) => f(name))}`",
    "(a, b) => `${f(a)}`",
    "({ name }) => `${f(name)}`",
    // The method can need its object
    "(name) => `${config.toName(name)}!`",
    "(name) => `${name.trim()}!`",
    // The function has no value yet when the stage would read it
    "const render = (x) => `[${render(x)}]`;",
    "const render = (x) => `[${later(x)}]`; const later = (x) => x.a;",
  ],
  invalid: [
    { code: '(name) => "token:" + JSON.stringify(name) + ","', errors: call({ callee: "JSON.stringify", param: "name" }) },
    { code: "(name) => `token:${JSON.stringify(name)},`", errors: call({ callee: "JSON.stringify", param: "name" }) },
    { code: "(value) => `${prefix}${render(value)};`", errors: call({ callee: "render", param: "value" }) },
    { code: "(value) => 'a' + `b${c + render(value)}`", errors: call({ callee: "render", param: "value" }) },
    { code: "const render = (x) => x.a; const show = (x) => `[${render(x)}]`;", errors: call({ callee: "render", param: "x" }) },
    { code: "const show = (x) => () => (y) => `[${render(y)}]`; const render = (x) => x.a;", errors: call({ callee: "render", param: "y" }) },
  ],
});
