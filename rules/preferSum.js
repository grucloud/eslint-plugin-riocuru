import { and, eq, get, not, or, tap } from "riocuru";
import { calls } from "./bindings.js";
import { method } from "./collectionPatterns.js";
import { reportWith } from "./report.js";

// Addition must use the two parameters, in order, with an initial zero.
export const sumsValues = and(
  eq(get("arguments.length"), 2),
  eq(get("arguments.1.value"), 0),
  eq(get("arguments.0.type"), "ArrowFunctionExpression"),
  not(get("arguments.0.async")),
  eq(get("arguments.0.params.length"), 2),
  eq(get("arguments.0.params.0.type"), "Identifier"),
  eq(get("arguments.0.params.1.type"), "Identifier"),
  eq(get("arguments.0.body.type"), "BinaryExpression"),
  eq(get("arguments.0.body.operator"), "+"),
  eq(get("arguments.0.body.left.name"), get("arguments.0.params.0.name")),
  eq(get("arguments.0.body.right.name"), get("arguments.0.params.1.name")),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use sum to add numeric values starting at zero" },
    schema: [],
    messages: { prefer: "Use sum from riocuru to add the values starting at zero." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=2]": tap.if(
      and(not(get("optional")), sumsValues, or(calls(context)("reduce"), method("reduce"))),
      reportWith(context)({ messageId: "prefer" }),
    ),
  }),
};
