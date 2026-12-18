import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const data = [{ messageId: "data" }];
const dataLast = [{ messageId: "dataLast" }];
const stages = [{ messageId: "stages" }];

tester.run("no-compose-data", plugin.rules["no-compose-data"], {
  valid: [
    "compose(admin, withBody)",
    "compose(admin, withBody)(handler)",
    "const readsJson = (wrapper) => compose(wrapper, withBody);",
    "compose([withLogging, withAuth, withRetry])",
    "compose(withLogging, withAuth(options))",
    "compose(...wrappers)",
    "compose(withBody)",
    "compose(x)",
    "pipe(3, inc, dbl)",
    "pipe(map(f), filter(p))",
    'import { compose } from "other"; compose(3, map(f))',
    "other.compose(map(f), filter(p))",
  ],
  invalid: [
    { code: "compose(3, inc, dbl)", errors: data },
    { code: "compose({ a: 1 }, f)", errors: data },
    { code: "compose(`${a}`, f)", errors: data },
    { code: "compose(new Date(), f)", errors: data },
    { code: "compose(x, [inc, dbl])", errors: data },
    { code: "compose(inc, dbl, 3)", errors: dataLast },
    { code: "compose(inc, { a: 1 })", errors: dataLast },
    { code: "compose(map(inc), filter(p))", errors: stages },
    { code: "compose(f, get(\"a\"))", errors: stages },
    { code: "compose([map(inc), filter(p)])", errors: stages },
    { code: 'import * as rubico from "riocuru"; riocuru.compose(tap(log), f)', errors: stages },
    { code: 'const { compose: c } = require("riocuru"); c(3, f)', errors: data },
  ],
});
