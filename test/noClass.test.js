import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "noClass" }];

tester.run("no-class", plugin.rules["no-class"], {
  valid: [
    "const encode = pipe(Buffer.from, prependByteLength)",
    "export const reader = data => ({ readByte: offset => data.readUInt8(offset) })",
    "const labels = { class: 'first' }",
    "const files = new Map()",
    "import { Client } from 'sdk'; const client = new Client(options)",
  ],
  invalid: [
    { code: "class Reader {}", errors },
    { code: "export class Reader { #offset = 0; }", errors },
    { code: "export default class extends Base {}", errors },
    { code: "const Reader = class {}", errors },
    { code: "const Reader = class Named extends Base {}", errors },
    { code: "const make = () => class {}", errors },
    { code: "class Outer { static Inner = class {} }", errors: [...errors, ...errors] },
  ],
});

test("recommended config rejects classes", () =>
  assert.equal(plugin.configs.recommended[0].rules["riocuru/no-class"], "error"));
