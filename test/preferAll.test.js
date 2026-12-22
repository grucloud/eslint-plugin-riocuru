import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { map, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-all";
const agentKey = "key => ({ key, algorithm: pipe(key, createSshReader, readSshText) })";
const keyPair = "privateKey => ({ privateKey, publicKey: createPublicKey(privateKey) })";

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "all({ key: identity, algorithm: pipe(createSshReader, readSshText) })",
    "x => ({ x, y: pipe(x) })",
    "x => ({ x, y: pipe(f, g) })",
    "x => ({ x, y: pipe(other, f, g) })",
    "x => ({ x, y: pipe(x, f, v => combine(v, x)) })",
    "({ id, name }) => ({ id, label: pipe(name, format(id)) })",
    "x => ({ x, y: pipe(x, [f, x]) })",
    "x => ({ x, y: pipe?.(x, f) })",
    "import { pipe } from 'other'; x => ({ x, y: pipe(x, f) })",
    "const make = pipe => x => ({ x, y: pipe(x, f) })",
    "(peer) => ({ wire, peer, local: 0 })",
    "x => ({ x, active: true })",
    "(two) => ({ root, one, two })",
    "data => ({ data, tx })",
    "all({ privateKey: identity, publicKey: createPublicKey })",
    "x => ({ x })",
    "x => ({ id: x.id, name: x.name })",
    "({ id, name }) => ({ id, name })",
    "x => ({ id: x.id, active: true })",
    "({ id }) => ({ id, active })",
    "x => ({ a: 1, b: 2 })",
    "async x => ({ x, y: f(x) })",
    "(x, y) => ({ x, y })",
    "({ x = 1 }) => ({ x, y: f(x) })",
    "x => ({ ...x, y: f(x) })",
    "x => ({ x, x: f(x) })",
    "x => ({ x, [key]: f(x) })",
    "x => ({ x, y: x[key] })",
    "x => ({ x, y: x?.id })",
    "x => ({ x, y: x.read() })",
    "x => ({ x, y: f(x, 1) })",
    "x => ({ x, y: f(other) })",
    "x => ({ x, y: x(x) })",
    "x => ({ x, y: /abc/ })",
    "const fn = () => 1; x => ({ x, fn })",
    "pipe(() => ({ a: 1, b: 2 }), f)",
    "pipe(() => ({ a, b }), f)",
    "pipe(() => ({ fn: get('id') }), run)",
    "pipe(() => ({ fn: pipe(get('a'), g) }), run)",
    "pipe(() => ({ ...base, a: compute(x) }), f)",
    "pipe(() => ({}), f)",
    "pipe(async () => ({ a: compute(x) }), f)",
    "const make = () => ({ a: compute(x), b })",
  ],
  invalid: pipe([
    keyPair,
    agentKey,
    "x => ({ x, y: pipe(x, f) })",
    "x => ({ id: x.id, label: pipe(x.name, trim, upper) })",
    "x => ({ x, y: pipe(x, [f, g]) })",
    "x => ({ a: pipe(x, f, g), b: pipe(x, h, i) })",
    "({ key: bytes }) => ({ bytes, algorithm: pipe(bytes, read, decode) })",
    "import { pipe as flow } from 'riocuru'; x => ({ x, y: flow(x, f, g) })",
    "x => ({ x, y: riocuru.pipe(x, f, g) })",
    "x => ({ x, y: pipe(x, f, x => g(x)) })",
    "x => ({ first: read(x), second: read(x) })",
    "x => ({ id: x.id, label: x.user.name })",
    "x => ({ id: x.id, ready: true, code: 0 })",
    "({ id: userId, name }) => ({ userId, label: format(name) })",
    "pipe(input, value => ({ value, checksum: hash(value), path }))",
    "pipe(() => ({ text: format(title), command }), run)",
    "pipe([() => ({ a: compute(x), b: 1 }), send])",
  ], map((code) => ({ code, errors: [{ messageId: "preferAll" }], output: null }))),
});

const reports = pipe((code) => new Linter().verify(code, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]), pluck("ruleId"));

test("recommended reports each projection once", () => {
  assert.deepEqual(reports("(peer) => ({ wire, peer, local: 0 })"), []);
  assert.deepEqual(reports(agentKey), ["riocuru/prefer-all"]);
  assert.deepEqual(reports(keyPair), ["riocuru/prefer-all"]);
  assert.deepEqual(reports("x => ({ id: x.id, name: x.name })"), ["riocuru/no-manual-pick"]);
  assert.deepEqual(reports("x => ({ id: x.id, active: true })"), ["riocuru/no-manual-pick"]);
});
