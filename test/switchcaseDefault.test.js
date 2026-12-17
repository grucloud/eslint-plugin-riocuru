import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "no-switchcase-without-default";
RuleTester.describe = describe;
RuleTester.it = it;

const errors = [{ messageId: "missing" }];
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "switchCase([isAdmin, grant, deny])",
    "switchCase([isAdmin, grant, isGuest, browse, deny])",
    "switchCase([deny])",
    "switchCase([...cases, deny])",
    "switchCase([...cases])",
    "switchCase(cases)",
    "switchCase(isAdmin, grant)",
    "switchCase(value, [isAdmin, grant, deny])",
    'import switchCase from "other"; switchCase([isAdmin, grant])',
    "other.switchCase([isAdmin, grant])",
  ],
  invalid: [
    { code: "switchCase([isAdmin, grant])", errors },
    { code: "switchCase([isAdmin, grant, isGuest, browse])", errors },
    { code: "switchCase([])", errors },
    { code: "switchCase(value, [isAdmin, grant])", errors },
    { code: 'import { switchCase as branch } from "rubico"; branch([isAdmin, grant])', errors },
    { code: "rubico.switchCase([isAdmin, grant])", errors },
  ],
});
