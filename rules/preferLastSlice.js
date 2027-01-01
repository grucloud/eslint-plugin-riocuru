import { and, eq, get, isIn, last, lt, not, or, pipe, switchCase, tap } from "riocuru";
import { calls } from "./bindings.js";
import { method } from "./collectionPatterns.js";
import { reportTo } from "./report.js";

const negativeCount = and(
  eq(get("type"), "UnaryExpression"),
  eq(get("operator"), "-"),
  eq(get("argument.type"), "Literal"),
  pipe(get("argument.value"), and(Number.isSafeInteger, lt(0))),
);

const tailBounds = and(
  or(eq(get("arguments.length"), 1), eq(get("arguments.0.value"), 0)),
  pipe(get("arguments.length"), isIn([1, 2])),
  pipe(get("arguments"), last, negativeCount),
);

export const nativeLastSlice = and(method("slice"), tailBounds);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use takeLast or dropLast for a fixed suffix length" },
    schema: [],
    messages: { prefer: "Use {{helper}}({{count}}) from riocuru for this slice." },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        not(get("optional")),
        tailBounds,
        or(calls(context)("slice"), method("slice")),
      ),
      pipe(
        (node) => ({
          node,
          messageId: "prefer",
          data: {
            helper: pipe(node, switchCase(eq(get("arguments.length"), 1), "takeLast", "dropLast")),
            count: pipe(node, get("arguments"), last, get("argument.value")),
          },
        }),
        reportTo(context),
      ),
    ),
  }),
};
