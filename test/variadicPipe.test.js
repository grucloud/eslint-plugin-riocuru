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
const errors = [{ messageId: "variadic" }];

tester.run("prefer-variadic-pipe", plugin.rules["prefer-variadic-pipe"], {
  valid: [
    "pipe(f, g)",
    "pipe(data, f, g)",
    "pipe(data, ...stages)",
    "pipe([1, 2], map(f))",
    "pipe(stages)",
    "pipe(data, stages)",
    "pipe(a, b, [sum, square])",
    "pipe([])",
    "pipe([f,,g])",
    "pipe([f, ...rest])",
    "pipe(...args, [f])",
    "pipe(() => 1, [f])",
    "pipe(map(f), [g])",
    "pipe()",
    "import { pipe } from 'other'; pipe([f, g])",
    "function f(pipe) { return pipe(data, [g]) }",
    "and(f, g)",
    "or(f, g)",
    "and(...tests)",
    "and(tests)",
    "and([f, g], h)",
    "import { and } from 'other'; and([f, g])",
  ],
  invalid: [
    { code: "pipe([f, g])", errors },
    { code: "pipe(data, [f, g])", errors },
    { code: "pipe([f])", errors },
    { code: "pipe([1, 2], [map(f)])", errors },
    { code: "pipe([all([f, g]), join])", errors },
    { code: "import { pipe as flow } from 'riocuru'; flow(data, [f])", errors },
    { code: "riocuru.pipe([f, g])", errors },
    { code: "const {pipe: flow} = require('riocuru'); flow([f, g])", errors },
    { code: "and([f, g])", errors: [{ messageId: "tests", data: { name: "and" } }] },
    { code: "or([f, g])", errors: [{ messageId: "tests", data: { name: "or" } }] },
    { code: "and([])", errors: [{ messageId: "tests", data: { name: "and" } }] },
    { code: "riocuru.or([f])", errors: [{ messageId: "tests", data: { name: "or" } }] },
    { code: "import { and as both } from 'riocuru'; both([f, g])", errors: [{ messageId: "tests", data: { name: "both" } }] },
  ],
});

const check = (code, expected) => test(code, () =>
  pipe(
    () => new Linter(),
    callProp("verify", code, plugin.configs.recommended),
    pluck("ruleId"),
    tap((ids) => assert.deepEqual(ids, expected)),
  )());

check("pipe(rows, map(f), map(g))", ["riocuru/no-consecutive-collection-stages"]);
check("pipe(map(f), map(g))", ["riocuru/no-consecutive-collection-stages"]);
check("pipe(rows, console.log, f)", ["riocuru/no-bare-console-stage"]);
check("pipe(console.log, f)", ["riocuru/no-bare-console-stage"]);
check("pipe(user.name, normalize)", ["riocuru/no-eager-computed-pipe"]);
check("pipe(f(x), normalize)", ["riocuru/no-eager-computed-pipe"]);
check("x => pipe(x, f, g)", ["riocuru/no-redundant-pipe-forward"]);
check("({x}) => pipe(x, f, g)", ["riocuru/no-destructure-pipe-wrapper"]);
check("x => pipe(x, f, y => use(x, y))", []);
check("({x}) => pipe(x, f, y => use(x, y))", []);
check("const recur = x => pipe(x, f, recur)", []);
check("pipe(get('items'), map(f))", []);
check("pipe(JSON.stringify, send)", []);
check("const end = res => body => res.end(body); pipe(end(res), done)", []);
check("import { build } from './helpers.js'; pipe(build(cfg), done)", []);
check("const make = cfg => pipe(get(cfg), String); pipe(make(key), done)", []);
check("const make = cfg => pipe(make(cfg), done)", ["riocuru/no-eager-computed-pipe"]);
check("const transform = pipe(map(f), g); pipe(transform, [h])", ["riocuru/no-eager-function-pipe"]);
check("pipe(x, [console.log, f])", ["riocuru/prefer-variadic-pipe", "riocuru/no-bare-console-stage"]);
check("pipe([1, 2], map(f))", []);
check("pipe(f, tap(log), g)", []);
check("pipe([f, g])", ["riocuru/prefer-variadic-pipe"]);
check("pipe(xs, filter(and(f, g)))", []);
check("pipe(xs, filter(and([f, g])))", ["riocuru/prefer-variadic-pipe"]);
check("pipe(Math.PI, round)", ["riocuru/no-eager-computed-pipe"]);
check("pipe(JSON.stringify, [send])", ["riocuru/no-eager-function-pipe"]);
check("pipe(Math.round, String)", []);
check("const Math = obj; pipe(Math.round, String)", ["riocuru/no-eager-computed-pipe"]);
check("pipe(a, b, [add, console.log])", ["riocuru/no-bare-console-stage"]);
check("import {pipe as flow} from 'riocuru'; flow(data, f, console.log)", ["riocuru/no-bare-console-stage"]);
check("import {pipe} from 'other'; pipe(data, f, console.log)", []);
