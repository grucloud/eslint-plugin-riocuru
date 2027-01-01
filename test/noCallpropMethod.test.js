import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, map, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

tester.run("no-callprop-method", plugin.rules["no-callprop-method"], {
  valid: [
    'callProp("toSorted", ...args)',
    'callProp("toSorted", compare, extra)',
    'callProp("toReversed", extra)',
    'callProp("flat", 2)',
    'import { callProp } from "other"; callProp("flat")',
    'import { callProp } from "other"; callProp("toSorted")',
    // One match at a time
    'callProp("matchAll", TOKEN)',
    'pipe(text, callProp("matchAll", TOKEN), reduce(advance, []))',
    'pipe(text, callProp("matchAll"), Array.from)',
    'pipe(text, callProp("matchAll", ...args), Array.from)',
    'pipe(text, callProp("match", ...args), Array.from)',
    'pipe(text, callProp("matchAll", TOKEN), (matches) => [...matches, last])',
    'pipe(text, callProp("matchAll", TOKEN), (matches) => [...others])',
    'pipe(text, callProp("matchAll", TOKEN), (matches) => [matches])',
    'pipe(text, callProp("matchAll", TOKEN), (matches) => size(matches))',
    'import { callProp } from "other"; pipe(text, callProp("matchAll", TOKEN), Array.from)',
    'callProp("includes")',
    'callProp("includes", ...args)',
    'callProp("includes", item, 2)',
    'import { callProp } from "other"; callProp("includes", item)',
    'callProp("indexOf")',
    'callProp("lastIndexOf")',
    'callProp("indexOf", ...args)',
    'callProp("lastIndexOf", ...args)',
    'callProp("indexOf", item, start, extra)',
    'callProp("lastIndexOf", item, start, extra)',
    'import { callProp } from "other"; callProp("indexOf", item)',
    'import { callProp } from "other"; callProp("lastIndexOf", item)',
    'callProp("close")',
    'callProp("sort", ...args)',
    'callProp("sort", compare, extra)',
    'import {callProp} from "other"; callProp("sort")',
    'callProp("split", ...args)',
    'callProp("split", ",", 2, extra)',
    'callProp("trim", extra)',
    'callProp("at", 0)',
    'callProp("at", -1)',
    "callProp(method)",
    "callProp()",
    'import { callProp } from "other"; callProp("split", ",")',
  ],
  invalid: [
    ...pipe(
      [
        'pipe(text, callProp("matchAll", TOKEN), Array.from, map(get(1)))',
        'pipe(callProp("matchAll", /a/g), Array.from)',
        'pipe(text, callProp("matchAll", TOKEN), (matches) => [...matches])',
        'pipe([callProp("matchAll", TOKEN), Array.from])',
        'import { callProp as invoke, pipe } from "riocuru"; pipe(invoke("matchAll", TOKEN), Array.from)',
      ],
      map((code) => ({ code, output: null, errors: [{ messageId: "matchAll" }] })),
    ),
    { code: 'callProp("flat")', output: null, errors: [{ messageId: "renamed", data: { helper: "flatten", method: "flat" } }] },
    { code: 'callProp("toReversed")', output: null, errors: [{ messageId: "renamed", data: { helper: "reverse", method: "toReversed" } }] },
    { code: 'callProp("reverse")', output: null, errors: [{ message: 'Use reverse from riocuru instead of callProp("reverse"). It returns a reversed copy. Keep the original call if the input must be mutated.' }] },
    { code: 'callProp("toSorted")', output: null, errors: [{ messageId: "toSorted", data: { stage: "sort()" } }] },
    { code: 'import { callProp as invoke } from "riocuru"; invoke("toSorted", (a, b) => a - b)', output: null, errors: [{ messageId: "toSorted", data: { stage: "sort((a, b) => a - b)" } }] },
    { code: 'callProp("includes", ":")', output: null, errors: [{ messageId: "curried", data: { method: "includes" } }] },
    { code: 'import { callProp as invoke } from "riocuru"; invoke("includes", item)', output: null, errors: [{ messageId: "curried", data: { method: "includes" } }] },
    { code: 'callProp("indexOf", item)', output: null, errors: [{ messageId: "curried", data: { method: "indexOf" } }] },
    { code: 'callProp("lastIndexOf", item)', output: null, errors: [{ messageId: "curried", data: { method: "lastIndexOf" } }] },
    { code: 'import { callProp as invoke } from "riocuru"; invoke("indexOf", "/", 2)', output: null, errors: [{ messageId: "curried", data: { method: "indexOf" } }] },
    { code: 'import { callProp as invoke } from "riocuru"; invoke("lastIndexOf", "/", 2)', output: null, errors: [{ messageId: "curried", data: { method: "lastIndexOf" } }] },
    { code: 'callProp("sort")', output: null, errors: [{ messageId: "sort", data: { stage: "sort()" } }] },
    { code: 'callProp("sort", compare)', output: null, errors: [{ messageId: "sort", data: { stage: "sort(compare)" } }] },
    { code: 'import {callProp as invoke} from "riocuru"; invoke("sort", (a, b) => b - a)', output: null, errors: [{ messageId: "sort", data: { stage: "sort((a, b) => b - a)" } }] },
    { code: 'callProp("trim")', errors: [{ messageId: "unary" }] },
    { code: 'callProp("toLowerCase")', errors: [{ messageId: "unary" }] },
    { code: 'callProp("toUpperCase")', errors: [{ messageId: "unary" }] },
    { code: 'callProp("at", -2)', errors: [{ messageId: "curried" }] },
    { code: 'callProp("at", 2)', errors: [{ messageId: "curried" }] },
    { code: 'callProp("endsWith", ".js")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("join", "/")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("join")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("match", /\\d+/)', errors: [{ messageId: "curried" }] },
    { code: 'callProp("replace", "-", "_")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("replaceAll", "-", "_")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("slice", 1, -1)', errors: [{ messageId: "curried" }] },
    { code: 'callProp("split", ":")', errors: [{ messageId: "curried" }] },
    { code: 'callProp("split", ":", 2)', errors: [{ messageId: "curried" }] },
    { code: 'callProp("startsWith", "arn:")', errors: [{ messageId: "curried" }] },
  ],
});

const linter = new Linter();
const verifyRules = (code) =>
  pipe(
    linter,
    callProp("verify", code, plugin.configs.recommended),
    pluck("ruleId"),
  );

test("recommended config reports callProp split once", () =>
  assert.deepEqual(
    verifyRules(
      "import { callProp, pipe } from 'riocuru';\nexport const run = pipe(callProp('split', ':'));\n",
    ),
    ["riocuru/no-callprop-method"],
  ));

test("recommended config defers callProp at(-1) to prefer-first-last", () =>
  assert.deepEqual(
    verifyRules(
      "import { callProp, pipe } from 'riocuru';\nexport const run = pipe(callProp('at', -1));\n",
    ),
    ["riocuru/prefer-first-last"],
  ));
