import { calls } from "./bindings.js";
import rubico from "rubico";

const { and, eq, get, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer filterOut(f) from rubico/x/filterOut.js over filter(not(f))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and([
        calls(context)("filter"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe([get("arguments.0"), calls(context)("not")]),
        eq(get("arguments.0.arguments.length"), 1),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use filterOut(f) from rubico/x/filterOut.js instead of filter(not(f)).",
        }),
    ),
  }),
};
