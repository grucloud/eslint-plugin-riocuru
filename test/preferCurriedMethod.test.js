import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-curried-method";
const errors = [{ messageId: "curry" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "const readUInt32BE = bytes => offset => bytes.readUInt32BE(offset)",
    "pipe(start, readUInt32BE(bytes))",
    "pipe(tap(write(socket)))",
    "pipe(bytes => bytes.readUInt32BE(0))",
    "pipe(x => x.send(x))",
    "pipe(x => send(x))",
    "pipe(x => res.send(normalize(x)))",
    "pipe(x => res.send(x.name))",
    "pipe(x => res.send(x, x))",
    "pipe(x => res.send(x, x.id))",
    "pipe(x => res.send(x, makeOptions()))",
    "pipe(x => res.send(x, ...args))",
    "pipe(x => res.send(other))",
    "pipe(x => res[method](x))",
    "pipe(x => res?.send(x))",
    "pipe(x => res.send?.(x))",
    "pipe(x => client().send(x))",
    "pipe(({ x }) => res.send(x))",
    "pipe((x, y) => res.send(x, y))",
    "pipe(async x => res.send(x))",
    "pipe(x => console.log(x))",
    "pipe(x => JSON.stringify(x))",
    "pipe(x => Promise.reject(x))",
    "pipe(rows, map(x => res.send(x)))",
    "import { pipe } from 'other'; pipe(x => res.send(x))",
    "import { tap } from 'other'; pipe(tap(x => res.send(x)))",
  ],
  invalid: [
    { code: "const make = Buffer => pipe(x => Buffer.write(x))", errors },
    {
      code: "pipe(start, n => bytes.readUInt32BE(n))",
      errors: [{ messageId: "curry", data: { receiver: "bytes", method: "readUInt32BE" } }],
      output: null,
    },
    { code: "pipe(body, value => res.writeHead(200, value))", errors },
    { code: "pipe(value => res.writeHead(code, value))", errors },
    { code: "pipe(input, [value => stream.write(value, 'utf8')])", errors },
    { code: "pipe([value => obj.set(key, value, true)])", errors },
    { code: "pipe(tap(frame => socket.write(frame)))", errors },
    { code: "import {pipe as flow, tap as peek} from 'riocuru'; flow(peek(x => db.put(x)))", errors },
    { code: "riocuru.pipe(input, x => socket.write(x))", errors },
  ],
});

const reports = pipe((code) => new Linter().verify(code, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]), pluck("ruleId"));

test("recommended distinguishes receivers, literal arguments and forwarded values", () => {
  assert.deepEqual(reports("pipe(x => x.send(1))"), ["riocuru/no-method-wrapper"]);
  assert.deepEqual(reports("pipe(() => res.send(1))"), ["riocuru/no-inline-call-argument"]);
  assert.deepEqual(reports("pipe(x => res.send(x))"), ["riocuru/prefer-curried-method"]);
});
