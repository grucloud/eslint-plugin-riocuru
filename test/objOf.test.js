import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-obj-of";
RuleTester.describe = describe;
RuleTester.it = it;

const error = (key) => ({ messageId: "preferObjOf", data: { key } });
const callError = ({ key, callee }) => ({ messageId: "preferPipeObjOf", data: { key, callee } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'objOf("x")',
    "x => ({ x, y })",
    "x => ({})",
    "x => ({ y })",
    "x => ({ a: x.b })",
    "({ x }) => ({ x })",
    "(x, y) => ({ x })",
    "(x = 1) => ({ x })",
    "async (x) => ({ x })",
    "x => ({ ...x })",
    "x => ({ [k]: x })",
    "x => ({ get a() { return x; } })",
    "x => ({ __proto__: x })",
    "x => ({ 0: x })",
    "x => fn({ x, y })",
    "x => fn({ x }, extra)",
    "x => obj.fn({ x })",
    "fn => fn({ fn })",
    'import { assign } from "riocuru"; const f = (x) => assign({ x });',
    "const f = (x) => later({ x }); const later = (o) => o;",
  ],
  invalid: [
    { code: "x => ({ x })", errors: [error('"x"')] },
    { code: "x => ({ id: x })", errors: [error('"id"')] },
    { code: 'x => ({ "content-type": x })', errors: [error('"content-type"')] },
    { code: 'x => ({ "a.b": x })', errors: [error('"a.b"')] },
    { code: "const readRegion = (profile) => findProfileRegion({ profile });", errors: [callError({ key: '"profile"', callee: "findProfileRegion" })] },
    { code: "const load = (id) => fetchUser({ userId: id });", errors: [callError({ key: '"userId"', callee: "fetchUser" })] },
  ],
});
