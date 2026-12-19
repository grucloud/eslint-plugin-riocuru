import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-find";
RuleTester.describe = describe;
RuleTester.it = it;

const error = (predicate) => ({ messageId: "prefer", data: { predicate } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'callProp("find")',
    'callProp("findIndex", isAdmin)',
    'callProp("find", isAdmin, thisArg)',
    "pipe(users, filter(isAdmin), last)",
    "pipe(users, filter(isAdmin), map(f), first)",
    "pipe(users, filter(isAdmin, extra), first)",
    "pipe(users, filterOut(isAdmin), first)",
    "pipe(users, first)",
    'import { filter } from "lodash"; pipe(users, filter(isAdmin), first)',
    "users.filter(isAdmin)[1]",
    "users.filter(isAdmin)[index]",
    "users.filter(isAdmin).at(-1)",
    "users.filter(isAdmin, extra)[0]",
    "users.map(isAdmin)[0]",
    "users[filter](isAdmin)[0]",
    "users.filter(isAdmin).at(0, 1)",
    "users.filter(isAdmin)[at](0)",
  ],
  invalid: [
    { code: 'callProp("find", (user, index) => index > 1)', errors: [error("(user, index) => index > 1")] },
    { code: "pipe(users, filter((user, index) => index > 1), first)", errors: [error("(user, index) => index > 1")] },
    { code: "users.filter((user, index) => index > 1)[0]", errors: [error("(user, index) => index > 1")] },
    { code: 'pipe(users, callProp("find", isAdmin))', errors: [error("isAdmin")] },
    { code: 'callProp("find", (user) => user.admin)', errors: [error("(user) => user.admin")] },
    { code: "pipe(users, filter(isAdmin), first)", errors: [error("isAdmin")] },
    { code: 'pipe([fetchUsers, filter(get("admin")), first])', errors: [error('get("admin")')] },
    { code: "users.filter(isAdmin)[0]", errors: [error("isAdmin")] },
    { code: "users.filter((user) => user.admin).at(0)", errors: [error("(user) => user.admin")] },
  ],
});
