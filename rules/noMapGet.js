import { reportTo } from "./report.js";
import { calls } from "./bindings.js";
import { countPath } from "./countSelectors.js";
import { and, eq, get, not, pipe, tap } from "riocuru";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer pluck(path) over map(get(path))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and(
        calls(context)("map"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe(get("arguments.0"), calls(context)("get")),
        eq(get("arguments.0.arguments.length"), 1),
        pipe(get("arguments.0.arguments.0"), not(countPath)),
      ),
      pipe((node) => ({
          node,
          message: "Use pluck(...) from riocuru instead of map(get(...)).",
        }), reportTo(context)),
    ),
  }),
};
