import { reportTo } from "./report.js";
import { all, and, eq, get, isEmpty, isIn, not, or, pipe, switchCase, tap } from "riocuru";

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
    and(eq(get("property.type"), "TemplateLiteral"), pipe(get("property.expressions"), isEmpty)),
    get("property.quasis.0.value.cooked"),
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
      pipe(all({ node: get("callee.property"), messageId: methodName }), reportTo(context)),
    ),
  }),
};
