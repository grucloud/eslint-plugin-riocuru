import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck, tap } from "riocuru";
import plugin from "../index.js";

const expectEqual = (expected) => (actual) => assert.deepEqual(actual, expected);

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

const check = ({ code, expected }) => test(code, () =>
  pipe(
    () => new Linter(),
    callProp("verify", code, [...plugin.configs.recommended, { rules: { "no-undef": "off" } }]),
    pluck("ruleId"),
    tap(expectEqual(expected)),
  )());

check({ code: "pipe(rows, map(f), map(g))", expected: ["riocuru/no-consecutive-collection-stages"] });
check({ code: "pipe(map(f), map(g))", expected: ["riocuru/no-consecutive-collection-stages"] });
check({ code: "pipe(rows, console.log, f)", expected: ["riocuru/no-bare-console-stage"] });
check({ code: "pipe(console.log, f)", expected: ["riocuru/no-bare-console-stage"] });
check({ code: "pipe(user.name, normalize)", expected: ["riocuru/no-eager-computed-pipe"] });
check({ code: "pipe(f(x), normalize)", expected: ["riocuru/no-eager-computed-pipe"] });
check({ code: "x => pipe(x, f, g)", expected: ["riocuru/no-redundant-pipe-forward"] });
check({ code: "({x}) => pipe(x, f, g)", expected: ["riocuru/no-destructure-pipe-wrapper"] });
check({ code: "x => pipe(x, f, y => use(x, y))", expected: ["riocuru/prefer-curried-function"] });
check({ code: "({x}) => pipe(x, f, y => use(x, y))", expected: ["riocuru/prefer-curried-function"] });
check({ code: "x => pipe(x, f, use(x))", expected: [] });
check({ code: "({x}) => pipe(x, f, use(x))", expected: [] });
check({ code: "const recur = x => pipe(x, f, recur)", expected: [] });
check({ code: "pipe(get('items'), map(f))", expected: [] });
check({ code: "pipe(JSON.stringify, send)", expected: [] });
check({ code: "const end = res => body => res.end(body); pipe(end(res), done)", expected: [] });
check({ code: "import { build } from './helpers.js'; pipe(build(cfg), done)", expected: [] });
check({ code: "const make = cfg => pipe(get(cfg), String); pipe(make(key), done)", expected: [] });
check({ code: "const make = cfg => pipe(make(cfg), done)", expected: ["riocuru/no-eager-computed-pipe"] });
check({ code: "const transform = pipe(map(f), g); pipe(transform, [h])", expected: ["riocuru/no-eager-function-pipe"] });
check({ code: "pipe(x, [console.log, f])", expected: ["riocuru/prefer-variadic-pipe", "riocuru/no-bare-console-stage"] });
check({ code: "pipe([1, 2], map(f))", expected: [] });
check({ code: "pipe(f, tap(log), g)", expected: [] });
check({ code: "pipe([f, g])", expected: ["riocuru/prefer-variadic-pipe"] });
check({ code: "pipe(xs, filter(and(f, g)))", expected: [] });
check({ code: "pipe(xs, filter(and([f, g])))", expected: ["riocuru/prefer-variadic-pipe"] });
check({ code: "pipe(Math.PI, round)", expected: ["riocuru/no-eager-computed-pipe"] });
check({ code: "pipe(JSON.stringify, [send])", expected: ["riocuru/no-eager-function-pipe"] });
check({ code: "pipe(Math.round, String)", expected: [] });
check({ code: "const Math = obj; pipe(Math.round, String)", expected: ["riocuru/no-eager-computed-pipe"] });
check({ code: "pipe(a, b, [add, console.log])", expected: ["riocuru/no-bare-console-stage"] });
check({ code: "import {pipe as flow} from 'riocuru'; flow(data, f, console.log)", expected: ["riocuru/no-bare-console-stage"] });
check({ code: "import {pipe} from 'other'; pipe(data, f, console.log)", expected: [] });
