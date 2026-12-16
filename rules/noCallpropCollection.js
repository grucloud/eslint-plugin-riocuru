import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, gt, pipe, tap } = rubico;

const isCollectionMethod = isIn([
  "map",
  "filter",
  "every",
  "some",
  "forEach",
  "flatMap",
  "reduce",
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer Rubico collection combinators (map, filter, every, some, forEach, flatMap, reduce) over callProp(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "Identifier"),
        eq(get("callee.name"), "callProp"),
        gt(get("arguments.length"), 0),
        eq(get("arguments.0.type"), "Literal"),
        pipe([get("arguments.0.value"), isCollectionMethod]),
      ]),
      (node) =>
        context.report({
          node,
          message: 'Use Rubico {{method}}(...) instead of callProp("{{method}}", ...).',
          data: { method: node.arguments[0].value },
        }),
    ),
  }),
};
