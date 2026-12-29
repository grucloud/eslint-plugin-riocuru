import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

tester.run("no-filter-not deep", plugin.rules["no-filter-not"], {
  valid: [
    "filter.deep(isEmpty)",
    "filter.deep(not(true))",
    "filter.deep(not(...args))",
    "filterOut.deep(not(isEmpty))",
    "filter.deep(not(first, second))",
    "filter.deep(not(isEmpty), extra)",
    "other.filter.deep(not(isEmpty))",
    "function local(filter) { return filter.deep(not(isEmpty)); }",
    "function local(not) { return filter.deep(not(isEmpty)); }",
    "other(not(isEmpty))",
  ],
  invalid: [
    { code: "filter.deep(not(isEmpty))", errors: [{ messageId: "deep" }] },
    { code: 'import { filter as select, not as invert } from "riocuru"; select.deep(invert(test))', errors: [{ messageId: "deep" }] },
    { code: 'import * as rio from "riocuru"; rio.filter.deep(rio.not(test))', errors: [{ messageId: "deep" }] },
  ],
});
