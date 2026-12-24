import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import { assign, callProp, pipe, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-assign-state-mutation";
const errors = [{ messageId: "copy" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "assign({ start: ({ session }) => () => { session.token = 'abc'; } })",
    "assign({ start: (state) => () => { state.session.token = 'abc'; } })",
    "assign({ start: (state) => () => { state.tokens[key] = 'abc'; } })",
    "assign({ start: (state) => () => state.token })",
    "assign({ start: (state) => () => state.token === 'abc' })",
    "assign({ start: (state) => () => -state.count })",
    // Another object with the same name
    "assign({ start: (state) => (state) => { state.token = 'abc'; } })",
    "assign({ start: (state) => () => { const state = {}; state.token = 'abc'; } })",
    // Not the input of the resolver
    "assign({ start: (state, other) => { other.token = 'abc'; } })",
    "assign({ start: ({ a }) => { a = 1; } })",
    "assign({ start: () => { shared.token = 'abc'; } })",
    "assign({ start: () => { create().token = 'abc'; } })",
    // all receives the state itself, not a copy
    "all({ path: (state) => { state.sequence += 1; } })",
    "tap((state) => { state.token = 'abc'; })",
    "assign(tap((state) => { state.token = 'abc'; }))",
    "({ start: (state) => { state.token = 'abc'; } })",
    "const provider = { start: (state) => { state.token = 'abc'; } };",
    "import { assign } from 'other'; assign({ start: (state) => { state.token = 'abc'; } })",
  ],
  invalid: [
    { code: "assign({ start: (state) => () => { state.token = 'abc'; } })", errors },
    { code: "assign({ start: (state) => { state.token = 'abc'; } })", errors },
    { code: "assign({ start: (state) => pipe(authorize, tap((token) => { state.token = token; })) })", errors },
    { code: "assign({ start(state) { state.token = 'abc'; } })", errors },
    { code: "assign({ start: (state) => () => { state[key] = 'abc'; } })", errors },
    { code: "assign({ next: (state) => () => { state.count += 1; } })", errors },
    { code: "assign({ next: (state) => () => state.count++ })", errors },
    { code: "assign({ stop: (state) => () => { delete state.token; } })", errors },
    { code: "import { assign as extend } from 'riocuru'; extend({ start: (state) => () => { state.token = 'abc'; } })", errors },
    { code: "import * as r from 'riocuru'; r.assign({ start: (state) => () => { state.token = 'abc'; } })", errors },
  ],
});

test(`${name} is an error in the recommended config`, () =>
  assert.equal(plugin.configs.recommended[0].rules[`riocuru/${name}`], "error"));

const tokenOnceStarted = pipe(tap(callProp("start")), callProp("getToken"));

test("riocuru: a write to the input of a resolver is lost", () =>
  assert.equal(
    pipe(
      { token: "old" },
      assign({ getToken: (state) => () => state.token }),
      // eslint-disable-next-line riocuru/no-assign-state-mutation
      assign({ start: (state) => () => { state.token = "new"; } }),
      tokenOnceStarted,
    ),
    "old",
  ));

test("riocuru: a write to a nested object is shared by the copies", () =>
  assert.equal(
    pipe(
      { session: { token: "old" } },
      assign({ getToken: ({ session }) => () => session.token }),
      assign({ start: ({ session }) => () => { session.token = "new"; } }),
      tokenOnceStarted,
    ),
    "new",
  ));
