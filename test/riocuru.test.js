import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

// riocuru has the API of Rubico, exported by name from "riocuru": the rules recognize its imports, read its
// variadic switchCase and name it in their messages
const riocuru = (names) => `import { ${names} } from "riocuru";\n`;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const run = ({ name, valid = [], invalid = [] }) => tester.run(`riocuru ${name}`, plugin.rules[name], { valid, invalid });

run({
  name: "no-map-get",
  invalid: [
    {
      code: `${riocuru("get, map")}map(get("a"));`,
      errors: [{ message: "Use pluck(...) from riocuru instead of map(get(...))." }],
    },
  ],
});

run({
  name: "no-switchcase-without-default",
  valid: [`${riocuru("switchCase")}switchCase(isEmpty, f, g);`, `${riocuru("switchCase")}switchCase(...cases);`],
  invalid: [{ code: `${riocuru("switchCase")}switchCase(isEmpty, f);`, errors: [{ messageId: "missing" }] }],
});

run({
  name: "prefer-when-unless",
  valid: [`${riocuru("identity, switchCase")}switchCase(isEmpty, identity, f, g);`],
  invalid: [
    {
      code: `${riocuru("identity, isEmpty, switchCase")}switchCase(isEmpty, identity, f);`,
      errors: [{ messageId: "unless", data: { predicate: "isEmpty", transform: "f", source: "riocuru" } }],
    },
  ],
});

run({
  name: "no-eager-combinator",
  valid: [
    `${riocuru("identity, switchCase")}switchCase(isEmpty, identity, f);`,
    `${riocuru("tryCatch")}tryCatch(attempt, recover, finalize);`,
    `${riocuru("compose")}compose(wrapper, withBody);`,
  ],
  invalid: [
    { code: `${riocuru("map")}map(rows, f);`, errors: 1 },
    { code: 'const r = require("riocuru"); r.map(rows, f);', errors: 1 },
    { code: 'import * as r from "riocuru"; r.map(rows, f);', errors: 1 },
  ],
});

run({
  name: "no-eager-computed-pipe",
  valid: [`${riocuru("eq, pipe")}pipe(eq(a, b), f);`, `${riocuru("all, pipe")}pipe(all({ a: 1 }), f);`],
});

run({
  name: "no-strict-equality",
  invalid: [
    {
      code: `${riocuru("pipe")}(x) => x > 0;`,
      errors: [{ message: "Avoid inline >; compare with riocuru gt(left, right), a stage: with two values, call it, gt(left, right)()." }],
    },
  ],
});

run({
  name: "no-ternary",
  invalid: [
    {
      code: `${riocuru("pipe")}ok ? 1 : 2;`,
      errors: [{ message: "Avoid ternary (? :); branch with riocuru switchCase(...)." }],
    },
  ],
});

run({
  name: "no-two-fn-comparison",
  invalid: [
    {
      code: `${riocuru("eq, get")}eq(get("a"), get("b"));`,
      errors: [{ message: "Avoid passing functions on both sides of eq(...): in riocuru the right function receives the second argument (undefined), not the input." }],
    },
  ],
});

run({
  name: "no-typeof",
  invalid: [
    {
      code: `${riocuru("pipe")}(x) => typeof x;`,
      errors: [{ message: "Avoid typeof; use type predicates from riocuru (isString, isFunction, isObject, etc.)." }],
    },
  ],
});

run({
  name: "prefer-size",
  invalid: [{ code: `${riocuru("pipe")}(x) => x.length;`, errors: [{ messageId: "preferSize", data: { source: "riocuru" } }] }],
});
