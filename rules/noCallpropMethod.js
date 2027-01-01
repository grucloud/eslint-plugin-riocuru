import {
  and,
  assign,
  eq,
  first,
  forEach,
  get,
  gte,
  isEmpty,
  isIn,
  join,
  last,
  map,
  not,
  or,
  pipe,
  size,
  some,
  switchCase,
  tap,
} from "riocuru";
import { adjacentPairs, calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { reportTo, reportWith } from "./report.js";

export const sortNotice = "It returns a sorted copy. Keep the original call if the input must be mutated.";

const UNARY = ["toLowerCase", "toUpperCase", "trim"];

const CURRIED = {
  at: 1,
  endsWith: 2,
  includes: 1,
  indexOf: 2,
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
const needsItem = isIn(["includes", "indexOf"]);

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
export const shortcutKind = switchCase(
  and(pipe(get("args"), isEmpty), pipe(get("method"), isIn(UNARY))),
  "unary",
  and(
    not(and(pipe(get("method"), needsItem), pipe(get("args"), isEmpty))),
    ({ method }) => Object.hasOwn(CURRIED, method),
    ({ method, args }) => pipe(args, size, gte(CURRIED[method])),
    pipe(get("args"), not(some(isSpread))),
  ),
  "curried",
  undefined,
);

const isCallPropLiteral = (context) =>
  and(
    calls(context)("callProp"),
    pipe(get("arguments"), not(isEmpty)),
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
        "Prefer riocuru string and sequence helpers (at, endsWith, includes, indexOf, join, match, matchAll, replace, replaceAll, slice, sort, split, startsWith, toLowerCase, toUpperCase, trim) over callProp(...)",
    },
    schema: [],
    messages: {
      sort: `Use {{stage}} from riocuru instead of callProp("sort", ...). ${sortNotice}`,
      toSorted: 'Use {{stage}} from riocuru instead of callProp("toSorted", ...).',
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
              switchCase(
                pipe(get("method"), isIn(["sort", "toSorted"])),
                ({ node, method, args }) => ({
                  node,
                  messageId: method,
                  data: { stage: `sort(${pipe(args, map((arg) => context.sourceCode.getText(arg)), join(", "))})` },
                }),
                ({ node, method, messageId }) => ({ node, messageId, data: { method } }),
              ),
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
