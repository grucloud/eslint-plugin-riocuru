import { reportTo } from "./report.js";
import { and, eq, get, pipe, tap } from "riocuru";
import { isPipeFunction, isPipe } from "./bindings.js";

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow eager pipe(fn, [...]) where the first argument is a function (it composes instead of running)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        isPipe(context),
        eq(get("arguments.length"), 2),
        eq(get("arguments.1.type"), "ArrayExpression"),
        pipe(get("arguments.0"), isPipeFunction(context)),
      ),
      pipe((node) => ({
          node: node.arguments[0],
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe(fn, ...)() or name the pipeline and call it.",
        }), reportTo(context)),
    ),
  }),
};
