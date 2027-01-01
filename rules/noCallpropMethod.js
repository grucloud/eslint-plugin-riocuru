import {
  and,
  assign,
  eq,
  get,
  gte,
  isEmpty,
  isIn,
  join,
  map,
  not,
  or,
  pipe,
  size,
  some,
  switchCase,
  tap,
} from "riocuru";
import { calls } from "./bindings.js";
import { reportTo } from "./report.js";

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

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru string and sequence helpers (at, endsWith, includes, indexOf, join, match, replace, replaceAll, slice, sort, split, startsWith, toLowerCase, toUpperCase, trim) over callProp(...)",
    },
    schema: [],
    messages: {
      sort: `Use {{stage}} from riocuru instead of callProp("sort", ...). ${sortNotice}`,
      toSorted: 'Use {{stage}} from riocuru instead of callProp("toSorted", ...).',
      unary: 'Use riocuru {{method}} instead of callProp("{{method}}").',
      curried:
        'Use riocuru {{method}}(...) instead of callProp("{{method}}", ...).',
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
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
  }),
};
