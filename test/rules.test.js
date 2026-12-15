import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import rubico from "rubico";
import plugin from "../index.js";

const { pipe, tap } = rubico;

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

tester.run("rubico/no-eager-computed-pipe", plugin.rules["no-eager-computed-pipe"], {
  valid: [
    "pipe([createServer, get('port')])();",
    "pipe(rawEnv, [all({ port: pipe([get('PORT', 80), Number]) })]);",
    "pipe(Promise.resolve(domains), [map(normalize)]);",
    "pipe(a.b, [identity]);",
    "pipe(`plain`, [identity]);",
    "pipe({ a, ...rest }, [assign({ c: () => 1 })]);",
    "pipe({ items: [1, , 2] }, [identity]);",
    "pipe(fn, compose);",
    "notPipe(fetch(url), [identity]);",
  ],
  invalid: [
    {
      code: "pipe(undefined, [createServer]);",
      errors: [{ message: "Use pipe([...])() instead of pipe(undefined, [...])." }],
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

tester.run("rubico/no-data-last-combinator", plugin.rules["no-data-last-combinator"], {
  valid: [
    "pipe([createServer])();",
    "pipe(items, [filter(isReady)]);",
    "buildClient({ timeoutMs })(directory);",
    "obj.filter(p)(items);",
  ],
  invalid: [
    {
      code: "filter(isReady)(items);",
      errors: [{ message: "Avoid data-last call filter(...)(data); feed data into pipe(data, [filter(...)]) first." }],
    },
    {
      code: "switchCase([ok, yes, no])(value);",
      errors: [{ message: "Avoid data-last call switchCase(...)(data); feed data into pipe(data, [switchCase(...)]) first." }],
    },
  ],
});

tester.run("rubico/no-object-assign-mutation", plugin.rules["no-object-assign-mutation"], {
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
        { message: "Avoid in-place Object.assign mutation; use Rubico assign({ ... }) (keep Object.assign only for Error metadata)." },
      ],
    },
    {
      code: "Object.assign(new Set(), source);",
      errors: [
        { message: "Avoid in-place Object.assign mutation; use Rubico assign({ ... }) (keep Object.assign only for Error metadata)." },
      ],
    },
  ],
});

tester.run("rubico/no-imperative-control-flow", plugin.rules["no-imperative-control-flow"], {
  valid: [
    "const ok = pipe([switchCase([Boolean, identity, rejectBad])]);",
  ],
  invalid: [
    { code: "if (ok) doIt();", errors: [{ message: "Avoid if statements; use switchCase or tap.if instead." }] },
    { code: "for (let i = 0; i < 1; i++) {}", errors: [{ message: "Avoid for loops; use map, filter, or reduce instead." }] },
    { code: "for (const k in obj) {}", errors: [{ message: "Avoid for..in loops; use Object.entries with map or filter instead." }] },
    { code: "for (const x of xs) {}", errors: [{ message: "Avoid for..of loops; use map or map.series instead." }] },
    { code: "while (ok) {}", errors: [{ message: "Avoid while loops; model iteration as a pipeline." }] },
    { code: "do {} while (ok);", errors: [{ message: "Avoid do..while loops; model iteration as a pipeline." }] },
    { code: "throw new Error('x');", errors: [{ message: "Avoid throw statements; reject promises or use tryCatch." }] },
    { code: "const f = async () => await go();", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }, { message: "Avoid await; return promises directly from pipeline stages." }] },
    { code: "const f = async function() { return 1; };", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }] },
    { code: "async function f() { return 1; }", errors: [{ message: "Avoid async functions; let pipe sequence returned promises." }] },
  ],
});

tester.run("rubico/no-block-arrow", plugin.rules["no-block-arrow"], {
  valid: ["const f = pipe([a, b]);", "const obj = () => ({ ok: true });"],
  invalid: [
    {
      code: "const f = (x) => { return x; };",
      errors: [{ message: "Use an expression body or extract stages instead of a block arrow function." }],
    },
  ],
});

tester.run("rubico/no-passthrough-wrapper", plugin.rules["no-passthrough-wrapper"], {
  valid: [
    "(name) => list.has(name);",
    "(text) => JSON.parse(text);",
    "(x) => fn(y);",
    "(x) => y;",
    "(a, b) => fn(a, b);",
    "({ x }) => x;",
    "() => fn(1);",
    "() => obj.fn();",
  ],
  invalid: [
    {
      code: "() => createAcmeServer();",
      errors: [{ message: "Pass createAcmeServer directly instead of () => createAcmeServer()." }],
    },
    {
      code: "(value) => value;",
      errors: [{ message: "Use identity from rubico/x instead of (x) => x." }],
    },
    {
      code: "(text) => parseJson(text);",
      errors: [{ message: "Pass parseJson directly instead of (text) => parseJson(text)." }],
    },
  ],
});

tester.run("rubico/no-destructure-pipe-wrapper", plugin.rules["no-destructure-pipe-wrapper"], {
  valid: [
    "pipe([get('res'), send]);",
    "({ a, b }) => pipe(a, [send]);",
    "({ x }) => pipe(y, [send]);",
    "({ x }) => notPipe(x, [send]);",
  ],
  invalid: [
    {
      code: "({ res: response }) => pipe(response, [send]);",
      errors: [{ message: "Replace ({ res }) => pipe(...) with pipe([get('res'), ...])." }],
    },
  ],
});

test("recommended flat config lints via ESLint Linter", () =>
  pipe(new Linter({ configType: "flat" }), [
    (linter) => linter.verify("if (x) Object.assign(a, b);", plugin.configs.recommended),
    tap((messages) => assert.equal(messages.length, 2)),
    tap((messages) => assert.equal(messages[0].ruleId, "rubico/no-imperative-control-flow")),
    tap((messages) => assert.equal(messages[1].ruleId, "rubico/no-object-assign-mutation")),
  ]));
