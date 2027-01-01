import {
  all,
  and,
  assign,
  eq,
  first,
  forEach,
  get,
  gte,
  identity,
  isEmpty,
  isIn,
  join,
  last,
  map,
  not,
  or,
  pipe,
  size,
  switchCase,
  tap,
  when,
  none,
  isNotEmpty,
} from "riocuru";
import { adjacentPairs, calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { reportTo, reportWith } from "./report.js";

// The methods which change their input, unlike the helpers
const NOTICES = new Map([
  ["sort", "It returns a sorted copy. Keep the original call if the input must be mutated."],
  ["reverse", "It returns a reversed copy. Keep the original call if the input must be mutated."],
]);
export const inPlaceNotice = (method) => NOTICES.get(method);

// The helpers which have another name than the method
const RENAMED = new Map([
  ["flat", "flatten"],
  ["toReversed", "reverse"],
  ["toSorted", "sort"],
]);
export const helperOf = when((method) => RENAMED.has(method), (method) => RENAMED.get(method));

const UNARY = ["flat", "reverse", "toLowerCase", "toReversed", "toUpperCase", "trim"];

const CURRIED = {
  at: 1,
  endsWith: 2,
  includes: 1,
  indexOf: 2,
  lastIndexOf: 2,
  join: 1,
  match: 1,
  replace: 2,
  replaceAll: 2,
  slice: 2,
  sort: 1,
  split: 2,
  startsWith: 2,
  toSorted: 1,
};

// Without an item, they look for undefined
const needsItem = isIn(["includes", "indexOf", "lastIndexOf"]);

const isSpread = eq(get("type"), "SpreadElement");

const isEdgeAt = and(
  eq(get("arguments.0.value"), "at"),
  eq(get("arguments.length"), 2),
  or(
    eq(get("arguments.1.value"), 0),
    and(
      eq(get("arguments.1.operator"), "-"),
      eq(get("arguments.1.argument.value"), 1),
    ),
  ),
);

// Both wrapper rules use the same receiver-free argument list.
const messageIdOf = ({ messageId, method }) => pipe(method, switchCase(
  isIn(["sort", "toSorted", "reverse"]),
  identity,
  isIn(["flat", "toReversed"]),
  "renamed",
  () => messageId,
));

export const shortcutKind = switchCase(
  and(pipe(get("args"), isEmpty), pipe(get("method"), isIn(UNARY))),
  "unary",
  and(
    not(and(pipe(get("method"), needsItem), pipe(get("args"), isEmpty))),
    ({ method }) => Object.hasOwn(CURRIED, method),
    ({ method, args }) => pipe(args, size, gte(CURRIED[method])),
    pipe(get("args"), none(isSpread)),
  ),
  "curried",
  undefined,
);

const isCallPropLiteral = (context) =>
  and(
    calls(context)("callProp"),
    pipe(get("arguments"), isNotEmpty),
    eq(get("arguments.0.type"), "Literal"),
  );

// matchAll returns an array: alone, callProp("matchAll", ...) finds one match at a time and stays.
const isMatchAll = (context) => and(
  isCallPropLiteral(context),
  eq(get("arguments.0.value"), "matchAll"),
  eq(get("arguments.length"), 2),
  not(eq(get("arguments.1.type"), "SpreadElement")),
);

// Array.from, or (matches) => [...matches]
const collects = (context) => or(
  eq(combinatorName(context), "Array.from"),
  and(
    eq(get("type"), "ArrowFunctionExpression"),
    eq(get("params.length"), 1),
    eq(get("body.type"), "ArrayExpression"),
    eq(get("body.elements.length"), 1),
    eq(get("body.elements.0.type"), "SpreadElement"),
    eq(get("body.elements.0.argument.type"), "Identifier"),
    eq(get("body.elements.0.argument.name"), get("params.0.name")),
  ),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru string and sequence helpers (at, endsWith, flatten, includes, indexOf, lastIndexOf, join, match, matchAll, replace, replaceAll, reverse, slice, sort, split, startsWith, toLowerCase, toUpperCase, trim) over callProp(...)",
    },
    schema: [],
    messages: {
      sort: `Use {{stage}} from riocuru instead of callProp("sort", ...). ${inPlaceNotice("sort")}`,
      toSorted: 'Use {{stage}} from riocuru instead of callProp("toSorted", ...).',
      reverse: `Use reverse from riocuru instead of callProp("reverse"). ${inPlaceNotice("reverse")}`,
      renamed: 'Use {{helper}} from riocuru instead of callProp("{{method}}").',
      matchAll: 'Use matchAll(...) from riocuru, which returns an array, instead of callProp("matchAll", ...) and this conversion.',
      unary: 'Use riocuru {{method}} instead of callProp("{{method}}").',
      curried:
        'Use riocuru {{method}}(...) instead of callProp("{{method}}", ...).',
    },
  },
  create: (context) => ({
    CallExpression: pipe(
      tap.if(
        and(isCallPropLiteral(context), not(isEdgeAt)),
        pipe(
          (node) => ({ node, method: node.arguments[0].value, args: node.arguments.slice(1) }),
          assign({ messageId: shortcutKind }),
          tap.if(
            get("messageId"),
            pipe(
              all({
                node: get("node"),
                messageId: messageIdOf,
                data: ({ method, args }) => ({
                  method,
                  helper: helperOf(method),
                  stage: `sort(${pipe(args, map((arg) => context.sourceCode.getText(arg)), join(", "))})`,
                }),
              }),
              reportTo(context),
            ),
          ),
        ),
      ),
      tap.if(isPipe(context), pipe(
        pipeStages,
        adjacentPairs,
        forEach(tap.if(
          and(pipe(first, isMatchAll(context)), pipe(last, collects(context))),
          pipe(first, reportWith(context)({ messageId: "matchAll" })),
        )),
      )),
    ),
  }),
};
