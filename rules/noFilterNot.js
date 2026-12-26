import { reportTo } from "./report.js";
import { calls } from "./bindings.js";
import { and, eq, get, pipe, tap } from "riocuru";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer filterOut(f) over filter(not(f))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and(
        calls(context)("filter"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe(get("arguments.0"), calls(context)("not")),
        eq(get("arguments.0.arguments.length"), 1),
      ),
      pipe((node) => ({
          node,
          message: "Use filterOut(f) from riocuru instead of filter(not(f)).",
        }), reportTo(context)),
    ),
  }),
};
