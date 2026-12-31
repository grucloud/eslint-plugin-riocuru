import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { append, callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

tester.run("riocuru/no-eager-computed-pipe", plugin.rules["no-eager-computed-pipe"], {
  valid: [
    // A pipe in a stage position returns a function: its first argument is a stage, here from a factory
    "find(pipe(findName({ lives, config }), isString));",
    "filterOut(pipe(findLiveById({ lives }), Boolean));",
    "switchCase(isString, pipe(provider.lives.getByType({ type }), first), identity);",
    "pipe(load, when(isReady, pipe(transform.make({ a }), save)));",
    "pipe(planQuery({ providers }), defaultsDeep({ start }))();",
    "all({ lives: pipe(listLives({ providers }), get('results')) });",
    "assign({ names: pipe(namesOf({ lives }), uniq) });",
    "evolve({ names: pipe(namesOf({ lives }), uniq) });",
    "all([pipe(left({ a }), size), pipe(right({ a }), size)]);",
    "pipe(load, pipe(nameOf({ lives }), callProp('trim')));",
    "riocuru.map(pipe(format({ unit }), append('!')));",
    // A const factory returning the pipe, whose every call is in a stage position
    "const transformName = ({ config }) => pipe(config.transformResourceName({ a }), trim); pipe(load, transformName({ config }));",
    "const transformName = ({ config }) => pipe(config.transformResourceName({ a }), trim); switchCase(isEmpty, '', transformName({ config }));",
    "const nameOf = (x) => pipe(make(x), trim); map(nameOf(1)); find(nameOf(2));",
    "pipe([createServer, get('port')])();",
    "pipe(rawEnv, [all({ port: pipe([get('PORT', 80), Number]) })]);",
    "pipe(Promise.resolve(domains), [map(normalize)]);",
    "pipe(process.env, [get('PORT')]);",
    "pipe(process.argv, [get(2)]);",
    "pipe([[get('newAccount'), sign, 400], [get('newOrder'), sign, 400]], map(check));",
    "pipe({ read: get('url'), parse: map(Number) }, run);",
    "pipe(`plain`, [identity]);",
    "pipe({ a, ...rest }, [assign({ c: () => 1 })]);",
    "pipe({ items: [1, , 2] }, [identity]);",
    "pipe(fn, compose);",
    "notPipe(fetch(url), [identity]);",
  ],
  invalid: [
    // Nothing shows that these pipes return a function
    { code: "const names = pipe(namesOf({ lives }), uniq);", errors: 1 },
    { code: "wrap(pipe(namesOf({ lives }), uniq));", errors: 1 },
    { code: "defaultsDeep({ isUp: pipe(client.getById, isUp) });", errors: 1 },
    { code: "pipe(pipe(namesOf({ lives }), uniq), save);", errors: 2 },
    { code: "other({ names: pipe(namesOf({ lives }), uniq) });", errors: 1 },
    // A factory with a call outside a stage position, exported, never called, used as a value, or a let
    { code: "const nameOf = (x) => pipe(make(x), trim); map(nameOf(1)); const n = nameOf(2);", errors: 1 },
    { code: "export const nameOf = (x) => pipe(make(x), trim); map(nameOf(1));", errors: 1 },
    { code: "const nameOf = (x) => pipe(make(x), trim);", errors: 1 },
    { code: "const nameOf = (x) => pipe(make(x), trim); map(nameOf);", errors: 1 },
    { code: "let nameOf = (x) => pipe(make(x), trim); map(nameOf(1));", errors: 1 },
    { code: "const nameOf = (x) => { return pipe(make(x), trim); }; map(nameOf(1));", errors: 1 },
    { code: "wrap((x) => pipe(make(x), trim));", errors: 1 },
    {
      code: "pipe(undefined, [createServer]);",
      errors: [{ message: "Use pipe(...)() instead of pipe(undefined, [...])." }],
    },
    {
      code: "pipe([[fetch(url), 400]], map(check));",
      errors: [{ message: "Data first: pass raw input into pipe(...) and move computations into stages." }],
    },
    {
      code: "pipe(`${host}/dir`, [fetch]);",
      errors: [{ message: "Do not interpolate in eager pipe input; derive it as a stage." }],
    },
    {
      code: "pipe(buf[offset + 1], [identity]);",
      errors: [{ message: "Avoid indexed lookup in eager pipe input; use callProp('at', ...) or get(...)." }],
    },
    {
      code: "pipe(a.b, [identity]);",
      errors: [
        {
          message:
            "Avoid member access in eager pipe input; pass the base object and use get(...) as the first stage.",
        },
      ],
    },
    {
      code: "(node) => pipe(node.body.properties, [every(isIdentProp)]);",
      errors: [
        {
          message:
            "Avoid member access in eager pipe input; pass the base object and use get(...) as the first stage.",
        },
      ],
    },
    {
      code: "pipe(fetch(url), [callProp('json')]);",
      errors: [{ message: "Data first: pass raw input into pipe(...) and move computations into stages." }],
    },
    {
      code: "pipe(Promise.all([a, b]), [map(identity)]);",
      errors: [{ message: "Data first: pass raw input into pipe(...) and move computations into stages." }],
    },
    {
      code: "pipe({ port: Number(env.PORT) }, [start]);",
      errors: [
        { message: "Data first: pass raw input into pipe(...) and derive fields with all({ ... }) or assign({ ... })." },
      ],
    },
    {
      code: "pipe({ items: [getItem()] }, [start]);",
      errors: [
        { message: "Data first: pass raw input into pipe(...) and derive fields with all({ ... }) or assign({ ... })." },
      ],
    },
  ],
});

tester.run("riocuru/no-data-last-combinator", plugin.rules["no-data-last-combinator"], {
  valid: [
    "pipe([createServer])();",
    "pipe(items, [filter(isReady)]);",
    "buildClient({ timeoutMs })(directory);",
    "obj.filter(p)(items);",
  ],
  invalid: [
    {
      code: "filter(isReady)(items);",
      errors: [{ message: "Avoid data-last call filter(...)(data); feed data into pipe(data, filter(...)) first." }],
    },
    {
      code: "switchCase(ok, yes, no)(value);",
      errors: [{ message: "Avoid data-last call switchCase(...)(data); feed data into pipe(data, switchCase(...)) first." }],
    },
  ],
});

tester.run("riocuru/no-object-assign-mutation", plugin.rules["no-object-assign-mutation"], {
  valid: [
    "Object.assign(new Error(detail), { status });",
    "Object.assign(new TypeError('bad'), { code: 1 });",
    "Object.assign();",
    "other.assign(state, { ready: true });",
    "pipe(entry, [assign({ status: () => 'valid' })]);",
  ],
  invalid: [
    {
      code: "Object.assign(state, { ready: true });",
      errors: [
        { message: "Avoid in-place Object.assign mutation; use riocuru assign({ ... }) (keep Object.assign only for Error metadata)." },
      ],
    },
    {
      code: "Object.assign(new Set(), source);",
      errors: [
        { message: "Avoid in-place Object.assign mutation; use riocuru assign({ ... }) (keep Object.assign only for Error metadata)." },
      ],
    },
  ],
});

tester.run("riocuru/no-imperative-control-flow", plugin.rules["no-imperative-control-flow"], {
  valid: [
    // A function which only throws names a failure
    "const fail = (message) => () => { throw new Error(message); };",
    "function fail(error) { throw error; }",
    "const api = { fail(error) { throw error; } };",
    "const ok = pipe([switchCase(Boolean, identity, rejectBad)]);",
    // A loop that yields produces a sequence
    "function* iterate({ state, next }) { while (state) { yield state; state = next(state); } }",
    "function* count() { for (let i = 0; ; i++) yield i; }",
    "function* pairs(xs, ys) { for (const x of xs) for (const y of ys) yield [x, y]; }",
    "function* poll(read) { let x; do { x = read(); yield x; } while (x); }",
    "function* flat(xss) { for (const xs of xss) yield* xs; }",
    "async function* lines(stream) { for await (const chunk of stream) yield* chunk; }",
    "const rows = { *all() { while (true) yield 1; } };",
    "const rows = async function* () { while (true) yield 1; };",
  ],
  invalid: [
    // A loop that does not yield, in a generator or around one
    { code: "function* f(xs) { while (ok) go(); yield 1; }", errors: [{ message: "Avoid while loops; model iteration as a pipeline." }] },
    { code: "function* f() { while (ok) { while (busy) wait(); yield 1; } }", errors: [{ message: "Avoid while loops; model iteration as a pipeline.", column: 30 }] },
    { code: "while (ok) { run(function* () { yield 1; }); }", errors: [{ message: "Avoid while loops; model iteration as a pipeline." }] },
    { code: "function* f(o) { for (const k in o) yield k; }", errors: [{ message: "Avoid for..in loops; use Object.entries with map or filter instead." }] },
    { code: "function* f() { if (ok) yield 1; }", errors: [{ message: "Avoid if statements; use switchCase or tap.if instead." }] },
    { code: "async function* f() { while (ok) yield await read(); }", errors: [{ message: "Avoid await; return promises directly from pipeline stages." }] },
    { code: "if (ok) doIt();", errors: [{ message: "Avoid if statements; use switchCase or tap.if instead." }] },
    { code: "for (let i = 0; i < 1; i++) {}", errors: [{ message: "Avoid for loops; use map, filter, or reduce instead." }] },
    { code: "for (const k in obj) {}", errors: [{ message: "Avoid for..in loops; use Object.entries with map or filter instead." }] },
    { code: "for (const x of xs) {}", errors: [{ message: "Avoid for..of loops; use map or map.series instead." }] },
    { code: "while (ok) {}", errors: [{ message: "Avoid while loops; model iteration as a pipeline." }] },
    { code: "do {} while (ok);", errors: [{ message: "Avoid do..while loops; model iteration as a pipeline." }] },
    { code: "switch (x) { default: break; }", errors: [{ message: "Avoid switch statements; use switchCase instead." }] },
    { code: "try { go(); } catch (e) {}", errors: [{ message: "Avoid try/catch statements; use tryCatch instead." }] },
    { code: "try { go(); } finally { clean(); }", errors: [{ message: "Avoid try/finally statements; use tryCatch(attempt, undefined, cleanup) instead." }] },
    { code: "try { go(); } catch (e) {} finally { clean(); }", errors: [{ message: "Avoid try/catch/finally statements; use tryCatch(attempt, recover, cleanup) instead." }] },
    { code: "throw new Error('x');", errors: [{ message: "Avoid throw statements; reject promises or use tryCatch, or move the throw into a function of its own." }] },
    // A block which is not the body of a function
    { code: "{ throw new Error('x'); }", errors: [{ message: "Avoid throw statements; reject promises or use tryCatch, or move the throw into a function of its own." }] },
    { code: "const f = (x) => { if (x) { throw x; } };", errors: [{ message: "Avoid if statements; use switchCase or tap.if instead." }, { message: "Avoid throw statements; reject promises or use tryCatch, or move the throw into a function of its own." }] },
    { code: "const f = (x) => { log(x); throw x; };", errors: [{ message: "Avoid throw statements; reject promises or use tryCatch, or move the throw into a function of its own." }] },
    { code: "const f = async (x) => { throw x; };", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }] },
    { code: "const f = async () => await go();", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }, { message: "Avoid await; return promises directly from pipeline stages." }] },
    { code: "const f = async function() { return 1; };", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }] },
    { code: "async function f() { return 1; }", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }] },
  ],
});

