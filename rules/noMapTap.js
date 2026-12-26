import { reportTo } from "./report.js";
import { calls } from "./bindings.js";
import { and, eq, get, or, pipe, tap } from "riocuru";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer forEach(run) over map(tap(run))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and(
        calls(context)("map"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe(get("arguments.0"), or(calls(context)("tap"), calls(context)("tap.if"))),
      ),
      pipe((node) => ({
          node,
          message: "Use forEach(run) from riocuru instead of map(tap(run)).",
        }), reportTo(context)),
    ),
  }),
};
