import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-evolve";
const rule = plugin.rules[name];
const example = ({ code, fields }) => ({
  code,
  output: null,
  errors: [{ messageId: "prefer", data: { fields } }],
});

test("prefer-evolve is a recommended warning without an automatic edit", () => {
  assert.equal(plugin.configs.recommended[0].rules["riocuru/prefer-evolve"], "warn");
  assert.equal(rule.meta.fixable, undefined);
});

new RuleTester().run(name, rule, {
  valid: [
    "evolve({ name: trim })",
    "assign({})",
    "assign(fields)",
    "assign()",
    "assign({ name: trim })",
    // Another field, or several
    'assign({ total: pipe(get("price"), double) })',
    "assign({ total: ({ price }) => double(price) })",
    "assign({ price: ({ price, quantity }) => price * quantity })",
    "assign({ price: ({ price, ...rest }) => f(price, rest) })",
    "assign({ price: ({ ...price }) => f(price) })",
    "assign({ price: (row) => double(row.price) })",
    "assign({ price: () => 1 })",
    "assign({ price: ({ price }, index) => price * index })",
    "assign({ price: function ({ price }) { return this.rate * price; } })",
    // One field reads the others
    'assign({ name: pipe(get("name"), trim), total: ({ price, quantity }) => price * quantity })',
    // A default value applies to a missing field, which evolve skips
    'assign({ name: pipe(get("name", ""), trim) })',
    'assign({ name: ({ name = "" }) => trim(name) })',
    // Nothing changes the field, or it is not read first
    'assign({ name: get("name") })',
    'assign({ name: pipe(get("name")) })',
    'assign({ name: pipe(trim, get("name")) })',
    'assign({ name: pipe(get(key), trim) })',
    'assign({ name: compose(get("name"), trim) })',
    // get reads a path, and evolve a key
    'assign({ "a.b": pipe(get("a.b"), trim) })',
    'assign({ [name]: pipe(get("name"), trim) })',
    'assign({ ...rules, name: pipe(get("name"), trim) })',
    "assign({ name({ name }) { return trim(name); } })",
    'assign({ name: pipe(get("name"), trim), name: pipe(get("name"), trim) })',
    // prefer-set reports these ones
    'assign({ order: pipe(get("order"), assign({ status: () => status })) })',
    'assign({ a: pipe(get("a"), assign({ b: pipe(get("b"), assign({ c: () => 1 })) })) })',
    'import { assign } from "other"; assign({ name: pipe(get("name"), trim) })',
    'Object.assign({ name: pipe(get("name"), trim) })',
  ],
  invalid: [
    example({ code: 'assign({ name: pipe(get("name"), trim) })', fields: "name" }),
    example({ code: 'assign({ name: pipe([get("name"), trim]) })', fields: "name" }),
    example({ code: 'assign({ name: pipe(get("name"), trim, toLowerCase) })', fields: "name" }),
    example({ code: "assign({ price: ({ price }) => price * 2 })", fields: "price" }),
    example({ code: "assign({ price: ({ price: value }) => value * 2 })", fields: "price" }),
    example({ code: "assign({ user: async ({ user }) => { await load(user); } })", fields: "user" }),
    example({ code: 'assign({ "user-id": pipe(get("user-id"), Number) })', fields: "user-id" }),
    example({
      code: 'assign({ name: pipe(get("name"), trim), price: ({ price }) => price * 2 })',
      fields: "name, price",
    }),
    example({
      code: 'import { assign as update, get as read, pipe as run } from "riocuru"; update({ name: run(read("name"), f) })',
      fields: "name",
    }),
    example({
      code: 'import * as r from "riocuru"; r.assign({ name: r.pipe(r.get("name"), r.trim) })',
      fields: "name",
    }),
    {
      code: 'assign({ user: pipe(get("user"), assign({ name: pipe(get("name"), trim) })) })',
      output: null,
      errors: [
        { messageId: "prefer", data: { fields: "user" } },
        { messageId: "prefer", data: { fields: "name" } },
      ],
    },
  ],
});
