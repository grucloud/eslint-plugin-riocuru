import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-string";
const rule = plugin.rules[name];
const example = (code) => ({ code, output: null, errors: [{ messageId: "prefer" }] });

test("prefer-string is a recommended error without an automatic edit", () => {
  assert.equal(plugin.configs.recommended[0].rules["riocuru/prefer-string"], "error");
  assert.equal(rule.meta.fixable, undefined);
});

new RuleTester().run(name, rule, {
  valid: [
    "pipe(Buffer.concat, String)",
    'callProp("toString", "hex")',
    'callProp("toString", 16)',
    'callProp("toString", ...args)',
    'callProp("toJSON")',
    "callProp(toString)",
    "callProp()",
    "callProp(...args)",
    'get("toString")',
    "value.toString()",
    'import { callProp } from "other"; callProp("toString")',
  ],
  invalid: [
    example('callProp("toString")'),
    example('pipe(Buffer.concat, callProp("toString"))'),
    example('evolve({ start: callProp("toString") })'),
    example('import { callProp as invoke } from "riocuru"; invoke("toString")'),
    example('import * as r from "riocuru"; r.callProp("toString")'),
  ],
});
