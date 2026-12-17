import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const array = [{ messageId: "array" }];
const object = [{ messageId: "object" }];

tester.run("no-spread-accumulator", plugin.rules["no-spread-accumulator"], {
  valid: [
    "reduce((acc, value) => acc + value, 0)",
    "reduce((acc, value) => [...acc, value], [1])",
    "reduce((acc, value) => [...acc, value], init)",
    "reduce((acc, value) => [...acc, value], () => [1])",
    "reduce((acc, value) => [value, ...acc], [])",
    "reduce((acc, value) => [...acc, ...value], [])",
    "reduce((acc, value) => [...acc, value, value], [])",
    "reduce((acc, value) => [...acc, size(acc)], [])",
    "reduce((acc, value) => [...other, value], [])",
    "reduce((acc, value) => [...acc.items, value], [])",
    "reduce((acc, value) => [...acc, ,], [])",
    "reduce(async (acc, value) => [...acc, value], [])",
    "reduce((acc, value, index) => [...acc, index], [])",
    "reduce(({ items }, value) => [...items, value], [])",
    "reduce(function (acc, value) { return [...acc, value] }, [])",
    "reduce((acc, value) => [...acc, value])",
    "reduce((acc, value) => ({ ...acc, [value.key]: value }), { a: 1 })",
    "reduce((acc, value) => ({ ...acc, [value.key]: value }), [])",
    "reduce((acc, value) => [...acc, value], {})",
    "reduce((acc, value) => ({ ...acc, key: value }), {})",
    "reduce((acc, value) => ({ ...acc, [value.key]: acc[value.key] }), {})",
    "reduce((acc, value) => ({ ...acc, ...value.properties }), {})",
    "reduce((acc, value) => ({ ...acc, [value.key]: value, other: 1 }), {})",
    "reduce((acc, value) => ({ ...acc, [value.key]() {} }), {})",
    "reduce((acc, value) => ({ [value.key]: value, ...acc }), {})",
    "reduce((acc, value) => ({ ...acc, get [value.key]() { return 1 } }), {})",
    "reduce((acc, value) => [...acc, value], () => init)",
    "xs.reduce((acc, value) => acc.concat([value]), [])",
    "xs['reduce']((acc, value) => [...acc, value], [])",
    'import { reduce } from "other"; reduce((acc, value) => [...acc, value], [])',
  ],
  invalid: [
    { code: "reduce((acc, value) => [...acc, value.message], [])", errors: array },
    { code: "reduce((acc, value) => [...acc, value], () => [])", errors: array },
    { code: "xs.reduce((acc, value) => [...acc, f(value)], [])", errors: array },
    { code: "pipe(xs, reduce((acc, { name }) => [...acc, name], []))", errors: array },
    { code: "reduce((acc, elem) => ({ ...acc, [elem.Key]: elem.Value }), {})", errors: object },
    { code: "reduce((acc, id) => ({ ...acc, [id]: {} }), () => ({}))", errors: object },
    { code: "rows.reduce((acc, row) => ({ ...acc, [row.id]: row }), {})", errors: object },
  ],
});
