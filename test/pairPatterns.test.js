import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { pipe, tap } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;

const example = (code) => ({ code, output: null, errors: [{ messageId: "prefer" }] });

new RuleTester().run("prefer-pairwise", plugin.rules["prefer-pairwise"], {
  valid: [
    "pipe(items, pairwise)",
    "items.slice(2).map((item, i) => [items[i], item])",
    "items.slice(1, end).map((item, i) => [items[i], item])",
    "items.slice(1).map((item, i) => [other[i], item])",
    "items.slice(1).map((item, i) => [items[i], other])",
    "items.slice(1).map((items, i) => [items[i], items])",
    "items.slice(1).map((item, items) => [items[items], item])",
    "items.slice(1).map((item, i) => [item, items[i]])",
    "items.slice(1).map((item, i) => [items[i + 1], item])",
    "items.slice(1).map((item, i) => [items.i, item])",
    "items.slice(1).map(async (item, i) => [items[i], item])",
    "items?.slice(1).map((item, i) => [items[i], item])",
    "pipe(items, filter(ok), slice(1), map((item, i) => [items[i], item]))",
    "pipe(items, slice(1), trim, map((item, i) => [items[i], item]))",
    "import { slice } from 'other'; pipe(items, slice(1), map((item, i) => [items[i], item]))",
    "pipe(slice(1), map((item, i) => [items[i], item]))",
  ],
  invalid: [
    example("items.slice(1).map((item, i) => [items[i], item])"),
    example("const pairs = items => pipe(items, slice(1), map((item, index) => [items[index], item]))"),
    example("pipe(items, [slice(1), map((item, i) => [items[i], item]), use])"),
    example("import {pipe as run, slice as cut, map as each} from 'riocuru'; run(xs, cut(1), each((x, i) => [xs[i], x]))"),
  ],
});

new RuleTester().run("prefer-zip", plugin.rules["prefer-zip"], {
  valid: [
    "pipe(right, zip(left))",
    "left.map((x, i) => [x, left[i]])",
    "left.map((x, i) => [x, x[i]])",
    "left.map((x, i) => [x, i[i]])",
    "left.map((x, i) => [x, right[j]])",
    "left.map((x, i) => [x, right?.[i]])",
    "left.map((x, i) => [x, right[i], i])",
    "left.map((x, i) => [x, right[i]], context)",
    "left.map(({x}, i) => [x, right[i]])",
    "left.map((x, i) => [x, getRight()[i]])",
    "left.map((x, i) => [right[i], x])",
    "left.map((x, i) => [x, right[i] ?? null])",
    "map((x, i) => [x, right[i]])",
    "import * as r from 'riocuru'; r.map((x, i) => [x, right[i]])",
    "pipe(left, filter(ok), map((x, i) => [x, right[i]]))",
    "const f = map => pipe(left, map((x, i) => [x, right[i]]))",
    "import {pipe} from 'other'; pipe(left, map((x, i) => [x, right[i]]))",
    "other((x, i) => [x, right[i]])",
  ],
  invalid: [
    example("left.map((x, i) => [x, right[i]])"),
    example("pipe(left, map((x, i) => [x, right[i]]), consume)"),
    example("pipe(left, [map((x, i) => [x, right[i]])])"),
    {
      code: "import * as r from 'riocuru'; r.pipe(left, r.map((x, i) => [x, right[i]]))",
      output: null,
      errors: [{ messageId: "prefer", data: { source: "left", other: "right" } }],
    },
  ],
});

test("the recommended rules report once, preserve pair order and offer no edits", () =>
  pipe(
    "const xs = [1, 2], ys = [3]; xs.slice(1).map((x, i) => [xs[i], x]); xs.map((x, i) => [x, ys[i]]);",
    (code) => new Linter().verify(code, plugin.configs.recommended),
    tap((messages) => assert.equal(messages.length, 2)),
    tap(([pairs]) => assert.equal(pairs.ruleId, "riocuru/prefer-pairwise")),
    tap(([pairs]) => assert.equal(pairs.severity, 2)),
    tap(([pairs]) => assert.match(pairs.message, /pipe\(xs, pairwise\)/)),
    tap(([, zipped]) => assert.equal(zipped.ruleId, "riocuru/prefer-zip")),
    tap(([, zipped]) => assert.equal(zipped.severity, 1)),
    tap(([, zipped]) => assert.match(zipped.message, /pipe\(ys, zip\(xs\)\).*shorter/)),
    tap(([pairs]) => assert.equal(pairs.fix, undefined)),
    tap(([, zipped]) => assert.equal(zipped.fix, undefined)),
  ));
