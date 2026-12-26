import { reportTo } from "./report.js";
import { and, eq, get, identity, not, pipe, size, some, tap } from "riocuru";
import { calls } from "./bindings.js";

// An even number of cases leaves no default: switchCase returns undefined when no condition holds.
// A spread element hides the length.
const evenConditions = and(
  Array.isArray,
  not(some(eq(get("type"), "SpreadElement"))),
  pipe(size, (length) => length % 2, eq(0)),
);

export default {
  meta: {
    type: "problem",
    docs: { description: "Require a default, the last case, in a switchCase" },
    schema: [],
    messages: {
      missing:
        "switchCase has no default: it returns undefined when no condition holds. End it with a default, such as identity or undefined.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(calls(context)("switchCase"), pipe(get("arguments"), evenConditions)),
      pipe((node) => ({ node, messageId: "missing" }), reportTo(context)),
    ),
  }),
};
