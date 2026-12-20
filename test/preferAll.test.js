import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { map, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-all";
const keyPair = "privateKey => ({ privateKey, publicKey: createPublicKey(privateKey) })";

new RuleTester().run(name, plugin.rules[name], {
  valid: [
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
  ],
  invalid: pipe([
    keyPair,
    "x => ({ first: read(x), second: read(x) })",
    "x => ({ id: x.id, label: x.user.name })",
    "x => ({ id: x.id, ready: true, code: 0 })",
    "({ id: userId, name }) => ({ userId, label: format(name) })",
    "pipe(input, value => ({ value, checksum: hash(value), path }))",
  ], map((code) => ({ code, errors: [{ messageId: "preferAll" }], output: null }))),
});

const reports = pipe((code) => new Linter().verify(code, plugin.configs.recommended), pluck("ruleId"));

test("recommended reports each projection once", () => {
  assert.deepEqual(reports("(peer) => ({ wire, peer, local: 0 })"), []);
  assert.deepEqual(reports(keyPair), ["riocuru/prefer-all"]);
  assert.deepEqual(reports("x => ({ id: x.id, name: x.name })"), ["riocuru/no-manual-pick"]);
  assert.deepEqual(reports("x => ({ id: x.id, active: true })"), ["riocuru/no-manual-pick"]);
});
