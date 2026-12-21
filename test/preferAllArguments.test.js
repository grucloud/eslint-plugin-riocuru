import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-all-arguments";
const agent = "pipe(socket => agentRequest(socket, stream(socket)), login)";
const errors = [{ messageId: "preferAllArguments" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "pipe(all({ socket: identity, read: stream }), agentRequest)",
    "pipe(all([pipe(size, encodeUint32), identity]), Buffer.concat)",
    "x => f(x, x)",
    "x => f(x, y)",
    "x => f(x.id, x.name)",
    "x => f(g(x))",
    "x => f(x, g(other))",
    "x => f(x, g(x), option)",
    "x => f(x, 42)",
    "x => f(x, ...g(x))",
    "x => f(x, g(x, option))",
    "x => f(x, x.read())",
    "x => f(x, g?.(x))",
    "x => f?.(x, g(x))",
    "x => obj.f(x, g(x))",
    "x => x(x, g(x))",
    "x => f(x, x(x))",
    "x => f(x, pipe(x, a, y => use(x, y)))",
    "x => pipe(x, g(x))",
    "import { pipe as flow } from 'riocuru'; x => flow(x, g(x))",
    "x => eq(x, g(x))",
    "async x => f(x, g(x))",
    "(x, y) => f(x, g(x))",
    "({x}) => f(x, g(x))",
    "x => { return f(x, g(x)) }",
  ],
  invalid: [
    {
      code: agent,
      errors: [{ messageId: "preferAllArguments", data: { callee: "agentRequest" } }],
      output: null,
    },
    { code: "x => f(x, g(x))", errors },
    { code: "x => f(g(x), h(x))", errors },
    { code: "x => f(x, g(x), h(x))", errors },
    { code: "bytes => concatBytes(encodeUint32(bytes.length), bytes)", errors },
    { code: "pipe([x => f(x.id, g(x.name))])", errors },
    { code: "x => f(x, pipe(x, a, b))", errors },
    { code: "const send = (a, b) => () => a(b); x => send(x, g(x))", errors },
  ],
});

const reports = pipe((code) => new Linter().verify(code, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]), pluck("ruleId"));

test("recommended distinguishes positional arguments from object fields", () => {
  assert.deepEqual(reports(agent), ["riocuru/prefer-all-arguments"]);
  assert.deepEqual(reports("x => ({ x, y: g(x) })"), ["riocuru/prefer-all"]);
});
