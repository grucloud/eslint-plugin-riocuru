import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import plugin from "../index.js";

const { map, pipe, tap } = rubico;
const name = "no-computed-callprop-argument";
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'callProp("close")',
    'callProp("end", payload)',
    "callProp(method, ...args)",
    'callProp("at", -1)',
    'callProp("at", offset + 1)',
    'callProp("slice", 0, -FINALIZE_SUFFIX.length)',
    'callProp("slice", start * 2, -(offset + width))',
    'callProp("set", `plain`, this.value, opts?.flag)',
    'callProp("writeHead", status, { ...headers, [key]: [null, , response.id] })',
    'callProp("once", event, () => send(body))',
    'callProp("once", event, function () { send(body) })',
    'pipe(body, [serialize, payload => pipe(res, [callProp("end", payload)])])',
    'import callProp from "other"; callProp("end", build())',
    'function run(callProp) { return callProp("end", makeBody()) }',
    'obj.callProp("end", compute())',
  ],
  invalid: pipe(
    [
      'callProp("end", serialize(body))',
      'tap(callProp("end", pipe(body, [switchCase([eq(identity, null), () => "", JSON.stringify])])))',
      'callProp("writeHead", status, { "Replay-Nonce": nextNonce(), ...headers })',
      'callProp("set", { nested: [1, { body: build() }] })',
      'callProp("send", { ...makeHeaders() })',
      'callProp("send", { [key()]: value })',
      'callProp("send", ...buildArgs())',
      'callProp("send", factory().value)',
      'callProp("send", table[getKey()])',
      'callProp("send", source?.read())',
      'callProp("connect", new URL(url))',
      'callProp("at", offset + next())',
      'callProp("slice", computeStart() + 1)',
      'callProp("slice", -getSuffix().length)',
      'callProp("end", `Hello ${user}`)',
      'callProp("write", override ?? build())',
      "callProp(resolveMethod(), value)",
      'import method from "rubico/x/callProp.js"; method("write", build())',
    ],
    [map((code) => ({ code, errors: [{ messageId: "computed" }] }))],
  ),
});

test("recommended config reports each computed argument once", () =>
  pipe([
    () => new Linter(),
    callProp("verify", 'callProp("send", a(), {x: b(), y: c()})', plugin.configs.recommended),
    tap((messages) => assert.equal(messages.length, 2)),
    tap((messages) => assert.equal(messages[0].ruleId, "rubico/no-computed-callprop-argument")),
    tap((messages) => assert.equal(messages[1].column, 23)),
  ])());

tester.run("consistent method wrapper advice", plugin.rules["no-method-wrapper"], {
  valid: [
    "x => x.at(offset + next())",
    "x => x.send({ ...makeHeaders() })",
    'x => x.on("open", () => x.read())',
  ],
  invalid: [
    { code: "x => x.at(-2)", errors: 1 },
    { code: "x => x.at(offset + 1)", errors: 1 },
  ],
});

test("recommended rules allow stages that capture a fixed method receiver", () =>
  pipe([
    () => new Linter(),
    callProp(
      "verify",
      `const end = (res) => (body) => res.end(body);
       const writeHead = (res, status) => (headers) => res.writeHead(status, headers);
       pipe(body, [JSON.stringify, end(res)]);
       pipe(headers, [writeHead(res, 204), callProp("end")]);`,
      plugin.configs.recommended,
    ),
    tap((messages) => assert.deepEqual(messages, [])),
  ])());
