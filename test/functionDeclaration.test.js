import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const declaration = ([column, endColumn]) => ({
  messageId: "declaration",
  line: 1,
  column,
  endLine: 1,
  endColumn,
});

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
    { code: "function inc(x) { return x + 1 }", errors: [declaration([1, 33])] },
    { code: "export function str(value) { const b = Buffer.from(value); return join(uint(b.length), b) }", errors: [declaration([8, 92])] },
    { code: "export default function () {}", errors: [declaration([16, 30])] },
    { code: "export default function read() {}", errors: [declaration([16, 34])] },
    { code: "const setup = () => { function nested() {} }", errors: [declaration([23, 43])] },
    { code: "async function load() {}", errors: [declaration([1, 25])] },
    { code: "function* values() { function inner() {} yield 1 }", errors: [declaration([22, 41])] },
    { code: "function a() { function b() {} }", errors: [declaration([1, 33]), declaration([16, 31])] },
  ],
});

test("recommended config flags declarations", () =>
  assert.equal(plugin.configs.recommended[0].rules["riocuru/no-function-declaration"], "error"));
