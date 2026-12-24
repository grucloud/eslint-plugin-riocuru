import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "no-finally";
const errors = [{ messageId: "finally" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "tryCatch(run, undefined, clean)",
    "pipe(data, tryCatch(run, recover, clean))",
    "try { run(); } finally { clean(); }",
    "run().finally",
    "run()[finally_](clean)",
    "run().finallyDo(clean)",
    "promise.then(next)",
    "callProp('then', next)",
    "callProp(method, clean)",
    "callProp()",
    "import { callProp } from 'other'; callProp('finally', clean)",
  ],
  invalid: [
    { code: "promise.finally(clean)", errors },
    { code: "pipe(data, run).finally(clean)", errors },
    { code: "pipe(connect, run).finally(clean)(host)", errors },
    { code: "switchCase(isRemote, (host) => pipe(host, connect).finally(close), runLocally)", errors },
    { code: "promise?.finally(clean)", errors },
    { code: "run()['finally'](clean)", errors },
    { code: "run()[`finally`](clean)", errors },
    { code: "load().then(ok).finally(clean)", errors },
    { code: "pipe(load, callProp('finally', clean))", errors },
  ],
});

test(`${name} is an error in the recommended config`, () =>
  assert.equal(plugin.configs.recommended[0].rules[`riocuru/${name}`], "error"));
