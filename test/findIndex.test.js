import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "prefer-find-index";
RuleTester.describe = describe;
RuleTester.it = it;

const error = ({ messageId, predicate }) => ({ messageId, data: { predicate } });
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    'callProp("findIndex", isAdmin, thisArg)',
    'callProp("find", isAdmin)',
    "pipe(users, findIndex(isAdmin), when(eq(identity, -1), () => 0))",
    "pipe(users, findIndex(isAdmin), gte(identity, 1))",
    "pipe(users, findIndex(isAdmin), gt(identity, 0))",
    "pipe(users, findIndex(isAdmin), eq(identity, 0))",
    "pipe(users, findIndex(isAdmin), eq(0))",
    "pipe(users, findIndex(isAdmin), gte(0))",
    "pipe(users, findIndex(isAdmin), lt(0))",
    "pipe(users, findIndex(isAdmin), lt(identity, -1))",
    "pipe(users, findIndex(isAdmin), eq(get('index'), -1))",
    "pipe(users, findIndex(isAdmin), eq(identity, -1, extra))",
    "pipe(users, findIndex(isAdmin), not(eq(identity, 0)))",
    "pipe(users, findIndex(isAdmin), not(eq(identity, -1), extra))",
    "pipe(users, findIndex(isAdmin), not(isEmpty))",
    "pipe(users, findIndex(isAdmin, extra), gte(identity, 0))",
    "pipe(users, map(isAdmin), gte(identity, 0))",
    'import findIndex from "lodash/findIndex"; pipe(users, findIndex(isAdmin), gte(identity, 0))',
    "users.findIndex(isAdmin) !== 0",
    "users.findIndex(isAdmin) >= 1",
    "users.findIndex(isAdmin) + 1",
    "users.findIndex(isAdmin, thisArg) !== -1",
    "users[findIndex](isAdmin) !== -1",
    "users.indexOf(admin) !== -1",
    "findIndex(users) !== -1",
    "users.findIndex(isAdmin) !== +1",
  ],
  invalid: [
    { code: 'callProp("findIndex", (user, index) => index > 1)', errors: [error({ messageId: "prefer", predicate: "(user, index) => index > 1" })] },
    { code: "users.findIndex((user, index) => index > 1) !== -1", errors: [error({ messageId: "some", predicate: "(user, index) => index > 1" })] },
    { code: 'pipe(users, callProp("findIndex", isAdmin))', errors: [error({ messageId: "prefer", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), gte(identity, 0))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), gt(identity, -1))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), not(eq(identity, -1)))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe([findIndex(get('admin')), eq(identity, -1)])", errors: [error({ messageId: "notSome", predicate: "get('admin')" })] },
    { code: "pipe(users, findIndex(isAdmin), lte(0))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), lt(-1))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), gt(0))", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), eq(-1))", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), not(eq(-1)))", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "pipe(users, findIndex(isAdmin), lt(identity, 0))", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
    { code: "users.findIndex(isAdmin) !== -1", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "users.findIndex(isAdmin) != -1", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "users.findIndex(isAdmin) > -1", errors: [error({ messageId: "some", predicate: "isAdmin" })] },
    { code: "users.findIndex((user) => user.admin) >= 0", errors: [error({ messageId: "some", predicate: "(user) => user.admin" })] },
    { code: "users.findIndex(isAdmin) === -1", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
    { code: "users.findIndex(isAdmin) == -1", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
    { code: "users.findIndex(isAdmin) < 0", errors: [error({ messageId: "notSome", predicate: "isAdmin" })] },
  ],
});
