import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const error = (name) => [{ message: `Use ${name} from rubico/x/${name}.js instead of Object.${name}.` }];

tester.run("prefer-keys-values", plugin.rules["prefer-keys-values"], {
  valid: [
    "keys(o)",
    "values(o)",
    "pipe(o, keys)",
    "Object.entries(o)",
    "Object.assign({}, o)",
    "Object['keys'](o)",
    "map.keys()",
    "o.values()",
    "Reflect.ownKeys(o)",
    "const Object = { keys: () => [] }; Object.keys(o)",
    "function f(Object) { return Object.values(o) }",
  ],
  invalid: [
    { code: "Object.keys(o)", errors: error("keys") },
    { code: "Object.values(o)", errors: error("values") },
    { code: "pipe(o, Object.keys, map(f))", errors: error("keys") },
    { code: "pipe(rows, map(Object.values))", errors: error("values") },
    { code: "Object.keys(o).length === 0", errors: error("keys") },
  ],
});
