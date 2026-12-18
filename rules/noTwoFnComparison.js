import { combinatorName, isFunctionArg } from "./bindings.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, pipe, tap } = rubico;

const isComparison = isIn(["eq", "gt", "gte", "lt", "lte"]);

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
        pipe(get("callee"), combinatorName(context), isComparison),
        eq(get("arguments.length"), 2),
        pipe(get("arguments.0"), isFunctionArg(context)),
        pipe(get("arguments.1"), isFunctionArg(context)),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Avoid passing functions on both sides of {{op}}(...): in riocuru the right function receives the second argument (undefined), not the input.",
          data: {
            op: context.sourceCode.getText(node.callee),
          },
        }),
    ),
  }),
};
