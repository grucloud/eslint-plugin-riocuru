import { reportTo } from "./report.js";
import { and, eq, get, or, pipe, tap } from "riocuru";
import { calls } from "./bindings.js";
import { methodName } from "./noPipeChain.js";

// promise.finally(clean), run()["finally"](clean)
const isFinallyCall = and(
  eq(get("callee.type"), "MemberExpression"),
  pipe(methodName, eq("finally")),
);

// callProp("finally", clean): pipe has already awaited the promise, so the stage has none to call
const isFinallyStage = (context) => and(calls(context)("callProp"), eq(get("arguments.0.value"), "finally"));

export default {
  meta: {
    type: "problem",
    docs: { description: "Disallow .finally(). Clean up with the third argument of tryCatch" },
    schema: [],
    messages: {
      finally: "Use tryCatch(attempt, undefined, cleanup) instead of .finally(): it also cleans up after a synchronous result or throw.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(or(isFinallyCall, isFinallyStage(context)), pipe((node) => ({ node, messageId: "finally" }), reportTo(context)),
    ),
  }),
};
