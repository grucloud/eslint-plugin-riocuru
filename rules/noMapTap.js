import { calls } from "./bindings.js";
import rubico from "rubico";

const { and, eq, get, or, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer forEach(run) from rubico/x/forEach.js over map(tap(run))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      and([
        calls(context)("map"),
        eq(get("arguments.0.type"), "CallExpression"),
        pipe([get("arguments.0"), or([calls(context)("tap"), calls(context)("tap.if")])]),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use forEach(run) from rubico/x/forEach.js instead of map(tap(run)).",
        }),
    ),
  }),
};
