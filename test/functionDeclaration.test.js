import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "declaration", type: "FunctionDeclaration" }];

tester.run("no-function-declaration", plugin.rules["no-function-declaration"], {
  valid: [
    "const inc = x => x + 1",
    "export const encode = pipe(Buffer.from, prefixLength)",
    "const obj = { read() { return this.data } }",
    "class Reader { read() { return this.data } }",
    "const named = function named() { return this.value }",
    "export default pipe(f, g)",
    "function* values() { yield 1 }",
    "export default function* () { yield 1 }",
    "async function* values() { yield 1 }",
  ],
  invalid: [
    { code: "function inc(x) { return x + 1 }", errors },
    { code: "export function str(value) { const b = Buffer.from(value); return join(uint(b.length), b) }", errors },
    { code: "export default function () {}", errors },
    { code: "export default function read() {}", errors },
    { code: "const setup = () => { function nested() {} }", errors },
    { code: "async function load() {}", errors },
    { code: "function* values() { function inner() {} yield 1 }", errors },
    { code: "function a() { function b() {} }", errors: [...errors, ...errors] },
  ],
});

test("recommended config flags declarations", () =>
  assert.equal(plugin.configs.recommended[0].rules["riocuru/no-function-declaration"], "error"));
