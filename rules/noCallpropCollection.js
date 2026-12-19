import { calls } from "./bindings.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, gt, pipe, switchCase, tap } = rubico;

// The riocuru combinator passes the same arguments as the native method.
const sameCallback = isIn(["map", "filter", "forEach", "reduce", "some", "every"]);

// An arrow returning an array literal: riocuru flatMap splits a string result into characters, the native method does not.
const returnsArray = and([
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("body.type"), "ArrayExpression"),
]);

const fitsCallback = (context) => switchCase([
  pipe(get("arguments.0.value"), sameCallback), () => true,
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
