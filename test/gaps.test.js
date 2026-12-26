import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { all, identity, callProp, map, pipe, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

const check = ({ name, valid, invalid }) =>
  tester.run(name, plugin.rules[name], {
    valid,
    invalid: pipe(invalid, map(all({ code: identity, errors: 1 }))),
  });

check({
  name: "no-eager-combinator",
  valid: [
    "pipe(rows, [map(f)])",
    "pipe([map(f)])",
    "map(f)",
    "get('port', 80)",
    "get(['a.b'], fallback)",
    "get(path, fallback)",
    "get(path, null)",
    "const key='x'; get(key, 42)",
    "get(`prefix.${key}`, 0)",
    "map.call(f, ctx)",
    "callProp('split', '/', 2)",
    "eq(get('id'), id)",
    "tryCatch(load, recover)",
    "set('x', f)",
    "reduce(sum, 0)",
    "reduce((a, b) => a + b, () => 0)",
    "const reducer=(a,b)=>a+b;reduce(reducer,()=>0)",
    "map.pool(4, f)",
    "tap.if(test, effect)",
    "const map = (x, y) => x + y; map(a, b)",
    "import { map } from 'other'; map(items, fn)",
    "import * as r from 'riocuru'; function run(r) { return r.map(items, fn) }",
    "rows.map(fn, ctx)",
    "const { get } = config; get(data, 'x')",
  ],
  invalid: [
    "reduce([1, 2], sum)",
    "reduce(rows, (a, b) => a + b)",
    "map.call(rows, f, ctx)",
    "const {map: project}=require('riocuru');project(rows,f)",
    "const r=require('riocuru');const {map}=r;map(rows,f)",
    "const {map}=riocuru;map(rows,f)",
    "map(rows, f)",
    "assign(user, { name: f })",
    "get(row, 'name')",
    "get(row, [key])",
    "get(row, path, fallback)",
    "get({}, path)",
    "pluck(rows, 'id')",
    "filter(xs, ok)",
    "set(row, 'x', f)",
    "reduce(xs, sum, 0)",
    "map.pool(rows, 4, f)",
    "tap.if(row, test, effect)",
    "forEach.series(rows, save)",
    "map.series(rows, fn)",
    "all(row, { key: f })",
    "import * as r from 'riocuru'; r.map(rows, f)",
    "import { map as project } from 'riocuru'; project(rows, f)",
    "import * as r from 'riocuru'; const { map: project } = r; project(rows, f)",
    "import { pluck as project } from 'riocuru'; project(rows, 'id')",
  ],
});

check({
  name: "no-data-last-combinator",
  valid: [
    "const map = f => x => x + f; map(1)(2)",
    "import { filter } from 'other'; filter(f)(rows)",
    "function run(map) { return map(f)(rows) }",
    "pipe([load, send])()",
    "client.map(f)(rows)",
  ],
  invalid: [
    "filterOut(f)(rows)",
    "set('a', f)(row)",
    "map.series(f)(rows)",
    "map.pool(4, f)(rows)",
    "tap.if(ok, save)(row)",
    "import * as r from 'riocuru'; r.filter(f)(rows)",
    "import { filterOut as drop } from 'riocuru'; drop(f)(rows)",
  ],
});

tester.run("pipe diagnostic", plugin.rules["no-data-last-combinator"], {
  valid: ["pipe(x, [f, g])"],
  invalid: [
    {
      code: "pipe([f,g])(x)",
      errors: [{ message: "Use pipe(data, f, g) instead of pipe(f, g)(data)." }],
    },
  ],
});

check({
  name: "no-passthrough-wrapper",
  valid: [
    "tap(console.log)",
    "tap(text => console.log('received', text))",
    "tap(text => console.log(text.trim()))",
    "tap(() => console.log('ready'))",
    "tap(x => logger.log(x))",
    "tap(x => send(x))",
    "const console = logger; tap(x => console.log(x))",
    "import { tap } from 'other'; tap(x => console.log(x))",
    "map(tap(x => console.log(x)))",
    "const logItem = tap(x => console.log(x)); map(logItem)",
    "tap(x => console.log(x))(value, index)",
    "const parse = x => unknown(x); map(parse)",
    "map(x => parseInt(x))",
    "items.map(x => parseInt(x))",
    "map(x => callback(x))",
    "const parse = (x, radix) => parseInt(x, radix); const f = x => parse(x)",
    "const f = x => parseInt(x)",
    "const collect = (...args) => args; const f = x => collect(x)",
    "function read(x) { return arguments.length } const f = x => read(x)",
    "new Task(x => work(x))",
  ],
  invalid: [
    "const normalize = x => format(x)",
    "tap(text => console.log(text))",
    "pipe(load, tap(err => console.error(err)))",
    "import { tap as inspect } from 'riocuru'; inspect(x => console.warn(x))",
    "import * as r from 'riocuru'; r.tap(x => console.debug(x))",
    "tap(x => console.info(x))(value)",
  ],
});

check({
  name: "no-consecutive-collection-stages",
  valid: [
    "pipe([map(Number), map((v, i) => v + i)])",
    "const f = (v, i) => v + i; pipe([map(Number), map(f)])",
    "pipe([map(parseInt), map(f)])",
    "pipe([map(f), map(Number.parseInt)])",
    "pipe([filter(ok),filter((v,i,arr)=>arr[i])])",
    "pipe([map(f),some((v,i)=>i)])",
    "pipe([map(f),every((...args)=>args.length)])",
    "pipe([map(f),map(function(x) {return arguments[1]})])",
    "import save from 'store';pipe([map(save),some(ok)])",
    "pipe([map(x=>x+save(x)),some(ok)])",
    "pipe([map(tap(save)),some(ok)])",
    "pipe([map(x=>save(x)),every(ok)])",
    "const save = x => db.write(x); pipe([map(save), some(ok)])",
    "pipe([map(async x => x.id), map(f)])",
    "const map = f => f; pipe([map(f),map(g)])",
  ],
  invalid: ["pipe([map(x=>x.id),map(Number)])", "pipe([map(get('value')),map(Number)])"],
});

check({
  name: "no-eager-computed-pipe",
  valid: [
    "const x = f(a); trace(x); pipe(x,[g])",
    "const x = f(a); other(); pipe(x,[g])",
    "const x = process.env; pipe(x,[g])",
    "const x = map(f); pipe(x,[g])",
    "const x = 'ok'; pipe(x,[g])",
    "const pipe = run; pipe(f(x),[g])",
    "pipe({a, ...rest}, [f])",
  ],
  invalid: [
    "pipe(a+b,[f])",
    "pipe(new URL(url),[g])",
    "pipe({a:x.y},[g])",
    "pipe([x.id],[g])",
    "pipe({items:[{a:new URL(x)}]},[g])",
    "pipe({[key]:v},[g])",
    "pipe({...f(x)},[g])",
    "pipe({x:`id-${id}`},[g])",
    "const x=f(a);const y=pipe(x,[g]);",
    "const x=f(a);pipe(x,[g])",
    "function run(a){const x=f(a);return pipe(x,[g])}",
  ],
});

check({
  name: "no-eager-function-pipe",
  valid: [
    "const f=pipe(data,[g]);pipe(f,[h])",
    "const f=map(xs,fn);pipe(f,[h])",
    "const a=b,b=a;pipe(b,[h])",
    "const f=unknown(x);pipe(f,[g])",
  ],
  invalid: [
    // A comparison and all return a stage, values only included
    "const f=all([1,2]);pipe(f,[g])",
    "const f=all({a:1});pipe(f,[g])",
    "const f=all(values);pipe(f,[g])",
    "const f=eq(1,2);pipe(f,[h])",
    "const f = eq(f, 0); pipe(f,[h])",
    "pipe(f,[g]);function f(){return 5}",
    "const f=all({id:get('id')});pipe(f,[g])",
    "const f=map(Number);pipe(f,[g])",
    "const f=pipe([a,b]);pipe(f,[g])",
    "const f=get('a');const alias=f;pipe(alias,[g])",
    "const f=eq(get('x'),1);pipe(f,[g])",
    "const f=map.series(g);pipe(f,[h])",
  ],
});

check({
  name: "no-bare-console-stage",
  valid: [
    "function run(console) { return pipe([console.log, f]) }",
    "pipe([tap(console.log),f])",
    "pipe([logger.log,f])",
    "pipe([console.log.bind(console),f])",
  ],
  invalid: ["pipe([console.log,f])", "pipe(x,[f,console.error,g])"],
});

test("the recommended config reports eager combinators", pipe(
    () => new Linter(),
    callProp("verify", "map(rows, f)", [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    tap((messages) => assert.equal(messages.length, 1)),
    tap((messages) => assert.equal(messages[0].ruleId, "riocuru/no-eager-combinator")),
  ));

test("adapter discards the radix and the second map receives the index", pipe(
    ["10", "11", "12"],
    map((x) => parseInt(x)),
    tap((values) => assert.deepEqual(values, [10, 11, 12])),
    map((value, index) => value + index),
    tap((values) => assert.deepEqual(values, [10, 12, 14])),
  ));

test("unrelated bindings stay outside the riocuru rules", () =>
  pipe(
    () => new Linter(),
    callProp(
      "verify",
      `
      import { map, filter, pipe, flatten, callProp } from "other";
      map(get("id"));
      map(tap(log));
      filter(not(f));
      flatten(rows);
      pipe(x, [map(f),map(g)]);
      callProp("map", f);
    `,
      [...plugin.configs.recommended, { rules: { "no-undef": "off" } }],
    ),
    tap((messages) => assert.deepEqual(messages, [])),
  ));
