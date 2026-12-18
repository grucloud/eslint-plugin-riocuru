import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "nested" }];

tester.run("no-nested-curried-call", plugin.rules["no-nested-curried-call"], {
  valid: [
    "pipe({ name }, errorXml, respond(res, 500))",
    "respond(res, 500)(body)",
    "respond(res, 500)({ name })",
    "respond(res)(errorXml(a), b)",
    "respond(res)(errorXml(a, b))",
    "respond(res)(errorXml(...args))",
    "respond(res)(xml.render(a))",
    "respond(res)(makeXml(a)(b))",
    "api.respond(res)(errorXml(a))",
    "respond(errorXml(a))",
    "import { switchCase } from 'riocuru'; switchCase(f, g, h)(build(a))",
    "import * as rubico from 'riocuru'; const { map } = rubico; map(f)(rowsOf(a))",
    "switchCase(f, g, h)(build(a))",
  ],
  invalid: [
    {
      code: "respond(res, 500)(errorXml({ name: 'InternalError' }))",
      errors: [{ message: "Use pipe(…, errorXml, respond(…)) instead of respond(…)(errorXml(…))." }],
    },
    { code: "opsFromSpec({ axios })(containersSpec())", errors },
    { code: "(outer) => nestedUpdate(context)(keyOf(outer))(valueOf(outer))", errors },
    { code: "import { switchCase } from 'other'; switchCase(f)(build(a))", errors },
  ],
});
