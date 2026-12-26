import { reportTo } from "./report.js";
import { and, eq, get, identity, isIn, not, pipe, switchCase, tap } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";

const awaited = switchCase(eq(get("type"), "AwaitExpression"), get("argument"), identity);

// create(options), but not get(a, "b") or cache.get(key), which may return a shared object
const isFactoryCall = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe(get("callee"), combinatorName(context), not(isIn(COMBINATORS))),
);

export default {
  meta: {
    type: "problem",
    docs: { description: "Disallow an object that only spreads the result of a call: the copy freezes its getters" },
    schema: [],
    messages: {
      copy: "Use the result of the call itself: this copy adds nothing, and turns its getters into fixed values.",
    },
  },
  create: (context) => ({
    ObjectExpression: tap.if(
      and(
        eq(get("properties.length"), 1),
        eq(get("properties.0.type"), "SpreadElement"),
        pipe(get("properties.0.argument"), awaited, isFactoryCall(context)),
      ),
      pipe((node) => ({ node, messageId: "copy" }), reportTo(context)),
    ),
  }),
};
