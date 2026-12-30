import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-curried-function";
const errors = [{ messageId: "curry" }];

new RuleTester().run(name, plugin.rules[name], {
  valid: [
    "forEach(compareOne(options))",
    "map(item => save({ ...item, item }))",
    "map(item => save({ ...options, other }))",
    "map(item => save({ ...options, name: item }))",
    "map(item => save({ ...options, item, extra }))",
    "map(item => save({ item, ...options }))",
    "map(item => save({ ...config.options, item }))",
    "map(item => save({ ...read(), item }))",
    "map(item => save({ ...options, item }, extra))",
    "map(item => item({ ...options, item }))",
    "map(item => get({ ...options, item }))",
    "map(async item => save({ ...options, item }))",
    "map((item, index) => save({ ...options, item }))",
    "map(function(item) { return save({ ...options, item }); })",
    "rows.map(item => save({ ...options, item }))",
    "import { map } from 'other'; map(item => save({ ...options, item }))",
    "const filter = custom; filter(item => save({ ...options, item }))",
    "pipe(f(y))",
    "pipe(input, readWithEncoding('utf8'))",
    "const readWithEncoding = encoding => path => readFile(path, encoding)",
    "const wrapper = x => f(x, y)",
    "pipe(x => f(x))",
    "pipe(x => f(x, x))",
    "pipe(x => f(a, b))",
    "pipe(x => f(x, g(x)))",
    "pipe(x => f(x, x.id))",
    "pipe(x => f(transform(x), y))",
    "pipe(x => f(x, resolve()))",
    "pipe(x => f(x, ...args))",
    "pipe(x => f?.(x, y))",
    "pipe(x => x(x, y))",
    "pipe(x => client.send(x, y))",
    "pipe(x => x.send(y))",
    "pipe(x => pipe(x, f))",
    "pipe(x => eq(x, 0))",
    "import {eq as same} from 'riocuru'; pipe(x => same(x, y))",
    "pipe(async x => f(x, y))",
    "pipe((x, y) => f(x, y))",
    "pipe(({ x }) => f(x))",
    "pipe(({ x }) => f(x, x))",
    "pipe(({ x }) => f(a, b))",
    "pipe(({ x }) => f(x, g(x)))",
    "pipe(({ x }) => f(x.id, y))",
    "pipe(({ x }) => x(x, y))",
    "pipe(({ x }) => eq(x, 0))",
    "pipe(({ x }) => client.send(x, y))",
    "pipe(({ x }) => f?.(x, y))",
    "pipe(async ({ x }) => f(x, y))",
    "pipe(({ x, z }) => f(x, z))",
    "pipe(({ x, z }) => f(x, y))",
    "pipe(({ x = 1 }) => f(x, y))",
    "pipe(({ x: { z } }) => f(z, y))",
    "pipe(({ [key]: x }) => f(x, y))",
    "pipe(({ 'x-y': x }) => f(x, y))",
    "pipe(({ ...x }) => f(x, y))",
    "pipe(({}) => f(x, y))",
    "pipe(([x]) => f(x, y))",
    "const listening = ({ server }) => once(server, 'listening')",
    "pipe(x => { return f(x, y) })",
    "pipe(rows, map(x => f(x, y)))",
    "import {pipe} from 'other'; pipe(x => f(x, y))",
    "import {tap} from 'other'; pipe(tap(x => f(x, y)))",
  ],
  invalid: [
    {
      code: "pipe(regions, forEach(region => compareOne({ ...options, region })))",
      errors: [{ messageId: "curryOptions", data: { callee: "compareOne", options: "options", item: "region" } }],
      output: null,
    },
    { code: "map(id => fetchUser({ ...config, id }))", errors: [{ messageId: "curryOptions" }] },
    { code: "import { filter as select } from 'riocuru'; select(item => matches({ ...criteria, item }))", errors: [{ messageId: "curryOptions" }] },
    { code: "import * as r from 'riocuru'; r.forEach(file => save({ ...settings, file }))", errors: [{ messageId: "curryOptions" }] },
    {
      code: "pipe(x => f(x, y))",
      errors: [{ messageId: "curry", data: { callee: "f" } }],
      output: null,
    },
    { code: "pipe(input, x => f(y, x))", errors },
    { code: "pipe(path => readFile(path, 'utf8'))", errors },
    { code: "pipe([label => hash(secret, id, label, id)])", errors },
    { code: "pipe(server, [tap(s => once(s, 'listening'))])", errors },
    { code: "pipe(tap(path => chmod(path, 0o600)))", errors },
    { code: "pipe(x => save(null, x, false))", errors },
    { code: "import {pipe as flow, tap as peek} from 'riocuru'; flow(peek(x => f(x, y)))", errors },
    { code: "riocuru.pipe(value, x => f(x, y))", errors },
    {
      code: "pipe(tap(({ server }) => once(server, 'listening')))",
      errors: [{ messageId: "curryProperty", data: { callee: "once", key: "server" } }],
      output: null,
    },
    { code: "pipe(({ x }) => f(x, y))", errors: [{ messageId: "curryProperty", data: { callee: "f", key: "x" } }] },
    { code: "pipe(input, ({ server: s }) => f(y, s))", errors: [{ messageId: "curryProperty", data: { callee: "f", key: "server" } }] },
    { code: "const eq = makeComparator(); pipe(x => eq(x, y))", errors },
  ],
});

const reports = pipe((code) => new Linter().verify(code, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]), pluck("ruleId"));

test("recommended distinguishes fixed arguments, shared input and captured methods", () => {
  assert.deepEqual(reports("pipe(x => f(x, y))"), ["riocuru/prefer-curried-function"]);
  assert.deepEqual(reports("pipe(x => f(x, g(x)))"), ["riocuru/prefer-all-arguments"]);
  assert.deepEqual(reports("pipe(x => res.writeHead(200, x))"), ["riocuru/prefer-curried-method"]);
});
