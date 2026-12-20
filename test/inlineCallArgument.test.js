import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "separate" }];

tester.run("no-inline-call-argument", plugin.rules["no-inline-call-argument"], {
  valid: [
    "pipe(id => ({ id }), JSON.stringify)",
    "pipe({ id }, JSON.stringify)",
    "pipe({ QueueUrl }, client.receiveMessage.bind(client))",
    "pipe(QueueUrl => ({ QueueUrl }), client.receiveMessage.bind(client))",
    "pipe(tap(pipe(id => ({ id }), client.remove.bind(client))))",
    "pipe(x => client.send(x))",
    "pipe(() => client.send(request))",
    "pipe(() => 'debian/ssh.config', limaFile)",
    "pipe(4, read)",
    "pipe(tap(pipe(name => `hello ${name}`, send)))",
    "pipe(() => test(/abc/))",
    "pipe(() => send(0n))",
    "pipe(send => send(true))",
    "pipe(client => client.send(null))",
    "pipe(() => console.log('ok'))",
    "pipe(() => send('ok', done))",
    "pipe(() => client.close())",
    "pipe(x => client.send({x}, done))",
    "pipe(client => client.send({id}))",
    "pipe(({client, id}) => client.send({id}))",
    "pipe(x => ({x}), send)",
    "pipe(() => ({allowPositionals:true}), parseArgs, main)",
    "pipe(send => send({x}))",
    "pipe(({send}) => send([x]))",
    "pipe(x => send(request))",
    "pipe(x => send({x}, done))",
    "pipe(async x => send({x}))",
    "pipe(x => send?.({x}))",
    "const f = x => send({x})",
    "import { pipe } from 'other'; pipe(x => send({x}))",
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
    { code: "pipe(() => limaFile('debian/ssh.config'), parse)", errors, output: null },
    { code: "pipe(() => client.send('ok'))", errors },
    { code: "pipe(input, () => read(4))", errors },
    { code: "pipe([() => setFlag(false)])", errors },
    { code: "pipe(tap(() => reset(null)))", errors },
    { code: "pipe(() => send(`ready`))", errors },
    { code: "pipe(tap(name => client.send(`hello ${name}`)))", errors },
    {
      code: "import {parseArgs} from 'node:util'; pipe(() => parseArgs({allowPositionals:true}), main)",
      errors: [{ message: "Build the argument first, then call parseArgs in a separate stage." }],
    },
    { code: "pipe(x => send({x}))", errors },
    { code: "pipe(rows, row => batch([row]))", errors },
    { code: "pipe(tap(x => save({x})), done)", errors },
    { code: "pipe([() => flush([])])", errors },
    { code: "import {pipe as flow} from 'riocuru'; flow(x => send({x}))", errors },
    {
      code: "pipe(id => JSON.stringify({ id }))",
      errors: [{ message: "Build the argument first, then call JSON.stringify in a separate stage." }],
    },
    {
      code: "pipe(() => client.receiveMessage({QueueUrl}), get('Messages'))",
      errors: [{ messageId: "separate", type: "ObjectExpression", data: { callee: "client.receiveMessage" } }],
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
    tap((ids) => assert.deepEqual(ids, ["riocuru/no-method-wrapper", "riocuru/no-inline-call-argument"])),
  )());
