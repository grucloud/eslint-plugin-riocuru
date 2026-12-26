import { reportTo } from "./report.js";
import { and, callProp, eq, get, isString, or, pipe, some, tap } from "riocuru";
import { calls, combinatorName } from "./bindings.js";

// Transducer.map(f), Transducer.tryCatch(t, c)..., or Transducer.passthrough alone.
const isTransducerName = and(isString, callProp("startsWith", "Transducer."));
const isTransducer = (context) => or(
  and(eq(get("type"), "CallExpression"), pipe(get("callee"), combinatorName(context), isTransducerName)),
  pipe(combinatorName(context), eq("Transducer.passthrough")),
);

export default {
  meta: {
    type: "problem",
    docs: { description: "Chain transducers with compose: in pipe they run right to left" },
    schema: [],
    messages: {
      pipe: "Transducers run right to left in pipe: the last one sees each item first. Use compose to run them in reading order.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(calls(context)("pipe"), pipe(get("arguments"), some(isTransducer(context)))),
      pipe((node) => ({ node, messageId: "pipe" }), reportTo(context)),
    ),
  }),
};
