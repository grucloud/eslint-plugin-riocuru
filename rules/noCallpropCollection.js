import { calls } from "./bindings.js";
import { unary } from "./unary.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, gt, pipe, switchCase, tap } = rubico;

// The Rubico combinator matches the native method whatever the callback.
const sameCallback = isIn(["map", "filter", "forEach", "reduce"]);

// An arrow returning an array literal: Rubico flatMap splits a string result into characters, the native method does not.
const returnsArray = and([
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("body.type"), "ArrayExpression"),
]);

// Rubico some and every pass the item only, the native methods the index and the array too.
const fitsCallback = (context) => switchCase([
  pipe(get("arguments.0.value"), sameCallback), () => true,
  pipe(get("arguments.0.value"), isIn(["some", "every"])), pipe(get("arguments.1"), unary(context)),
  eq(get("arguments.0.value"), "flatMap"), pipe(get("arguments.1"), returnsArray),
  () => false,
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru collection combinators (map, filter, every, some, forEach, flatMap, reduce) over callProp(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        calls(context)("callProp"),
        gt(get("arguments.length"), 0),
        eq(get("arguments.0.type"), "Literal"),
        fitsCallback(context),
      ]),
      (node) =>
        context.report({
          node,
          message: 'Use riocuru {{method}}(...) instead of callProp("{{method}}", ...).',
          data: { method: node.arguments[0].value },
        }),
    ),
  }),
};
