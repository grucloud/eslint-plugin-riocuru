import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, not, or, pipe, switchCase, tap } = rubico;

const isDirectPipeCall = and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  eq(get("callee.name"), "pipe"),
]);

const isPipeCall = or([
  isDirectPipeCall,
  and([eq(get("type"), "CallExpression"), pipe([get("callee"), isDirectPipeCall])]),
]);

const reportWith = (context) => (message) => (node) => context.report({ node, message });

export default {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow .then() and .catch() chained onto pipe(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "MemberExpression"),
        not(get("callee.computed")),
        eq(get("callee.property.type"), "Identifier"),
        pipe([get("callee.property.name"), isIn(["then", "catch"])]),
        pipe([get("callee.object"), isPipeCall]),
      ]),
      switchCase([
        eq(get("callee.property.name"), "then"),
        reportWith(context)(
          "Continue with stages inside pipe([...]) instead of chaining .then() onto pipe(...).",
        ),
        reportWith(context)(
          "Handle errors with tryCatch inside pipe([...]) instead of chaining .catch() onto pipe(...).",
        ),
      ]),
    ),
  }),
};
