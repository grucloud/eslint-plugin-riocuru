import { describe, it, test } from "node:test";
import assert from "node:assert/strict";
import { RuleTester } from "eslint";
import * as riocuru from "riocuru";
import plugin from "../index.js";
import { FLIPPED } from "../rules/bindings.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-strict-equality";
const error = (call) => ({ message: `Drop identity: write ${call}; a single operand is the left one.` });

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "eq(true)",
    "eq(get('id'), 7)",
    "eq(true, identity)",
    "eq(identity)",
    "eq(identity, ...values)",
    "lte(minPasswordLength)",
    "gte(get('age'), 18)",
    "gte(get('used'), get('quota'))",
    "add(identity, 1)",
    "function f(identity) { return eq(identity, true) }",
    "import { eq } from 'other'; eq(identity, true)",
  ],
  invalid: [
    { code: "gte(identity, minPasswordLength)", errors: [error("lte(minPasswordLength)")] },
    { code: "gte(identity, get('min'))", errors: [error("lte(get('min'))")] },
    { code: "eq(identity, (x) => x.id)", errors: [error("eq((x) => x.id)")] },
    { code: "lte(identity, 10)", errors: [error("gte(10)")] },
    { code: "gt(identity, 0)", errors: [error("lt(0)")] },
    { code: "lt(identity, 0x80)", errors: [error("gt(0x80)")] },
    { code: "eq(identity, true)", errors: [error("eq(true)")] },
    { code: "eq(identity, undefined)", errors: [error("eq(undefined)")] },
    { code: "not(eq(identity, user.id))", errors: [error("eq(user.id)")] },
    { code: "import { eq as same, identity as id } from 'riocuru'; same(id, 'a')", errors: [error("eq('a')")] },
    { code: "import * as r from 'riocuru'; r.eq(r.identity, null)", errors: [error("eq(null)")] },
  ],
});

test("the suggested comparison gives the same result as the one with identity", () =>
  FLIPPED.forEach((flipped, original) =>
    [7, 8, 9].forEach((value) =>
      assert.equal(riocuru[flipped](8)(value), riocuru[original](riocuru.identity, 8)(value)))));

test("the suggested comparison gives the same result with a function on the right", () =>
  FLIPPED.forEach((flipped, original) =>
    [-1, 0, 1].forEach((value) =>
      assert.equal(riocuru[flipped](Math.abs)(value), riocuru[original](riocuru.identity, Math.abs)(value)))));
