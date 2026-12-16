import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, or, pipe, tap } = rubico;

const isComparison = isIn(["eq", "gt", "gte", "lt", "lte"]);

const isFuncExprType = isIn(["ArrowFunctionExpression", "FunctionExpression"]);

const isFnCombinator = isIn([
  "get",
  "pipe",
  "all",
  "assign",
  "pick",
  "omit",
  "map",
  "filter",
  "flatMap",
  "reduce",
  "transform",
  "and",
  "or",
  "not",
  "switchCase",
  "tryCatch",
  "tap",
  "callProp",
  "pluck",
  "prepend",
  "append",
  "isIn",
]);

const isKnownFnName = isIn([
  "size",
  "identity",
  "Boolean",
  "Number",
  "String",
  "isString",
  "isObject",
  "isEmpty",
  "isFunction",
]);

const isFunctionArg = or([
  pipe([get("type"), isFuncExprType]),
  and([
    eq(get("type"), "CallExpression"),
    eq(get("callee.type"), "Identifier"),
    pipe([get("callee.name"), isFnCombinator]),
  ]),
  and([eq(get("type"), "Identifier"), pipe([get("name"), isKnownFnName])]),
]);

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow passing functions on both sides of eq/gt/gte/lt/lte because the right function receives args[1] (undefined) instead of the input",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "Identifier"),
        pipe([get("callee.name"), isComparison]),
        eq(get("arguments.length"), 2),
        pipe([get("arguments.0"), isFunctionArg]),
        pipe([get("arguments.1"), isFunctionArg]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Avoid passing functions on both sides of {{op}}(...): in rubico@2.x the right function receives the second argument (undefined), not the input.",
          data: { op: node.callee.name },
        }),
    ),
  }),
};
