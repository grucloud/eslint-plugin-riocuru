import { and, eq, get, not, or, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";
import { method } from "./collectionPatterns.js";
import { reportWith } from "./report.js";

const binaryMath = (context) => (name) => and(
  method(name),
  eq(get("callee.object.name"), "Math"),
  pipe(get("callee.object"), not(definition(context))),
  eq(get("arguments.length"), 2),
  not(eq(get("arguments.0.type"), "SpreadElement")),
  not(eq(get("arguments.1.type"), "SpreadElement")),
);

const bounded = (context) => ({ outer, inner }) => and(
  binaryMath(context)(outer),
  or(
    pipe(get("arguments.0"), binaryMath(context)(inner)),
    pipe(get("arguments.1"), binaryMath(context)(inner)),
  ),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Express numeric bounds with clamp" },
    schema: [],
    messages: { prefer: "For ordered bounds, use pipe(value, clamp(lower, upper)) from riocuru." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=2]": tap.if(
      or(bounded(context)({ outer: "min", inner: "max" }), bounded(context)({ outer: "max", inner: "min" })),
      reportWith(context)({ messageId: "prefer" }),
    ),
  }),
};
