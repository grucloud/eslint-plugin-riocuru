import {
  and,
  eq,
  get,
  gte,
  isEmpty,
  isIn,
  not,
  or,
  pipe,
  some,
  switchCase,
  tap,
} from "riocuru";
import { calls } from "./bindings.js";
import { reportTo } from "./report.js";

const UNARY = ["toLowerCase", "toUpperCase", "trim"];

const CURRIED = {
  at: 1,
  endsWith: 2,
  join: 1,
  match: 1,
  replace: 2,
  replaceAll: 2,
  slice: 2,
  split: 2,
  startsWith: 2,
};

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

const isUnaryShortcut = and(
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0.value"), isIn(UNARY)),
);

const isCurriedShortcut = and(
  (node) => Object.hasOwn(CURRIED, node.arguments[0].value),
  (node) =>
    pipe(
      node,
      get("arguments.length"),
      gte(CURRIED[node.arguments[0].value] + 1),
    ),
  pipe(get("arguments"), not(some(isSpread))),
  not(isEdgeAt),
);

const isCallPropLiteral = (context) =>
  and(
    calls(context)("callProp"),
    pipe(get("arguments"), not(isEmpty)),
    eq(get("arguments.0.type"), "Literal"),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru string and sequence helpers (at, endsWith, join, match, replace, replaceAll, slice, split, startsWith, toLowerCase, toUpperCase, trim) over callProp(...)",
    },
    schema: [],
    messages: {
      unary: 'Use riocuru {{method}} instead of callProp("{{method}}").',
      curried:
        'Use riocuru {{method}}(...) instead of callProp("{{method}}", ...).',
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      isCallPropLiteral(context),
      switchCase(
        isUnaryShortcut,
        pipe(
          (node) => ({
            node,
            messageId: "unary",
            data: { method: node.arguments[0].value },
          }),
          reportTo(context),
        ),
        isCurriedShortcut,
        pipe(
          (node) => ({
            node,
            messageId: "curried",
            data: { method: node.arguments[0].value },
          }),
          reportTo(context),
        ),
        undefined,
      ),
    ),
  }),
};
