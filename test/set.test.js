import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-set";
RuleTester.describe = describe;
RuleTester.it = it;

const error = ({ path, value }) => ({ messageId: "prefer", data: { path, value } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'assign({ memory: pipe(get("file"), memoryIn) })',
    "assign({ status: () => status })",
    "assign({ directory: () => mkdtemp(prefix) })",
    "assign({ pattern: () => /a/g })",
    "assign({ greeting: () => `hello ${name}` })",
    'assign({ status: () => "paid", total: () => 0 })',
    'assign({ [key]: () => "paid" })',
    'assign({ 1: () => "paid" })',
    'assign({ "a.b": () => "paid" })',
    'assign({ status() { return "paid" } })',
    'assign({ ...base })',
    'assign({ status: () => { return "paid" } })',
    "assign({ status: (order) => order.total })",
    'assign({ order: pipe(get("order"), assign({ status: () => status, paid: () => true })) })',
    'assign({ order: pipe(get("order", {}), assign({ status: () => status })) })',
    'assign({ order: pipe(get("cart"), assign({ status: () => status })) })',
    'assign({ order: pipe(get("order"), assign({ status: pipe(get("total"), String) })) })',
    'assign({ order: pipe(get("order"), normalize, assign({ status: () => status })) })',
    'assign({ order: pipe(order, assign({ status: () => status })) })',
    'assign({ order: pipe(get("order"), set("status", status)) })',
    'assign(order, { status: () => "paid" })',
    'import assign from "other"; assign({ status: () => "paid" })',
  ],
  invalid: [
    { code: 'assign({ status: () => "paid" })', errors: [error({ path: "status", value: '"paid"' })] },
    { code: 'assign({ "status": () => 0 })', errors: [error({ path: "status", value: "0" })] },
    { code: "assign({ done: () => true })", errors: [error({ path: "done", value: "true" })] },
    { code: "assign({ owner: () => null })", errors: [error({ path: "owner", value: "null" })] },
    { code: "assign({ label: () => `none` })", errors: [error({ path: "label", value: "`none`" })] },
    {
      code: 'assign({ order: pipe(get("order"), assign({ status: () => status })) })',
      errors: [error({ path: "order.status", value: "() => status" })],
    },
    {
      code: 'assign({ order: pipe([get("order"), assign({ status: () => "valid" })]) })',
      errors: [error({ path: "order.status", value: '"valid"' })],
    },
    {
      code: 'assign({ a: pipe(get("a"), assign({ b: pipe(get("b"), assign({ c: () => c })) })) })',
      errors: [error({ path: "a.b.c", value: "() => c" })],
    },
    { code: 'riocuru.assign({ status: () => "paid" })', errors: [error({ path: "status", value: '"paid"' })] },
  ],
});
