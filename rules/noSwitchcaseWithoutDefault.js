import rubico from "rubico";
import identity from "rubico/x/identity.js";
import size from "rubico/x/size.js";
import { calls } from "./bindings.js";

const { and, eq, get, not, pipe, some, tap } = rubico;

// An even number of cases leaves no default: switchCase returns undefined when no condition holds.
// A spread element hides the length.
const evenConditions = and([
  Array.isArray,
  not(some(eq(get("type"), "SpreadElement"))),
  pipe(size, (length) => length % 2, eq(identity, 0)),
]);

export default {
  meta: {
    type: "problem",
    docs: { description: "Require a default, the last case, in a switchCase" },
    schema: [],
    messages: {
      missing:
        "switchCase has no default: it returns undefined when no condition holds. End it with a default, such as identity or () => undefined.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([calls(context)("switchCase"), pipe(get("arguments"), evenConditions)]),
      (node) => context.report({ node, messageId: "missing" }),
    ),
  }),
};
