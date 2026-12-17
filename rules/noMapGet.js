import { calls } from "./bindings.js";
import { countPath } from "./countSelectors.js";
import rubico from "rubico";

const { and, eq, get, not, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer pluck(path) from rubico/x/pluck.js over map(get(path))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and([
        calls(context)("map"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe([get("arguments.0"), calls(context)("get")]),
        eq(get("arguments.0.arguments.length"), 1),
        pipe([get("arguments.0.arguments.0"), not(countPath)]),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use pluck(...) from rubico/x/pluck.js instead of map(get(...)).",
        }),
    ),
  }),
};
