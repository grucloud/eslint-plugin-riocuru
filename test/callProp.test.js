import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, map, pipe, tap } from "riocuru";
import plugin from "../index.js";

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
    'callProp("end", `Hello ${user}`)',
    'callProp("replace", `efs://${config.region}.`, "")',
    'callProp("match", new RegExp(`^${path}$`, "ig"))',
    'callProp("replace", new RegExp(providerConfig.region, "g"), "${config.region}")',
    'callProp("split", `${service}/`)',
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
      'tap(callProp("end", pipe(body, [switchCase(eq(identity, null), () => "", JSON.stringify)])))',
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
      'callProp("end", `Hello ${format(user)}`)',
      'callProp("replace", new RegExp(config.accountId(), "g"), "")',
      'callProp("match", new RegExp(`^${plural(type)}$`))',
      'callProp("match", new RegExp(`^${`${prefix()}`}$`))',
      'callProp("match", new Pattern(value))',
      'callProp("write", override ?? build())',
      "callProp(resolveMethod(), value)",
      'import { callProp as method } from "riocuru"; method("write", build())',
    ],
    map((code) => ({ code, errors: [{ messageId: "computed" }] }))
  ),
});

test("recommended config reports each computed argument once", () =>
  pipe(
    () => new Linter(),
    callProp("verify", 'callProp("send", a(), {x: b(), y: c()})', [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    tap((messages) => assert.equal(messages.length, 2)),
    tap((messages) => assert.equal(messages[0].ruleId, "riocuru/no-computed-callprop-argument")),
    tap((messages) => assert.equal(messages[1].column, 23)),
  )());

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
  pipe(
    () => new Linter(),
    callProp(
      "verify",
      `const end = (res) => (body) => res.end(body);
       const writeHead = (res, status) => (headers) => res.writeHead(status, headers);
       pipe(body, JSON.stringify, end(res));
       pipe(headers, writeHead(res, 204), callProp("end"));`,
      [...plugin.configs.recommended, { rules: { "no-undef": "off" } }],
    ),
    tap((messages) => assert.deepEqual(messages, [])),
  )());

tester.run("method wrappers inside comparisons", plugin.rules["no-method-wrapper"], {
  valid: [
    'eq(callProp("get", "Version"), "2011-06-15")',
    'p => eq(p.get("a"), p.get("b"))',
    'p => eq(p.get("a"), p.expected)',
    'p => eq(p.get(p.key), "value")',
    'p => eq(p.get(key()), 0)',
    'p => eq(p.get("a"), get("b"))',
    'p => eq(p.get("a"), () => 1)',
    'const limit = x => x; p => gt(limit, p.count())',
    'let limit = 5; p => gt(p.count(), limit)',
    'p => eq(p.get("a"), unknown)',
    'p => eq(p.at(0), 1)',
    'p => eq(p[key](), 0)',
    'p => eq(other.get("a"), 0)',
    'p => eq(p.get("a"), 1, 2)',
    'p => custom.eq(p.get("a"), 1)',
    'function compare(eq) { return p => eq(p.count(), 1) }',
    'import { eq } from "other"; p => eq(p.count(), 1)',
    'async p => eq(p.count(), 1)',
    'p => eq(p?.count(), 1)',
    'p => eq(p.count(), `value ${p.id}`)',
    'p => eq(p.count(), -p.limit)',
    'p => eq(p.count(), !true)',
  ],
  invalid: [
    {
      code: 'params => eq(params.get("Version"), "2011-06-15")',
      errors: [{ message: 'Use eq(callProp("get", "Version"), "2011-06-15") with callProp from riocuru instead of wrapping the comparison in an arrow.' }],
    },
    { code: 'p => gt(p.count(), 1)', errors: [{message: /gt\(callProp\("count"\), 1\)/}] },
    { code: 'p => gte(p.indexOf("x", 2), -1)', errors: [{message: /gte\(callProp\("indexOf", "x", 2\), -1\)/}] },
    { code: 'p => lt(5, p.count())', errors: [{message: /lt\(5, callProp\("count"\)\)/}] },
    { code: 'const max = 2; p => lte(p.count(), max)', errors: 1 },
    { code: 'import { eq as same } from "riocuru"; p => same(p.get(key), null)', errors: [{message: /same\(callProp/}] },
    { code: 'p => riocuru.eq(p.has("a"), true)', errors: 1 },
    { code: 'p => eq(p.get("DryRun"), `true`)', errors: 1 },
  ],
});
