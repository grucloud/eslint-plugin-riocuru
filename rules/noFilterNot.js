import { and, eq, get, isIn, not, pipe, switchCase, tap } from "riocuru";
import { calls } from "./bindings.js";
import { reportWith } from "./report.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer filterOut and filterOut.deep for negated predicates" },
    schema: [],
    messages: {
      shallow: "Use filterOut(f) from riocuru instead of filter(not(f)).",
      deep: "Use filterOut.deep(f) from riocuru instead of filter.deep(not(f)).",
    },
  },
  create: (context) => ({
    'CallExpression[arguments.length=1]': tap.if(
      pipe(get("arguments.0"), and(
        eq(get("type"), "CallExpression"),
        calls(context)("not"),
        eq(get("arguments.length"), 1),
      )),
      switchCase(
        calls(context)("filter"), reportWith(context)({ messageId: "shallow" }),
        and(
          calls(context)("filter.deep"),
          pipe(get("arguments.0.arguments.0.type"), not(isIn(["Literal", "ArrayExpression", "ObjectExpression", "SpreadElement"]))),
        ), reportWith(context)({ messageId: "deep" }),
        undefined,
      ),
    ),
  }),
};
