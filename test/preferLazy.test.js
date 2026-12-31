import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const name = "prefer-lazy";
const rule = plugin.rules[name];
const diagnostic = (terminal) => ({ messageId: "prefer", data: { terminal } });
const example = ({ code, terminal }) => ({
  code,
  output: null,
  errors: [diagnostic(terminal)],
});

test("prefer-lazy is optional and has no automatic edit", () => {
  assert.equal(plugin.configs.recommended[0].rules["riocuru/prefer-lazy"], undefined);
  assert.equal(rule.meta.fixable, undefined);
});

new RuleTester().run(name, rule, {
  valid: [
    "const transform=pipe(lazyAsync,map(f)); pipe(rows,transform,map(g),first)",
    "const transform=pipe(lazy,map(f)); pipe(rows,transform,map(g),first)",
    "pipe([,2], filterOut(() => false), first)",
    "const rows = [1,,3]; pipe(rows, filter(p), find(q))",
    "pipe([,2], tap(log), filter(p), some(q))",
    "pipe([1], map(f), find((x, ...args) => args[1].length))",
    "pipe([1], map((...args) => args[2].length), find(p))",
    "pipe([1], map(function (x) { return arguments[2]; }), find(p))",
    "pipe([1], map(pipe((x, i, source) => source, f)), find(p))",
    "async function* pages(){} pipe(pages(),take(1),tap(size),first)",
    "async function* pages(){} pipe(pages(),drop(1),tap.if(p,not(isEmpty)),map(f),first)",
    "async function* pages(){} pipe(pages(),take(1),tap(Array.from),map(f),first)",
    "async function* expand(n) { yield n } pipe([1], flatMap(expand), first)",
    "async function* expand(n) { yield n } pipe(xs, map(f), flatMap(n => expand(n)), first)",
    "async function* pages(){} async function* expand(n){yield n} pipe(pages(), flatMap(expand), first)",
    "async function* pages(){} pipe(pages(), map(f), flatMap(expand), map(g), first)",
    "async function* pages(){} pipe(pages(), flatMap(x => expand(x)), first)",
    "pipe(items, map(fetch), first)",
    "pipe(items, map(tap(log)), first)",
    "pipe(items, map(x => x.count++), first)",
    "pipe(items, lazy, tap(log), map(f), first)",
    "const input = lazy(xs); pipe(input, map(f), first)",
    "const input = {name: 1}; pipe(input, map(f), first)",
    "pipe(items, find(p))",
    "pipe(items, map(f), reduce(add, 0))",
    "pipe(items, filter(p), first)",
    "pipe(items, map(f), filter(p), first)",
    "pipe(items, lazy, map(f), find(p))",
    "pipe(lazy(items), flatMap(f), first)",
    "pipe(items, lazy, take(3), drop(1), map(f), every(p))",
    "pipe(items, map(f), tap(log), first)",
    "pipe(items, map(f), ...more, some(p))",
    "pipe(items, map.series(f), first)",
    "pipe(items, map.pool(2, f), first)",
    "pipe(items, map(async x => x), first)",
    "pipe(items, filter(async x => x), map(f), some(p))",
    "const f = async x => x; pipe(items, map(f), first)",
    "async function f(x) { return x } pipe(items, map(f), find(p))",
    "pipe(items, flatMap(x => Promise.resolve([x])), every(p))",
    "pipe(items, map(x => new Promise(resolve => resolve(x))), first)",
    "pipe(items, map(x => load(x).then(f)), find(p))",
    "pipe(items, map(x => Promise.all(x)), find(p))",
    "pipe(items, map(x => { log(x); return fetch(x); }), find(p))",
    "pipe(items, map((x, i, source) => source.length), find(p))",
    "pipe(items, map(...args), first)",
    "pipe(items, map(f, g), first)",
    "pipe(items, map, first)",
    "pipe(items, map(f), first())",
    "pipe(items, map(f), find)",
    "pipe(items, map(f), some(p, q))",
    "pipe(items, lazyAsync, map(f), find(p))",
    "const input = pipe(xs, lazyAsync); pipe(input, map(f), first)",
    "pipe(lazyAsync(items), take(9), map(f), find(p))",
    "pipe(items, map(f), find((x, i, all) => all.length > 1))",
    "const p = (x, i, all) => all.length; pipe(items, filter(f), every(p))",
    "pipe(items, map(f), some(function (x, i, all) { return all.length }))",
    "async function load(x) {} pipe(items, map(x => load(x)), find(p))",
    "pipe(pipe(xs, lazy), map(f), find(p))",
    "const input = pipe(xs, lazy, filter(p)); pipe(input, map(f), first)",
    "pipe({ a: 1 }, map(f), first)",
    "pipe(new Map(), filter(p), some(q))",
    "pipe('text', map(f), first)",
    "other.pipe(items, map(f), first)",
    "pipe(items, other.map(f), first)",
    "pipe(items, map(f), other.find(p))",
    "const map = custom; pipe(items, map(f), first)",
    "function example(first) { return pipe(items, map(f), first) }",
    'import { find } from "other"; pipe(items, filter(p), find(q))',
    'import * as r from "riocuru"; r.pipe(xs, r.lazy, r.map(f), r.first)',
    'import { lazy as defer } from "riocuru"; pipe(xs, defer, map(f), first)',
  ],
  invalid: [
    {
      code: "async function* pages() {} pipe(pages(), drop(1), tap.if(p, log), identity, take(2), map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" }, column: 42 }],
    },
    {
      code: "async function* pages() {} pipe(pages(), take(2), tap(log), map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" }, column: 42 }],
    },
    {
      code: "async function* pages() {} pipe(pages(), take(2), drop(1), map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" }, column: 42 }],
    },
    {
      code: "async function* pages(){} pipe(pages(), tap(log), tap.if(p, log), identity, map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" } }],
    },
    {
      code: "async function* pages() {} const rows = pages(); pipe(rows, map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" } }],
    },
    {
      code: "const pages = async function* () {}; const all = pages(); pipe(all, map(f), some(p))",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "some" } }],
    },
    {
      code: "async function* pages() {} pipe(pages(), take(2), map(f), first)",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "first" }, column: 42 }],
    },
    {
      code: "async function* pages() {} pipe(pages(), map(f), find(p))",
      output: null,
      errors: [{ messageId: "preferAsync", data: { terminal: "find" } }],
    },
    {
      code: "pipe(items, flatMap(f), filterOut(isEmpty), every(p))",
      output: null,
      errors: [{ ...diagnostic("every"), column: 13, endColumn: 23 }],
    },
    example({ code: "pipe(items, map(f), find(p))", terminal: "find" }),
    example({ code: "pipe(items, map(x => { return x.id; }), find(p))", terminal: "find" }),
    example({ code: "pipe(items, map(f), find((x, i) => i))", terminal: "find" }),
    example({ code: "function* rows() {} pipe(rows(), map(f), find(p))", terminal: "find" }),
    example({ code: "pipe(map(f), first)", terminal: "first" }),
    example({ code: "pipe(items, filter(p), some(q))", terminal: "some" }),
    example({ code: "pipe(items, filterOut(p), first)", terminal: "first" }),
    example({ code: 'pipe(items, pluck("value"), some(p))', terminal: "some" }),
    example({ code: "pipe(items, map.call(f, receiver), every(p))", terminal: "every" }),
    example({ code: "pipe(items, map(f), find(async item => item.ok))", terminal: "find" }),
    example({ code: "pipe([map(f), first])", terminal: "first" }),
    example({
      code: 'import { pipe as run, map as each, find as search } from "riocuru"; run(items, each(f), search(p))',
      terminal: "find",
    }),
    example({
      code: 'import * as r from "riocuru"; r.pipe(items, r.flatMap(f), r.some(p))',
      terminal: "some",
    }),
    example({
      code: "function example(lazy) { return pipe(items, lazy, map(f), first) }",
      terminal: "first",
    }),
    {
      code: "pipe(rows, map(f), find(p), getChildren, filterOut(q), first)",
      output: null,
      errors: [diagnostic("find"), diagnostic("first")],
    },
  ],
});
