import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-copy-spread";
const errors = [{ messageId: "copy" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "create(options)",
    "({})",
    "({ a: create(options) })",
    "({ ...options })",
    "({ ...create(options), name })",
    "({ name, ...create(options) })",
    "({ ...create(options), ...rest })",
    // These may return a shared object
    "({ ...cache.get(key) })",
    "({ ...get(state, 'config') })",
    "import { pipe } from 'riocuru'; ({ ...pipe(state, get('config')) })",
    "({ ...lookup(key)(state) })",
    // A plain object from an instance
    "({ ...new Provider(options) })",
    "[...create(options)]",
    "create(...list(options))",
  ],
  invalid: [
    { code: "({ ...create(options) })", errors },
    { code: "(state) => ({ ...CoreProvider({ ...state, name }) })", errors },
    { code: "import { create } from './provider.js'; ({ ...create(options) })", errors },
    { code: "const spec = { dependencies: { ...buildDependencies() } };", errors },
    { code: "async () => ({ ...(await create(options)) })", errors },
  ],
});

test(`${name} is an error in the recommended config`, () =>
  assert.equal(plugin.configs.recommended[0].rules[`riocuru/${name}`], "error"));
