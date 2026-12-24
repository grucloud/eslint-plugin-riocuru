import { and, eq, get, isIn, not, or, pipe, switchCase, tap } from "riocuru";

// Parentheses around an optional call introduce a ChainExpression.
const callResult = or(
  eq(get("type"), "CallExpression"),
  and(eq(get("type"), "ChainExpression"), eq(get("expression.type"), "CallExpression")),
);

// The name in x.name(), x["name"]() or x[`name`]()
export const methodName = pipe(
  get("callee"),
  switchCase(
    not(get("computed")), get("property.name"),
    eq(get("property.type"), "Literal"), get("property.value"),
    eq(get("property.expressions.length"), 0), get("property.quasis.0.value.cooked"),
    undefined,
  ),
);

export default {
  meta: {
    type: "problem",
    docs: { description: "Disallow .then() and .catch() on function call results" },
    schema: [],
    messages: {
      then: "Continue with a pipe stage instead of chaining .then() on a call.",
      catch: "Wrap the failing stages in tryCatch instead of chaining .catch() on a call.",
    },
  },
  create: (context) => ({
    'CallExpression[callee.type="MemberExpression"]': tap.if(
      and(
        pipe(get("callee.object"), callResult),
        pipe(methodName, isIn(["then", "catch"])),
      ),
      (node) => context.report({ node: node.callee.property, messageId: methodName(node) }),
    ),
  }),
};
