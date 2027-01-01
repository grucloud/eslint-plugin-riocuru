import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { eq, filterOut, get, map, pipe, forEach } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester();
const example = (data) => (code) => ({ code, output: null, errors: [{ messageId: "prefer", data }] });

tester.run("prefer-sum", plugin.rules["prefer-sum"], {
  valid: [
    "sum(values)",
    "reduce((total, n) => total + n)",
    "reduce((total, n) => total + n, 1)",
    "reduce((total, n) => total + n, '0')",
    "reduce((total, n) => n + total, 0)",
    "reduce((total, n) => total - n, 0)",
    "reduce((total, n) => total + n.price, 0)",
    "reduce((total, n) => total + other, 0)",
    "reduce((total, n, i) => total + n, 0)",
    "reduce(async (total, n) => total + n, 0)",
    "reduce((total, {n}) => total + n, 0)",
    "xs?.reduce((total, n) => total + n, 0)",
    "import {reduce} from 'other'; reduce((total, n) => total + n, 0)",
    "const f = reduce => reduce((total, n) => total + n, 0)",
  ],
  invalid: [
    example({})("reduce((total, n) => total + n, 0)"),
    example({})("values.reduce((total, n) => total + n, 0)"),
    example({})("import { reduce as fold } from 'riocuru'; pipe(xs, fold((a, b) => a + b, 0))"),
  ],
});

const mapped = (code) => example({ mapper: "trim" })(code);
tester.run("prefer-filter-map", plugin.rules["prefer-filter-map"], {
  valid: [
    "pipe(xs, filterMap(trim))",
    "pipe(xs, map(trim), filter(isValid))",
    "pipe(xs, filter(Boolean), map(trim))",
    "pipe(xs, map(trim), sort(), filter(Boolean))",
    "pipe(xs, map(...args), filter(Boolean))",
    "pipe(xs, map(trim), filter(Boolean, extra))",
    "pipe(xs, map.series(trim), filter(Boolean))",
    "function parse(Boolean) { return pipe(xs, map(trim), filter(Boolean)); }",
    "const f = Boolean => xs.map(trim).filter(Boolean)",
    "import { map } from 'other'; pipe(xs, map(trim), filter(Boolean))",
    "import { filter } from 'other'; pipe(xs, map(trim), filter(Boolean))",
    "xs.map(trim, ctx).filter(Boolean)",
    "xs?.map(trim).filter(Boolean)",
    "xs.map(trim).filter(Boolean, ctx)",
    "xs.map(trim).filter(...tests)",
    // An empty array or object is truthy, and 0 is not empty
    "pipe(xs, map(getTags), filterOut(isEmpty))",
    "pipe(xs, map(split(',')), filterOut(isEmpty))",
    "pipe(xs, map(prepend([0])), filterOut(isEmpty))",
    "pipe(xs, map(pipe(trim, split(','))), filterOut(isEmpty))",
    "pipe(xs, map(trim), filterOut(isBlank))",
    "pipe(xs, map(trim), sort(), filterOut(isEmpty))",
    "const String = custom; pipe(xs, map(String), filterOut(isEmpty))",
    "import { trim } from 'other'; pipe(xs, map(trim), filterOut(isEmpty))",
    "import { isEmpty } from 'other'; pipe(xs, map(trim), filterOut(isEmpty))",
  ],
  invalid: [
    mapped("pipe(xs, map(trim), filter(Boolean))"),
    mapped("pipe([map(trim), filter(Boolean)])"),
    mapped("xs.map(trim).filter(Boolean)"),
    mapped("pipe(xs, lines, map(trim), filterOut(isEmpty))"),
    mapped("pipe([map(trim), filterOut(isEmpty)])"),
    example({ mapper: "String" })("pipe(map(String), filterOut(isEmpty))"),
    example({ mapper: 'replace(/#.*/, "")' })('pipe(map(replace(/#.*/, "")), filterOut(isEmpty))'),
    example({ mapper: 'prepend("")' })('pipe(map(prepend("")), filterOut(isEmpty))'),
    example({ mapper: "append(`${end}`)" })("pipe(map(append(`${end}`)), filterOut(isEmpty))"),
    example({ mapper: 'pipe(get("name"), trim)' })('pipe(map(pipe(get("name"), trim)), filterOut(isEmpty))'),
    mapped("import {map as project, filter as keep} from 'riocuru'; pipe(project(trim), keep(Boolean), join(','))"),
    example({ mapper: "x => x.id" })("pipe(map(x => x.id), filter(Boolean))"),
  ],
});