tester.run("riocuru/no-block-arrow", plugin.rules["no-block-arrow"], {
  valid: [
    "const f = pipe([a, b]);",
    "const obj = () => ({ ok: true });",
    "const statements = (db) => ({ one: db.prepare('SELECT 1') });",
    "const hostsResource = pipe([get('db'), statements, (queries) => ({ getHost: (id) => queries.one.get(id) })]);",
    // Statements run for their effects, with nothing returned
    "pipe(load, tap(() => { assert(config); }));",
    "pipe(load, tap((params) => { assert(params.id); logger.debug(`load ${params.id}`); }));",
    "forEach((item) => { console.log(item); });",
    // A throw has no form without a block
    "const fail = (message) => () => { throw new Error(message); };",
  ],
  invalid: [
    {
      // A throw after an effect
      code: "const f = (x) => { log(x); throw x; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // An empty block
      code: "pipe(load, tap(() => {}));",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A return after the effects
      code: "const f = (x) => { log(x); return x; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A statement that is not an expression
      code: "const f = (x) => { if (x) log(x); };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      code: "const hostsResource = ({ db }) => { const statements = { one: db.prepare('SELECT 1') }; return { getHost: (id) => statements.one.get(id) }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      code: "const authResource = ({ db, config }) => { const statements = { one: db.prepare('x') }; const sessionOf = sessionOfRequest({ statements }); return { sessionOf }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      code: "const f = (x) => { return x; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A stage defined in the block, a function: it moves to the module
      code: "const f = ({ db }) => { const statements = { one: db.prepare('x') }; const one = (id) => statements.one.get(id); return { one }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A pipeline defined in the block
      code: "const f = ({ db }) => { const status = pipe([get('id'), read]); return { status }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A local value before returning a pipe, not an object
      code: "const f = (dir) => { const base = resolve(dir); return pipe([relativeTo(base)]); };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // let, not const
      code: "const f = ({ db }) => { let statements = {}; return { statements }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // Nothing created: an expression body
      code: "const f = () => { return { ok: true }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
    {
      // A statement other than a declaration
      code: "const f = ({ db }) => { const statements = {}; db.exec('x'); return { statements }; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
  ],
});

tester.run("riocuru/no-passthrough-wrapper", plugin.rules["no-passthrough-wrapper"], {
  valid: [
    // The function has no value yet when the pipeline is built
    "const poll = pipe(wait, (context) => poll(context));",
    "const start = pipe(wait, (context) => poll(context)); const poll = pipe(ask, start);",
    "let poll = pipe(wait, (context) => poll(context));",
    "const create = () => { const poll = pipe(wait, (context) => poll(context)); return poll; };",
    "(name) => list.has(name);",
    "(x) => fn(y);",
    "(x) => y;",
    "(a, b) => fn(a, b);",
    "({ x }) => x;",
    "() => fn(1);",
    "() => obj.fn();",
    // A stage calling a function without the value it gets: net.createServer(value) would take it as options
    "() => createNetServer();",
    // The stage drops the value pipe gets
    // A built-in method that needs its receiver, or the index map gives: Array.from(x, i) calls i
    "(x) => Promise.resolve(x);",
    "(x) => other.from(x);",
    "(x) => Array[name](x);",
    "(x) => Math.PI(x);",
    "map((keys) => Array.from(keys));",
    "const Array = { from }; const f = (keys) => Array.from(keys);",
    "pipe(() => createServer(), listen)(options);",
    "pipe(config, () => createServer(), listen);",
    "pipe(() => createServer(), listen);",
    "pipe(load, () => createServer(), listen)();",
    "pipe([load, () => createServer()])();",
    "pipe(x, [() => createServer(), listen])();",
    "run(() => createServer(), listen)();",
    "pipe(() => server.create(), listen)();",
    "pipe(async () => createServer(), listen)();",
    "wrap(pipe(() => createServer(), listen));",
    "import { pipe } from 'other'; pipe(() => createServer(), listen)();",
    // A name may hold a function, a computed argument runs in the arrow, several arguments
    "pipe(() => randomBytes(size), hex)();",
    "pipe(() => randomBytes(n * 2), hex)();",
    "pipe(() => randomBytes(`${n}`), hex)();",
    "pipe(() => randomBytes(9, done), hex)();",
    "pipe(() => randomBytes(9), hex)(seed);",
    "pipe(id, () => randomBytes(9), hex)();",
    // switchCase, when and unless forward every argument they get: kept unless the call gets one value
    "switchCase(isString, (value) => JSON.stringify(value), identity);",
    "const print = switchCase(isString, (value) => JSON.stringify(value), identity);",
    "pipe(load, map(switchCase(isString, (value) => JSON.stringify(value), identity)));",
    "pipe(switchCase(isString, (value) => JSON.stringify(value), identity), save);",
    "wrap(switchCase(isString, (value) => JSON.stringify(value), identity));",
    "pipe(load, other(isString, (value) => JSON.stringify(value)));",
    "pipe(load, switchCase(isString, pipe((value, index) => JSON.stringify(value), save), identity));",
    // Comparison with a function operand reads the stage input; () => eq(get('a'), 1)() drops it
    "() => eq(get('a'), 1)();",
    "() => eq(1, get('a'))();",
    "async () => eq(a, b)();",
    "() => eq(a, b)(x);",
    "() => eq(a, b);",
    "() => other(a, b)();",
    "import { eq } from 'other'; () => eq(a, b)();",
    // A pipe whose first stage reads its input: pipe(load, parse)() drops the outer input
    "() => pipe(load, parse)();",
    "() => pipe((x) => transform(x, 1), parse)();",
    "() => pipe(data, parse)();",
    "import { pipe } from 'other'; () => pipe(() => x, parse)();",
  ],
  invalid: [
    // Defined before
    {
      code: "const poll = pipe(ask); const start = pipe(wait, (context) => poll(context));",
      errors: [{ message: "Pass poll directly instead of (context) => poll(context)." }],
    },
    // Read when start runs, after poll has its value
    {
      code: "const start = (options) => pipe(options, wait, (context) => poll(context)); const poll = pipe(ask);",
      errors: [{ message: "Pass poll directly instead of (context) => poll(context)." }],
    },
    // A parameter
    {
      code: "const create = (poll) => pipe(wait, (context) => poll(context));",
      errors: [{ message: "Pass poll directly instead of (context) => poll(context)." }],
    },
    {
      code: "(value) => value;",
      errors: [{ message: "Use identity from riocuru instead of (x) => x." }],
    },
    {
      code: "(text) => parseJson(text);",
      errors: [{ message: "Pass parseJson directly instead of (text) => parseJson(text)." }],
    },
    {
      code: "(text) => JSON.parse(text);",
      errors: [{ message: "Pass JSON.parse directly instead of (text) => JSON.parse(text)." }],
    },
    {
      code: "pipe(params, callProp('keys'), (keys) => Array.from(keys));",
      errors: [{ message: "Pass Array.from directly instead of (keys) => Array.from(keys)." }],
    },
    { code: "pipe(text, (body) => JSON.parse(body));", errors: 1 },
    { code: "pipe(value, (n) => Math.abs(n));", errors: 1 },
    {
      code: "pipe(() => createMockServer(), listen)();",
      errors: [{ message: "Pass createMockServer directly instead of () => createMockServer(): pipe(...)() runs its first stage without a value." }],
    },
    { code: "pipe([() => createMockServer(), listen])();", errors: 1 },
    { code: "riocuru.pipe(() => createMockServer())();", errors: 1 },
    {
      code: "pipe(() => randomBytes(9), callProp('toString', 'hex'))();",
      errors: [{ message: "Start the pipe with 9 and pass randomBytes as its first stage instead of () => randomBytes(9)." }],
    },
    { code: "pipe([() => readFile('a.json'), JSON.parse])();", errors: 1 },
    { code: "pipe(() => load(`plain`), parse)();", errors: 1 },
    { code: "pipe(() => createServer(1), listen)();", errors: 1 },
    {
      code: "not(() => eq(options.defaultExclude, false)());",
      errors: [
        {
          message:
            "Pass eq(options.defaultExclude, false) directly instead of () => eq(options.defaultExclude, false)().",
        },
      ],
    },
    { code: "() => gt(count, 0)();", errors: 1 },
    { code: "() => riocuru.lte(a, b)();", errors: 1 },
    {
      code: "() => pipe(() => resources, some(check))();",
      errors: [
        {
          message: "Pass pipe(...) directly instead of () => pipe(...)().",
        },
      ],
    },
    { code: "() => pipe([() => resources, some(check)])();", errors: 1 },
    // A later pipe stage gets one value, and passes it on to the tests and branches of switchCase, when and unless
    {
      code: "pipe(load, switchCase(isString, (value) => JSON.stringify(value), identity));",
      errors: [{ message: "Pass JSON.stringify directly instead of (value) => JSON.stringify(value)." }],
    },
    { code: "pipe(load, when(isString, (text) => trimText(text)));", errors: 1 },
    { code: "pipe(value, unless(isEmpty, (value) => format(value)));", errors: 1 },
    {
      code: "pipe(() => value, switchCase(isString, pipe(switchCase(isEmpty, identity, (value) => JSON.stringify(value))), identity))();",
      errors: 1,
    },
    { code: "pipe(load, riocuru.switchCase((value) => isReady(value), save, identity));", errors: 1 },
  ],
});

tester.run("riocuru/no-destructure-pipe-wrapper", plugin.rules["no-destructure-pipe-wrapper"], {
  valid: [
    "pipe([get('res'), send]);",
    "({ a, b }) => pipe(a, [send]);",
    "({ x }) => pipe(y, [send]);",
    "({ x }) => notPipe(x, [send]);",
    // A later stage reads the field from the scope
    "({ id }) => pipe(id, [(id) => one(id), assign({ rows: () => rowsOf(id) })]);",
    // The function calls itself in a stage
    "const walk = ({ node }) => pipe(node, [get('parent'), (parent) => walk({ node: parent })]);",
  ],
  invalid: [
    {
      code: "({ res: response }) => pipe(response, [send]);",
      errors: [{ message: "Replace ({ res }) => pipe(...) with pipe(get('res'), ...)." }],
    },
    {
      // A stage's own parameter of the same name doesn't read the field
      code: "({ id }) => pipe(id, [(id) => one(id), ok()]);",
      errors: [{ message: "Replace ({ id }) => pipe(...) with pipe(get('id'), ...)." }],
    },
  ],
});

tester.run("riocuru/no-logical-operators", plugin.rules["no-logical-operators"], {
  valid: [
    "const x = a ?? b;",
    "const ok = and([isString, not(isEmpty)]);",
    "const either = or([isA, isB]);",
    "const params = { name, ...(keyPair && { KeyName: keyPair.name }) };",
  ],
  invalid: [
    {
      code: "const params = { ...(a && b && { c }), d };",
      errors: [{ message: "Avoid inline &&; compose predicates with riocuru and(...).", column: 22 }],
    },
    {
      code: "const items = [...(a && [b])];",
      errors: [{ message: "Avoid inline &&; compose predicates with riocuru and(...)." }],
    },
    {
      code: "const params = { ...(a && b) };",
      errors: [{ message: "Avoid inline &&; compose predicates with riocuru and(...)." }],
    },
    {
      code: "const params = { ...(a || { b }) };",
      errors: [{ message: "Avoid inline ||; compose predicates with riocuru or(...) (or use ?? for nullish defaults)." }],
    },
    {
      code: "f(...(a && { b }));",
      errors: [{ message: "Avoid inline &&; compose predicates with riocuru and(...)." }],
    },
    {
      code: "const ok = a && b;",
      errors: [{ message: "Avoid inline &&; compose predicates with riocuru and(...)." }],
    },
    {
      code: "const either = a || b;",
      errors: [
        { message: "Avoid inline ||; compose predicates with riocuru or(...) (or use ?? for nullish defaults)." },
      ],
    },
  ],
});

tester.run("riocuru/no-manual-pick", plugin.rules["no-manual-pick"], {
  valid: [
    "(info) => ({ info });",
    "() => ({ ok: true });",
    "({}) => ({});",
    "({ a, b }) => ({ a, c: b });",
    "({ a, ...rest }) => ({ a, ...rest });",
    "({ a = 1 }) => ({ a });",
    "({ a }) => ({ a: fn(a) });",
    "({ [k]: v }) => ({ [k]: v });",
    "({ a }) => ({ [k]: a });",
    "(x) => ({ a: x.b });",
    "(x) => ({ a: y.a });",
    "(x) => ({ a: x[a] });",
    "(x) => ({ a: x?.a });",
    "(x) => ({ a: x.a.b });",
    "(x) => ({ [a]: x.a });",
    "(x) => ({ a() { return x.a; } });",
    "(x) => ({ a });",
    "(x) => ({ ...x });",
    "(x) => ({ 1: x.a });",
    '(x) => ({ "a.b": x.a });',
    "(x) => ({});",
    "async (x) => ({ a: x.a });",
    "(x, y) => ({ a: x.a });",
    'all({ a: get("b") });',
    'all({ a: get("a", 0) });',
    'all({ a: get("a"), b: pipe(get("b"), Number) });',
    'all({ "a.b": get("a.b") });',
    "all({});",
    'all([get("a")]);',
    'all({ a: get("a") }, extra);',
    'import all from "other"; all({ a: get("a") });',
  ],
  invalid: [
    {
      code: "({ status }) => ({ status });",
      errors: [
        { message: 'Use riocuru pick(["status"]) instead of manually destructuring and rebuilding the same keys.' },
      ],
    },
    {
      code: "({ crv, kty, x, y }) => ({ crv, kty, x, y });",
      errors: [
        { message: 'Use riocuru pick(["crv", "kty", "x", "y"]) instead of manually destructuring and rebuilding the same keys.' },
      ],
    },
    {
      code: "(version) => ({ Key: version.Key, VersionId: version.VersionId });",
      errors: [
        { message: 'Use riocuru pick(["Key", "VersionId"]) instead of rebuilding an object from the same keys.' },
      ],
    },
    {
      code: '(x) => ({ "a": x.a });',
      errors: [{ message: 'Use riocuru pick(["a"]) instead of rebuilding an object from the same keys.' }],
    },
    {
      code: 'all({ a: get("a"), b: get("b") });',
      errors: [{ message: 'Use riocuru pick(["a", "b"]) instead of all({ key: get(key) }).' }],
    },
    {
      code: "({ a: x, b: y }) => ({ b: y, a: x });",
      errors: [
        { message: 'Use riocuru pick(["a", "b"]) instead of manually destructuring and rebuilding the same keys.' },
      ],
    },
  ],
});

const blocks = (name) => `Avoid ${name}: a synchronous call blocks the event loop until it returns.`;
const fsMessage = ({ name, stem }) => `${blocks(name)} Return the promise of ${stem} from node:fs/promises instead.`;
const existsMessage = `${blocks("existsSync")} Return the promise of access from node:fs/promises instead: it rejects when the path is missing.`;
const callbackMessage = ({ name, stem }) =>
  `${blocks(name)} Return the promise of promisify(${stem}) instead, with promisify from node:util.`;
const otherMessage = pipe(blocks, append(" Return the promise of an asynchronous version instead."));

tester.run("riocuru/no-sync", plugin.rules["no-sync"], {
  valid: [
    "readFile(path);",
    "fs.readFile(path);",
    "new DatabaseSync(path);",
    "fs[readFileSync](path);",
    "factory()();",
    "Sync();",
    "class A { #readSync() {} run() { return this.#readSync(); } }",
  ],
  invalid: [
    {
      code: "readFileSync(path);",
      errors: [{ message: fsMessage({ name: "readFileSync", stem: "readFile" }) }],
    },
    {
      code: "fs.readdirSync(directory, { withFileTypes: true });",
      errors: [{ message: fsMessage({ name: "readdirSync", stem: "readdir" }) }],
    },
    {
      code: "fs?.existsSync(path);",
      errors: [{ message: existsMessage }],
    },
    {
      code: "pipe(command, (command) => execSync(command));",
      errors: [{ message: callbackMessage({ name: "execSync", stem: "exec" }) }],
    },
    {
      code: 'generateKeyPairSync("ec", { namedCurve: "P-256" });',
      errors: [{ message: callbackMessage({ name: "generateKeyPairSync", stem: "generateKeyPair" }) }],
    },
    {
      code: "spawnSync(command);",
      errors: [{ message: otherMessage("spawnSync") }],
    },
  ],
});

tester.run("riocuru/no-typeof", plugin.rules["no-typeof"], {
  valid: [
    // No predicate for these ones
    `typeof x === "number";`,
    `typeof x;`,
    `typeof x === y;`,
    `typeof x < "string";`,
    `typeof x === \`string\`;`,
    `typeof x === "constructor";`,
    `typeof x === "bigint";`,
    "isString(x);",
    "isFunction(cb);",
    "pipe(x, not(isString));",
  ],
  invalid: [
    {
      code: `typeof x === "string";`,
      errors: [{ message: `Use riocuru isString instead of typeof === "string".` }],
    },
    {
      code: `typeof x == "function";`,
      errors: [{ message: `Use riocuru isFunction instead of typeof == "function".` }],
    },
    {
      code: `"object" === typeof x;`,
      errors: [{ message: `Use riocuru isObject instead of typeof === "object".` }],
    },
    {
      code: `typeof x !== "string";`,
      errors: [{ message: `Use riocuru not(isString) instead of typeof !== "string".` }],
    },
    {
      code: `typeof x != "object";`,
      errors: [{ message: `Use riocuru not(isObject) instead of typeof != "object".` }],
    },
  ],
});

tester.run("riocuru/no-ternary", plugin.rules["no-ternary"], {
  valid: ["const x = switchCase(ok, () => 1, () => 2);"],
  invalid: [
    {
      code: "const x = ok ? 1 : 2;",
      errors: [{ message: "Avoid ternary (? :); branch with riocuru switchCase(...)." }],
    },
  ],
});

tester.run("riocuru/no-strict-equality", plugin.rules["no-strict-equality"], {
  valid: [
    // no-typeof reports the types which have a predicate
    `const isBigInt = (x) => typeof x === "bigint";`,
    `"number" !== typeof x;`,
    `const typeIs = (type) => (x) => typeof x === type;`,
    "assert(index >= 0);",
    'assert(index > 0, `${ip} below ${cidr}`);',
    "assert.ok(left === right);",
    "const ok = eq(get('status'), 'valid');",
    "const changed = not(eq(undefined));",
    "const covers = lte(prefixLength(network), prefixLength);",
    "const sum = a + b;",
    "const shifted = a << 2;",
    // prefer-is-empty reports a length compared with 0
    "(xs) => xs.length > 0;",
  ],
  invalid: [
    {
      code: "check(index >= 0);",
      errors: [{ message: "Avoid inline >=; compare with riocuru gte(left, right), a stage: with two values, call it, gte(left, right)()." }],
    },
    {
      code: "assert(isValid(index >= 0));",
      errors: [{ message: "Avoid inline >=; compare with riocuru gte(left, right), a stage: with two values, call it, gte(left, right)()." }],
    },
    {
      code: "const ok = status === 'valid';",
      errors: [{ message: "Avoid inline ===; compare with riocuru eq(left, right), a stage: with two values, call it, eq(left, right)()." }],
    },
    {
      code: "const changed = status !== 'valid';",
      errors: [{ message: "Avoid inline !==; compare with riocuru not(eq(left, right)), a stage: with two values, call it, not(eq(left, right))()." }],
    },
    {
      code: "() => prefixLength(network) <= prefixLength(block);",
      errors: [{ message: "Avoid inline <=; compare with riocuru lte(left, right), a stage: with two values, call it, lte(left, right)()." }],
    },
    { code: "(x) => x.count < 10;", errors: [{ message: "Avoid inline <; compare with riocuru lt(left, right), a stage: with two values, call it, lt(left, right)()." }] },
    { code: "(x) => x.count > 10;", errors: [{ message: "Avoid inline >; compare with riocuru gt(left, right), a stage: with two values, call it, gt(left, right)()." }] },
    { code: "(x) => x.count >= 10;", errors: [{ message: "Avoid inline >=; compare with riocuru gte(left, right), a stage: with two values, call it, gte(left, right)()." }] },
  ],
});

tester.run("riocuru/no-manual-spread-assign", plugin.rules["no-manual-spread-assign"], {
  valid: [
    "assign({ images: pipe([get('images'), JSON.parse]) });",
    "({ a, ...rest }) => ({ ...other, a });",
    "({ a, ...rest }) => ({ ...getObj(), a });",
    "({ a, ...rest }) => ({ a });",
    "({ a }) => ({ a });",
    "({ ...rest }) => rest;",
    // A rename: the output no longer has the destructured key
    "({ id, ...other }) => ({ requestValidatorId: id, ...other });",
    "({ id, type, value, ...other }) => ({ keyId: id, keyType: type, id: value, ...other });",
    // A dropped key
    "({ a, b, ...rest }) => ({ ...rest, a: f(a, b) });",
  ],
  invalid: [
    {
      // Every destructured key written back, one as a string key
      code: "({ a, b, ...rest }) => ({ ...rest, a: f(a), 'b': b });",
      errors: [
        { message: "Use riocuru assign({ ... }) instead of destructuring ...rest and spreading it back into a new object." },
      ],
    },
    {
      // A string key in the pattern, a computed key ignored
      code: "({ 'a': x, [k]: y, ...rest }) => ({ ...rest, a: f(x) });",
      errors: [
        { message: "Use riocuru assign({ ... }) instead of destructuring ...rest and spreading it back into a new object." },
      ],
    },
    {
      code: "({ images, ...photo }) => ({ ...photo, images: JSON.parse(images) });",
      errors: [
        { message: "Use riocuru assign({ ... }) instead of destructuring ...photo and spreading it back into a new object." },
      ],
    },
  ],
});

tester.run("riocuru/no-inline-negation", plugin.rules["no-inline-negation"], {
  valid: ["not(Boolean);", "const obj = { useJwk: !accountUrl };"],
  invalid: [
    {
      code: "(x) => !isValid(x);",
      errors: [
        { message: "Avoid inline negation arrow (=> !...); wrap the predicate with riocuru not(...)." },
      ],
    },
    {
      code: "() => !allowedOrigin;",
      errors: [
        { message: "Avoid inline negation arrow (=> !...); wrap the predicate with riocuru not(...)." },
      ],
    },
  ],
});

tester.run("riocuru/no-eager-function-pipe", plugin.rules["no-eager-function-pipe"], {
  valid: [
    "pipe([createServer, get('port')])();",
    "const data = { a: 1 }; pipe(data, [get('a')]);",
    "let uninit; pipe(uninit, [identity]);",
    "pipe(unknownGlobal, [identity]);",
    "const run = (val) => pipe(val, [identity]);",
    "pipe(fn, other);",
  ],
  invalid: [
    {
      code: "pipe(() => 1, [identity]);",
      errors: [
        {
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        },
      ],
    },
    {
      code: "pipe(function() { return 1; }, [identity]);",
      errors: [
        {
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        },
      ],
    },
    {
      code: "const getResponse = () => 1; pipe(getResponse, [respond]);",
      errors: [
        {
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        },
      ],
    },
    {
      code: "function getResponse() { return 1; } pipe(getResponse, [respond]);",
      errors: [
        {
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        },
      ],
    },
    {
      code: "const getResponse = () => 1; const f = () => pipe(getResponse, [respond]);",
      errors: [
        {
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-map-get", plugin.rules["no-map-get"], {
  valid: [
    'pluck("name");',
    "map(x);",
    'map(obj.get("name"));',
    'map(other("name"));',
    'map(get("name", ""));',
    "map(a, b);",
  ],
  invalid: [
    {
      code: 'map(get("name"));',
      errors: [{ message: "Use pluck(...) from riocuru instead of map(get(...))." }],
    },
    {
      code: 'map(get("a.b"));',
      errors: [{ message: "Use pluck(...) from riocuru instead of map(get(...))." }],
    },
    {
      code: 'map(get(["a", 0]));',
      errors: [{ message: "Use pluck(...) from riocuru instead of map(get(...))." }],
    },
  ],
});

tester.run("riocuru/no-map-tap", plugin.rules["no-map-tap"], {
  valid: [
    "forEach(run);",
    "map(x);",
    "map(obj.tap(run));",
    "map(tap.other(run));",
    "map(other(run));",
    "map(a, b);",
  ],
  invalid: [
    {
      code: "map(tap(run));",
      errors: [{ message: "Use forEach(run) from riocuru instead of map(tap(run))." }],
    },
    {
      code: "map(tap.if(ok, run));",
      errors: [{ message: "Use forEach(run) from riocuru instead of map(tap(run))." }],
    },
  ],
});

tester.run("riocuru/no-method-wrapper", plugin.rules["no-method-wrapper"], {
  valid: [
    'callProp("split", "\\n");',
    "({ x }) => x.foo();",
    "(x) => x.a;",
    "(x) => fn(x);",
    "(name) => list.has(name);",
    "(x) => x[m]();",
    "(x) => x.a.b();",
    "(x) => x.foo(x);",
    "(x) => x.foo(x.bar);",
    "(buf) => buf.writeUInt8((buf[0] & 0x7f) | 0x01, 0);",
    "(x) => x.foo([ , x]);",
    "(x) => x.foo({ a: x });",
    "(x) => x.foo(fn());",
    "(x) => x.foo(`${x}`);",
    "(a, b) => a.foo(b);",
  ],
  invalid: [
    {
      code: '(text) => text.split("\\n");',
      errors: [
        {
          message:
            'Use callProp("split"...) from riocuru instead of (text) => text.split(...).',
        },
      ],
    },
    {
      code: "(reader) => reader.cancel();",
      errors: [
        {
          message:
            'Use callProp("cancel"...) from riocuru instead of (reader) => reader.cancel(...).',
        },
      ],
    },
    {
      code: "(spec) => spec.matchesKey(publicKey);",
      errors: [
        {
          message:
            'Use callProp("matchesKey"...) from riocuru instead of (spec) => spec.matchesKey(...).',
        },
      ],
    },
  ],
});

tester.run("riocuru/no-destructure-call", plugin.rules["no-destructure-call"], {
  valid: [
    'pipe([get("x"), fn]);',
    "({ x }) => obj.method(x);",
    "({ x }) => fn(x, other);",
    "({ x, y }) => fn(x);",
    "({ ...rest }) => fn(rest);",
    "({ [k]: x }) => fn(x);",
    "({ x = 1 }) => fn(x);",
    "({ x }) => x;",
    "({ x }) => fn(y);",
    "({ x }) => fn(y.z);",
    "({ x }) => fn(x[0]);",
    "({ x }) => pipe(x, [fn]);",
  ],
  invalid: [
    {
      code: "({ x }) => fn(x);",
      errors: [{ message: "Replace ({ x }) => fn(...) with pipe(get('x'), fn)." }],
    },
    {
      code: "({ onRenew: notify }) => checkAndRenew(notify);",
      errors: [
        {
          message:
            "Replace ({ onRenew }) => checkAndRenew(...) with pipe(get('onRenew'), checkAndRenew).",
        },
      ],
    },
    {
      code: "({ req }) => parse(req.url);",
      errors: [{ message: "Replace ({ req }) => parse(...) with pipe(get('req.url'), parse)." }],
    },
    {
      code: "({ account: acc }) => validate(acc.key.id);",
      errors: [
        {
          message:
            "Replace ({ account }) => validate(...) with pipe(get('account.key.id'), validate).",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-manual-includes", plugin.rules["no-manual-includes"], {
  valid: [
    'isIn(["a", "b"]);',
    "(x) => x.includes(x);",
    "(x) => state.allowed.includes(x);",
    "(x) => allowed?.includes(x);",
    "(x) => allowed[includes](x);",
    "async (x) => allowed.includes(x);",
    "() => allowed.includes(x);",
    // includes looks for a substring
    'const text = "hello"; (x) => text.includes(x);',
    "const text = `hello`; (x) => text.includes(x);",
    "const isPartOf = (text) => (part) => text.includes(part);",
    "({ text, part }) => pipe(text, includes(part));",
    // isIn(list) would read the list too early
    "let list = []; list = load(); (x) => list.includes(x);",
    "const has = (x) => list.includes(x); const list = [];",
    // Destructured: the list, or the item, comes from elsewhere
    '({ list }) => list.includes("a");',
    "({ item }) => list.includes(item);",
    "({ list }) => list.includes(list[0]);",
    "({ list, item }) => list.includes(item, 1);",
    "({ list, item }) => list.sub.includes(item);",
    '(x) => ["a", "b"].includes(y);',
    '(x) => ["a", "b"].includes(x, 1);',
    '(x) => ["a", "b"].indexOf(x);',
    '({ x }) => ["a", "b"].includes(x);',
    'pipe(allowed, includes(status));',
    'pipe("hello", includes("ell"));',
    'pipe(["a", "b"], map(f));',
    'pipe(() => ["a", "b"], includes(x), next);',
    'import { includes } from "other"; pipe(["a", "b"], includes(x));',
  ],
  invalid: [
    ...[
      "(x) => allowed.includes(x);",
      "const allowed = [1, 2]; (x) => allowed.includes(x);",
      "let allowed = [1, 2]; (x) => allowed.includes(x);",
      "(allowed) => (x) => allowed.includes(x);",
      "const f = (other) => (x) => allowed.includes(x);",
      "(allowed = []) => pipe(items, filterOut((x) => allowed.includes(x)));",
    ].map((code) => ({
      code,
      errors: [
        { message: "Use isIn(allowed) from riocuru instead of (x) => allowed.includes(x), or a named helper when allowed is a string." },
      ],
    })),
    ...[
      "({ list, item }) => list.includes(item);",
      '({ list, path }) => list.includes(path.join("."));',
      "({ list = [], item: { id } }) => list.includes(id);",
    ].map((code) => ({
      code,
      errors: [
        {
          message:
            "Pipe the item into isIn(list) from riocuru instead of calling list.includes(...), or pipe list into includes(...) when it is a string.",
        },
      ],
    })),
    {
      code: '(status) => ["valid", "ready"].includes(status);',
      errors: [
        {
          message:
            "Use isIn([...]) from riocuru instead of (status) => [...].includes(status).",
        },
      ],
    },
    {
      code: "(code) => [200, 201].includes(code);",
      errors: [
        {
          message:
            "Use isIn([...]) from riocuru instead of (code) => [...].includes(code).",
        },
      ],
    },
    {
      code: 'pipe(() => ["DONE", "ERROR"], includes(nextState));',
      errors: [
        {
          message:
            "Use isIn([...]) from riocuru instead of piping a literal array into includes(...).",
        },
      ],
    },
    {
      code: 'pipe(["DONE", "ERROR"], includes(nextState));',
      errors: [
        {
          message:
            "Use isIn([...]) from riocuru instead of piping a literal array into includes(...).",
        },
      ],
    },
    {
      code: 'pipe(() => ["ERROR"], includes(nextState));',
      errors: [
        {
          message:
            "Use eq(...) from riocuru instead of piping a single-element array into includes(...).",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-dynamic-bracket-lookup", plugin.rules["no-dynamic-bracket-lookup"], {
  valid: [
    "get([key]);",
    "(arr) => arr[0];",
    "(x) => obj.prop;",
    "(x) => other[y];",
    "(a, b) => a[b];",
    "({ k }) => obj[k];",
  ],
  invalid: [
    {
      code: "(env) => process.env[env];",
      errors: [
        {
          message: "Use get([key]) instead of dynamic bracket lookup (env) => ...[...].",
        },
      ],
    },
    {
      code: "(key) => labels[key];",
      errors: [
        {
          message: "Use get([key]) instead of dynamic bracket lookup (key) => ...[...].",
        },
      ],
    },
    {
      code: "(obj) => obj[key];",
      errors: [
        {
          message: "Use get([key]) instead of dynamic bracket lookup (obj) => ...[...].",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-template-prepend-append", plugin.rules["no-template-prepend-append"], {
  valid: [
    "x => x + 1",
    "x => 1 + x",
    "x => x + offset",
    "x => x + 1 + 'px'",
    "x => x + offset + 'px'",
    "x => 1n + x",
    "x => x - '1'",
    "x => x + ''",
    "x => '' + x",
    "x => 'a' + x + 'b'",
    "x => x + '/' + x",
    "x => 'name: ' + x.name",
    "x => getPrefix() + '/' + x",
    "x => x + '/' + suffix()",
    "x => x + '/' + i++",
    "x => x + ('/' + (value = y))",
    "x => tag`prefix` + x",
    "const n = 1; x => x + n",
    "let prefix = '/'; x => prefix + x",
    "(x, y) => x + '/' + y",
    "({ x }) => x + '.js'",
    "const prefix = '/'; (prefix) => prefix + count",

    'prepend("  ");',
    'append(".js");',
    "(x) => `a${x}b`;",
    "(x) => `${x}`;",
    "(x) => `prefix${y}`;",
    "(x) => `${x}${x}`;",
    "({ x }) => `prefix${x}`;",
    "(x) => `${x}/${x}`;",
    "(x) => `${y}/${x.id}`;",
    "(x) => `${f(x)}/${y}`;",
    "(x) => `${y}${x}/`;",
    "(x) => `/${x}${y}`;",
    // A part computed at each call: prepend would compute it once, when the stage is built
    "(id) => `arn:${config.accountId()}:${id}`;",
    "(id) => `${id}::${new Date().toISOString()}`;",
    "async (id) => `${await read()}/${id}`;",
    "(id) => `${tag`a`}/${id}`;",
  ],
  invalid: [
    {
      code: 'digest => "SHA256:" + digest',
      errors: [{ message: "Use prepend(...) from riocuru for the string prefix before digest." }],
    },
    {
      code: "dir => dir + '/agent'",
      errors: [{ message: "Use append(...) from riocuru for the string suffix after dir." }],
    },
    { code: "pipe(read, x => 'prefix:' + x)", errors: 1 },
    { code: "x => base + '/' + x", errors: 1 },
    { code: "x => x + '/' + suffix", errors: 1 },
    { code: "x => x + ('/' + suffix)", errors: 1 },
    { code: "x => ('base/' + dir) + x", errors: 1 },
    { code: "x => `${base}/` + x", errors: 1 },
    { code: "x => x + `/${suffix}`", errors: 1 },
    { code: "const prefix = '/'; x => prefix + x", errors: 1 },
    { code: "const ext = '.js'; x => x + ext", errors: 1 },

    {
      code: "(name) => `  ${name}`;",
      errors: [
        {
          message:
            "Use prepend(...) from riocuru instead of (name) => `...${name}`.",
        },
      ],
    },
    {
      code: "(name) => `${name}.js`;",
      errors: [
        {
          message:
            "Use append(...) from riocuru instead of (name) => `${name}...`.",
        },
      ],
    },
    {
      code: "(network) => `${network}/${prefix}`;",
      errors: [{ message: "Use append(...) from riocuru instead of (network) => `${network}...`." }],
    },
    {
      code: "(id) => `${base}/${id}`;",
      errors: [{ message: "Use prepend(...) from riocuru instead of (id) => `...${id}`." }],
    },
    { code: "(x) => `${x}${y}`;", errors: 1 },
    { code: "(x) => `${y}${x}`;", errors: 1 },
  ],
});

tester.run("riocuru/no-redundant-pipe-forward", plugin.rules["no-redundant-pipe-forward"], {
  valid: [
    "pipe([a, b]);",
    '(ctx) => pipe(ctx, [eq(get("a"), ctx.account.url)]);',
    "({ a, b }) => pipe({ a, b }, [(x) => use(x, a)]);",
    "({ a, b }) => pipe({ a, b, c: 1 }, [fn]);",
    "({ a, b }) => pipe({ a, c: b }, [fn]);",
    "({ a }) => pipe(a, [fn]);",
    "(x) => pipe(y, [fn]);",
    "(x) => notPipe(x, [fn]);",
    "const fn = (x) => pipe(x, [fn]);",
    "const fn = (k) => (x) => pipe(x, [fn(k)]);",
  ],
  invalid: [
    {
      code: "(x) => pipe(x, [a, b]);",
      errors: [
        {
          message:
            "Return pipe(...) directly instead of forwarding the whole input unchanged into pipe(...).",
        },
      ],
    },
    {
      code: "({ base, root }) => pipe({ base, root }, [assign({ since })]);",
      errors: [
        {
          message:
            "Return pipe(...) directly instead of forwarding the whole input unchanged into pipe(...).",
        },
      ],
    },
    {
      code: "const fn = (x) => pipe(x, [a, b]); fn(1);",
      errors: [
        {
          message:
            "Return pipe(...) directly instead of forwarding the whole input unchanged into pipe(...).",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-pipe-chain", plugin.rules["no-pipe-chain"], {
  valid: [
    "pipe(data, [tryCatch(run, onError)]);",
    "pipe(url, fetch, parse);",
    "pipe(data, run).finally(done);",
    "demo().finally(() => client.destroy());",
    "client.run()['finally'](clean);",
    "promise.then(parse);",
    "promise.catch(recover);",
    "run().then;",
    "run()[method](parse);",
    "run()[then](parse);",
    "run().thenLater(parse);",
    "run().response.catch(recover);",
  ],
  invalid: [
    { code: "pipe(data, [run]).then(next);", errors: [{ messageId: "then" }] },
    { code: "pipe(data, run).catch(onError);", errors: [{ messageId: "catch" }] },
    { code: "pipe([run])().catch(onError);", errors: [{ messageId: "catch" }] },
    { code: "fetch(url).then(parse);", errors: [{ messageId: "then" }] },
    { code: "other(x).catch(onError);", errors: [{ messageId: "catch" }] },
    { code: "client.describeVpcs(input).then(show).finally(clean);", errors: [{ messageId: "then" }] },
    { code: "load().then(ok).catch(fail).finally(done);", errors: [{ messageId: "then" }, { messageId: "catch" }] },
    { code: "run()?.then?.(next);", errors: [{ messageId: "then" }] },
    { code: "(client?.run()).catch(recover);", errors: [{ messageId: "catch" }] },
    { code: "run()['then'](next);", errors: [{ messageId: "then" }] },
    { code: "run()[`catch`](recover);", errors: [{ messageId: "catch" }] },
    { code: "import {pipe} from 'other'; pipe(x).then(h);", errors: [{ messageId: "then" }] },
  ],
});

tester.run("riocuru/no-callprop-collection", plugin.rules["no-callprop-collection"], {
  valid: [
    "map(fn);",
    'callProp("split", "\\n");',
    'callProp("join", ",");',
    "callProp(methodName, fn);",
    'obj.callProp("map", fn);',
  ],
  invalid: [
    {
      code: 'callProp("map", fn);',
      errors: [{ message: 'Use riocuru map(...) instead of callProp("map", ...).' }],
    },
    {
      code: 'callProp("filter", isReady);',
      errors: [{ message: 'Use riocuru filter(...) instead of callProp("filter", ...).' }],
    },
    {
      code: 'callProp("every", isValid);',
      errors: [{ message: 'Use riocuru every(...) instead of callProp("every", ...).' }],
    },
    {
      code: 'callProp("some", (user, index) => index > 1);',
      errors: [{ message: 'Use riocuru some(...) instead of callProp("some", ...).' }],
    },
    {
      code: 'callProp("every", (user, index, users) => users.length > index);',
      errors: [{ message: 'Use riocuru every(...) instead of callProp("every", ...).' }],
    },
    {
      code: 'callProp("some", (user) => user.admin);',
      errors: [{ message: 'Use riocuru some(...) instead of callProp("some", ...).' }],
    },
    {
      code: 'callProp("forEach", (line, index) => log(index, line));',
      errors: [{ message: 'Use riocuru forEach(...) instead of callProp("forEach", ...).' }],
    },
    {
      code: 'callProp("flatMap", (path) => [path, `${path}/callback`]);',
      errors: [{ message: 'Use riocuru flatMap(...) instead of callProp("flatMap", ...).' }],
    },
    {
      code: 'callProp("flatMap", toLines);',
      errors: [{ message: 'Use riocuru flatMap(...) instead of callProp("flatMap", ...).' }],
    },
    {
      code: 'callProp("flatMap", (line) => line.text);',
      errors: [{ message: 'Use riocuru flatMap(...) instead of callProp("flatMap", ...).' }],
    },
    {
      code: 'callProp("reduce", sum, 0);',
      errors: [{ message: 'Use riocuru reduce(...) instead of callProp("reduce", ...).' }],
    },
  ],
});

tester.run("riocuru/no-selector-param", plugin.rules["no-selector-param"], {
  valid: [
    'pipe([get("id"), run]);',
    "(num) => pipe([Buffer.concat, derTag(num)]);",
    "(fn) => pipe([fn]);",
    "(a, b) => pipe([a, b]);",
    "(fn) => pipe(fn, [run]);",
  ],
  invalid: [
    {
      code: '(idOf) => pipe([idOf, getRow, get("hostId")]);',
      errors: [
        {
          message:
            "Avoid taking selector parameter idOf as the first stage of pipe(...); take the value directly and let the caller compose pipe(get(...), fn).",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-nested-call-arrow", plugin.rules["no-nested-call-arrow"], {
  valid: [
    // The function has no value yet when the pipeline is built
    "const resolveSource = (context) => resolve(toSource(context)); const resolve = pipe(read, resolveSource);",
    "const start = (context) => ask(toSource(context)); const toSource = pipe(read);",
    "const walk = (node) => walk(next(node));",
    "pipe([inner, outer]);",
    "(x) => outer(x);",
    "(x) => outer(obj.inner(x));",
    "(x) => obj.outer(inner(x));",
    "(x) => outer(inner(y));",
    "(x) => outer(inner(x, 1));",
    "({ x }) => outer(inner(x));",
  ],
  invalid: [
    // Defined before
    {
      code: "const inner = pipe(a); const outer = pipe(b); const run = (x) => outer(inner(x));",
      errors: [{ message: "Use pipe(inner, outer) instead of (x) => outer(inner(x))." }],
    },
    // Read when create runs, after outer has its value
    {
      code: "const create = () => pipe(a, (x) => outer(inner(x))); const outer = pipe(b);",
      errors: [{ message: "Use pipe(inner, outer) instead of (x) => outer(inner(x))." }],
    },
    {
      code: "(x) => outer(inner(x));",
      errors: [{ message: "Use pipe(inner, outer) instead of (x) => outer(inner(x))." }],
    },
    {
      code: "(items) => encode(normalize(items));",
      errors: [
        {
          message: "Use pipe(normalize, encode) instead of (items) => encode(normalize(items)).",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-mutable-binding", plugin.rules["no-mutable-binding"], {
  valid: ["const x = 1;", "const { a } = obj;"],
  invalid: [
    {
      code: "let x = 1;",
      errors: [
        {
          message: "Avoid mutable let bindings; flow values through pipe, assign, or all instead.",
        },
      ],
    },
    {
      code: "var y = 2;",
      errors: [
        {
          message: "Avoid var declarations; use const and flow values through pipelines.",
        },
      ],
    },
  ],
});

tester.run("riocuru/no-bare-console-stage", plugin.rules["no-bare-console-stage"], {
  valid: [
    "pipe(data, [tap((v) => console.log(v)), next]);",
    "pipe([tap((err) => console.error(err.message))]);",
    "const onError = (err) => console.error(err.message);",
    "pipe(data, [, next]);",
    "other(data, [(v) => console.log(v)]);",
  ],
  invalid: [
    {
      code: "pipe(data, [(v) => console.log(v), next]);",
      errors: [
        {
          message:
            "Wrap console.log(...) in tap(...) so the pipeline value passes through and the side effect is explicit.",
        },
      ],
    },
    {
      code: 'pipe([() => console.error("boom")]);',
      errors: [
        {
          message:
            "Wrap console.error(...) in tap(...) so the pipeline value passes through and the side effect is explicit.",
        },
      ],
    },
  ],
});

tester.run(
  "riocuru/no-consecutive-collection-stages",
  plugin.rules["no-consecutive-collection-stages"],
  {
    valid: [
      "pipe(xs, [map(pipe([f, g]))]);",
      "pipe(xs, [map(f), filter(g)]);",
      "pipe(xs, [map(f), tap(log), map(g)]);",
      "pipe(xs, [filter(f), tap(log), filter(g)]);",
      "pipe(xs, [map(f), tap(log), some(g)]);",
      "pipe(xs, [map.series(f), map(g)]);",
      "pipe(filter(and(f, g)));",
      "pipe(xs, [map(f), , map(g)]);",
      "other(xs, [map(f), map(g)]);",
      // A method that writes, a global regex keeping its lastIndex, a method of an unknown object
      "pipe(keys, filter(callProp('push', 1)), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => /a/g.test(key)), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => pattern.test(key)), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => key.slice(next())), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => key[m]()), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => cache.add(key)), filter(callProp('endsWith', 'x')));",
      "pipe(keys, filter((key) => f(key).trim()), filter(callProp('endsWith', 'x')));",
      "pipe(xs, flatMap(f), map(g));",
      "pipe(xs, map(f), tap(log), flatMap(g));",
      "pipe(xs, map.series(f), flatMap(g));",
      // The callback of map has an effect, waits, or uses the index
      "pipe(xs, map((x) => save(x)), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => ({ id: save(x) })), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => ({ [save(x)]: x })), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => ({ ...x })), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => [save(x)]), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => [, x]), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => `${save(x)}`), flatMap((x) => read(x)));",
      "pipe(xs, map((x) => x[save(x)]), flatMap((x) => read(x)));",
      "pipe(xs, map(async (x) => ({ x })), flatMap((x) => read(x)));",
      "pipe(xs, map((x, i) => ({ x, i })), flatMap((x) => read(x)));",
      // The callback of flatMap gets the collection, or is unknown
      "pipe(xs, map((x) => ({ x })), flatMap((x, i, list) => list[i]));",
      "pipe(xs, map((x) => ({ x })), flatMap((...args) => args));",
      "pipe(xs, map((x) => ({ x })), flatMap((x, ...rest) => rest));",
      "pipe(xs, map((x) => ({ x })), flatMap(() => next()));",
      "pipe(xs, map((x) => ({ x })), flatMap(createReader(options)));",
      "import read from 'reader'; pipe(xs, map((x) => ({ x })), flatMap(read));",
    ],
    invalid: [
      {
        code: "pipe(xs, [map(f), map(g)]);",
        errors: [{ message: "Only for pure unary callbacks independent of traversal order, combine consecutive map(f), map(g) stages into map(pipe(f, g))." }],
      },
      {
        code: "pipe([filter(f), filter(g)]);",
        errors: [
          { message: "Only for pure unary callbacks independent of traversal order, combine consecutive filter(f), filter(g) stages into filter(and(f, g))." },
        ],
      },
      {
        code: "pipe(xs, [map(f), some(g)]);",
        errors: [{ message: "Only for pure unary callbacks independent of traversal order, combine consecutive map(f), some(g) stages into some(pipe(f, g))." }],
      },
      {
        code: "pipe(params, keys, filter(callProp('startsWith', prefix + '.')), filter(callProp('endsWith', suffix)), filter((key) => /^\\d+$/.test(key.slice(prefix.length + 1, key.length - suffix.length))));",
        errors: 2,
      },
      {
        code: "pipe(xs, map(f), flatMap(g));",
        errors: [{ message: "Combine consecutive map(f), flatMap(g) stages into flatMap(pipe(f, g)), or flatMap((x, i) => pipe(x, f, …)) when g uses the index." }],
      },
      {
        code: "pipe(input, map(([key, value]) => ({ [shape[0]]: key, [shape[1]]: value })), flatMap((entry, i) => pipe(entry, fields({ path: i }))));",
        errors: 1,
      },
      { code: "pipe(xs, map((x) => [x.id, `n-${x.name}`, 'a' + x.b]), flatMap((x) => read(x)));", errors: 1 },
      { code: "pipe(xs, map((x) => ({ x }).x.y), flatMap(async (x) => read(x)), map(get('id')), flatMap(get('list')));", errors: 1 },
      { code: "pipe(names, [filter((name) => name.trim().toLowerCase().includes(q)), filter(Boolean)]);", errors: 1 },
      {
        code: "pipe([map(f), every(g)]);",
        errors: [
          { message: "Only for pure unary callbacks independent of traversal order, combine consecutive map(f), every(g) stages into every(pipe(f, g))." },
        ],
      },
    ],
  },
);

tester.run("riocuru/no-filter-not", plugin.rules["no-filter-not"], {
  valid: [
    "filterOut(isEmpty);",
    "filter(isValid);",
    "filter(obj.not(isEmpty));",
    "filter(other(isEmpty));",
    "filter(not(a, b));",
    "filter(a, b);",
  ],
  invalid: [
    {
      code: "filter(not(isEmpty));",
      errors: [{ message: "Use filterOut(f) from riocuru instead of filter(not(f))." }],
    },
    {
      code: "filter(not(eq(get('status'), 'deleted')));",
      errors: [{ message: "Use filterOut(f) from riocuru instead of filter(not(f))." }],
    },
  ],
});

tester.run("riocuru/no-method-chain", plugin.rules["no-method-chain"], {
  valid: [
    'pipe([callProp("split", "/"), callProp("join", "-")]);',
    'items.join(", ");',
    "Buffer.concat([a, b]);",
    "res.writeHead(200, headers).end(body);",
    'a["join"](",");',
    // A variable or a field is not a chain
    "items.map(f);",
    "context.items.filter(f);",
    // Not a method of an array
    'collection("users").find({ name });',
    'open(db).find("name");',
    "query(a).find();",
    "query(a).find(...tests);",
    // riocuru has no thisArg
    "f(a).map(g, self);",
    "pipe(a, f, map(g), find(h));",
  ],
  invalid: [
    {
      code: "Object.entries(data).find(hasValue);",
      errors: [
        { message: "Use pipe(..., find(...)) with riocuru find instead of chaining .find(...)." },
      ],
    },
    {
      code: "items.filter(f).map((x) => x.id);",
      errors: [
        { message: "Use pipe(..., map(...)) with riocuru map instead of chaining .map(...)." },
      ],
    },
    {
      code: "f(a)?.some(g);",
      errors: [
        { message: "Use pipe(..., some(...)) with riocuru some instead of chaining .some(...)." },
      ],
    },
    {
      code: "f(a).reduce(add, 0);",
      errors: [
        { message: "Use pipe(..., reduce(...)) with riocuru reduce instead of chaining .reduce(...)." },
      ],
    },
    {
      code: "f(a).reduceRight(add);",
      errors: [
        { message: "Use pipe(..., reduceRight(...)) with riocuru reduceRight instead of chaining .reduceRight(...)." },
      ],
    },
    {
      code: 'f(a).split("/").join("-");',
      errors: [
        { message: 'Use pipe(..., callProp("join", ...)) instead of chaining .join(...).' },
        { message: 'Use pipe(..., callProp("split", ...)) instead of chaining .split(...).' },
      ],
    },
    {
      code: 'a.split("/").at(-2);',
      errors: [{ message: 'Use pipe(..., callProp("at", ...)) instead of chaining .at(...).' }],
    },
    {
      code: '[a, b].join(".");',
      errors: [{ message: 'Use pipe(..., callProp("join", ...)) instead of chaining .join(...).' }],
    },
    {
      code: "[...a].sort(f);",
      errors: [{ message: 'Use pipe(..., callProp("sort", ...)) instead of chaining .sort(...).' }],
    },
  ],
});

test("recommended flat config lints via ESLint Linter", () =>
  pipe(
    () => new Linter({ configType: "flat" }),
    callProp("verify", "if (x) Object.assign(a, b);", [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    tap((messages) => assert.equal(messages.length, 2)),
    tap((messages) => assert.equal(messages[0].ruleId, "riocuru/no-imperative-control-flow")),
    tap((messages) => assert.equal(messages[1].ruleId, "riocuru/no-object-assign-mutation")),
  ));

test("recommended flat config enables no-undef with runtime globals", pipe(
    () => new Linter({ configType: "flat" }),
    (linter) => ({
      missing: linter.verify(
        'import { get, identity } from "riocuru"; export const f = all({ a: get("a"), b: identity });',
        plugin.configs.recommended,
      ),
      globals: linter.verify(
        'import { pipe, tap } from "riocuru"; pipe("hi", Buffer.from, tap(console.log));',
        plugin.configs.recommended,
      ),
    }),
    tap(({ missing }) => assert.deepEqual(pipe(missing, pluck("ruleId")), ["no-undef"])),
    tap(({ missing }) => assert.equal(missing[0].message, "'all' is not defined.")),
    tap(({ globals }) => assert.deepEqual(pipe(globals, pluck("ruleId")), [])),
  ));

test("recommended flat config enables built-in bug rules", pipe(
    () => new Linter({ configType: "flat" }),
    (linter) => ({
      dupe: linter.verify("export const o = { a: 1, a: 2 };", plugin.configs.recommended),
      constAssign: linter.verify("const x = 1; x = 2;", plugin.configs.recommended),
    }),
    tap(({ dupe }) => assert.deepEqual(pipe(dupe, pluck("ruleId")), ["no-dupe-keys"])),
    tap(({ constAssign }) => assert.deepEqual(pipe(constAssign, pluck("ruleId")), ["no-const-assign"])),
  ));
