import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import pluck from "rubico/x/pluck.js";
import plugin from "../index.js";

const { pipe, tap } = rubico;
RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "separate" }];

tester.run("no-inline-method-argument", plugin.rules["no-inline-method-argument"], {
  valid: [
    "pipe(id => ({ id }), JSON.stringify)",
    "pipe({ id }, JSON.stringify)",
    "pipe({ QueueUrl }, client.receiveMessage.bind(client))",
    "pipe(QueueUrl => ({ QueueUrl }), client.receiveMessage.bind(client))",
    "pipe(tap(pipe(id => ({ id }), client.remove.bind(client))))",
    "pipe(x => client.send(x))",
    "pipe(() => client.send(request))",
    "pipe(() => client.send('ok'))",
    "pipe(() => client.close())",
    "pipe(x => client.send({x}, done))",
    "pipe(client => client.send({id}))",
    "pipe(({client, id}) => client.send({id}))",
    "pipe(x => send({x}))",
    "pipe(x => client[op]({x}))",
    "pipe(x => client?.send({x}))",
    "pipe(x => getClient().send({x}))",
    "pipe(x => console.log({x}))",
    "pipe(async x => client.send({x}))",
    "pipe(x => assert.rejects(client.send({x})))",
    "pipe(rows, map(x => client.send({x})))",
    "pipe(rows, other(x => client.send({x})))",
    "pipe(rows, tap(x, () => client.send({x})))",
    "const send = x => client.send({x})",
    "import {pipe} from 'other'; pipe(x => client.send({x}))",
    "function f(tap) { return pipe(x, tap(() => client.send({x}))) }",
  ],
  invalid: [
    {
      code: "pipe(id => JSON.stringify({ id }))",
      errors: [{ message: "Build the argument first, then call JSON.stringify in a separate stage." }],
    },
    {
      code: "pipe(() => client.receiveMessage({QueueUrl}), get('Messages'))",
      errors: [{ messageId: "separate", type: "ObjectExpression", data: { receiver: "client", method: "receiveMessage" } }],
    },
    { code: "pipe(id, x => store.read({id:x}))", errors },
    { code: "pipe([({id}) => store.read({id})])", errors },
    { code: "pipe(id, [tap(x => client.send({x}))])", errors },
    { code: "pipe(tap(() => client.send({})), done)", errors },
    { code: "pipe(x => batch.write([x]))", errors },
    { code: "riocuru.pipe(id, riocuru.tap(x => client.send({x})))", errors },
    { code: "import { pipe as flow, tap as peek } from 'riocuru'; flow(peek(x => api.save({x})))", errors },
    { code: "const {pipe: flow} = require('riocuru'); flow(x => api.save({x}))", errors },
  ],
});

test("recommended config distinguishes an input method from a captured method", () =>
  pipe(
    () => new Linter(),
    callProp("verify", "pipe(x => x.send({id}), y => client.send({y}))", plugin.configs.recommended),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, ["riocuru/no-method-wrapper", "riocuru/no-inline-method-argument"])),
  )());