tester.run("prefer-map-keys", plugin.rules["prefer-map-keys"], {
  valid: [
    "mapKeys(lower)",
    "map(([key, value]) => [lower(key), value])",
    "map.entries(([key, value]) => [lower(key), trim(value)])",
    "map.entries(([key, value]) => [lower(key), another])",
    "map.entries(([key, value]) => [lower(value), value])",
    "map.entries(([key, value]) => [key(value), value])",
    "map.entries(([key, value]) => [key(key), value])",
    "map.entries(([key, value]) => [value(key), value])",
    "map.entries(([key, value]) => [lower(key, value), value])",
    "map.entries(([key, value]) => [lower(key), value, extra])",
    "map.entries(([key, value = 0]) => [lower(key), value])",
    "map.entries(([key, value]) => [lower(...key), value])",
    "map.entries(async ([key, value]) => [lower(key), value])",
    "map.entries(([key, value]) => [format.lower(key), value])",
    "import {map} from 'other'; map.entries(([key, value]) => [lower(key), value])",
  ],
  invalid: [
    example({ transform: "lower" })("map.entries(([key, value]) => [lower(key), value])"),
    example({ transform: "toUrl" })("import {map as project} from 'riocuru'; project.entries(([name, hash]) => [toUrl(name), hash])"),
  ],
});

const tail = (helper) => (count) => example({ helper, count });
tester.run("prefer-last-slice", plugin.rules["prefer-last-slice"], {
  valid: [
    "slice(0)", "slice(1)", "slice(0, 2)", "slice(-0)", "slice(0, -0)",
    "slice(-2.5)", "slice(-9007199254740992)", "slice(-1n)", "slice(-count)",
    "slice(0, -count)", "slice(-1, 2)", "slice(1, -2)", "slice(0, -2, extra)",
    "array?.slice(-1)", "array['slice'](-1)", "const f = slice => slice(-1)",
    "import {slice} from 'other'; slice(-2)",
  ],
  invalid: [
    tail("takeLast")(3)("slice(-3)"),
    tail("dropLast")(2)("slice(0, -2)"),
    tail("takeLast")(1)("items.slice(-1)"),
    tail("dropLast")(1)("items.slice(0, -1)"),
    tail("takeLast")(4)("import { slice as part } from 'riocuru'; part(-4)"),
  ],
});

const recommended = pipe(
  (source) => new Linter().verify(source, plugin.configs.recommended),
  filterOut(eq(get("ruleId"), "no-undef")),
  map(({ruleId, severity, fix}) => [ruleId, severity, fix]),
);

test("the recommended rules give one diagnostic and no fix", () => pipe(
  [
    ["prefer-count", "pipe(items, filter(Boolean), size)"],
    ["prefer-count", "pipe(items, filter(isIn(xs)), size)"],
    ["prefer-is-empty", "pipe(items, filter(Boolean), eq(size, 0))"],
    ["no-filter-not", "filter(not(isEmpty))"],
    ["no-incompatible-lazy", "pipe(items, lazy, compact, isNotEmpty)"],
    ["no-incompatible-lazy", "pipe(items, lazy, chunk(3))"],
    ["no-incompatible-lazy", "pipe(items, lazy, excludes(3))"],
    ["prefer-count", "getItems().filter(ok).length"],
    ["prefer-count", "pipe(filter(ok), eq(size, 1))"],
    ["prefer-is-empty", "items.filter(ok).length > 0"],
    ["prefer-is-empty", "pipe(filter(ok), size, eq(0))"],
    ["prefer-lines", "text => text.split(/\\r?\\n/)"],
    ["prefer-lines", "getText().split(/\\r?\\n/)"],
    ["prefer-range", "Array.from({ length }, (_, index) => index)"],
    ["prefer-min-max", "values => Math.max(...values)"],
    ["prefer-sum", "getItems().reduce((a, b) => a + b, 0)"],
    ["prefer-filter-map", "getItems().map(trim).filter(Boolean)"],
    ["prefer-compact", "getItems().filter(Boolean)"],
    ["prefer-compact", "items => items.filter(Boolean)"],
    ["prefer-compact", "pipe(rows, filter(Boolean))"],
    ["prefer-filter-map", "pipe(rows, map(fn), filter(Boolean))"],
    ["prefer-none", "not(some(failed))", 1],
    ["prefer-sum-by", "pipe(map(fn), sum)", 1],
    ["prefer-map-keys", "map.entries(([k, v]) => [lower(k), v])", 1],
    ["prefer-last-slice", "items => items.slice(0, -2)"],
    ["prefer-last-slice", "getItems().slice(-2)"],
    ["prefer-find", "items.filter(ok).at(-1)"],
    ["prefer-find-index", 'callProp("findLastIndex", ok)'],
    ["prefer-find", 'callProp("findLast", ok)'],
  ],
  forEach(([name, code, severity = 2]) =>
    assert.deepEqual(recommended(code), [[`riocuru/${name}`, severity, undefined]])
  ),
));
