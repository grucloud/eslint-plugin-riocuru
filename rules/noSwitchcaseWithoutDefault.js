import rubico from "rubico";
import identity from "rubico/x/identity.js";
import last from "rubico/x/last.js";
import size from "rubico/x/size.js";
import { calls } from "./bindings.js";

const { and, eq, get, not, pipe, some, tap } = rubico;

// An even number of elements leaves no default: switchCase returns undefined when no condition holds.
// A spread element hides the length.
const evenConditions = and([
  eq(get("type"), "ArrayExpression"),
  not(pipe(get("elements"), some(eq(get("type"), "SpreadElement")))),
  pipe(get("elements"), size, (length) => length % 2, eq(identity, 0)),
]);

export default {
  meta: {
    type: "problem",
    docs: { description: "Require a default, the last element, in a switchCase array" },
    schema: [],
    messages: {
      missing:
        "switchCase has no default: it returns undefined when no condition holds. End it with a default, such as identity or () => undefined.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([calls(context)("switchCase"), pipe(get("arguments"), last, evenConditions)]),
      (node) => context.report({ node, messageId: "missing" }),
    ),
  }),
};
