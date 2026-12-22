import { and, eq, get, isIn, lte, not, pipe, tap } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";

// f(a)(g(x)): a configured function called on the result of another call, read inside out. riocuru
// combinators, switchCase(...)(x), are no-data-last-combinator's.
export const isNestedCurriedCall = (context) =>
  and(
    eq(get("callee.type"), "CallExpression"),
    eq(get("callee.callee.type"), "Identifier"),
    not(pipe(get("callee.callee"), combinatorName(context), isIn(COMBINATORS))),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.type"), "CallExpression"),
    eq(get("arguments.0.callee.type"), "Identifier"),
    pipe(get("arguments.0.arguments.length"), lte(Number, 1)),
    not(eq(get("arguments.0.arguments.0.type"), "SpreadElement")),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Pipe a value through g, then f(a), instead of calling f(a)(g(x))" },
    schema: [],
    messages: {
      nested: "Use pipe(…, {{inner}}, {{outer}}(…)) instead of {{outer}}(…)({{inner}}(…)).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isNestedCurriedCall(context), (node) =>
      context.report({
        node,
        messageId: "nested",
        data: { outer: node.callee.callee.name, inner: node.arguments[0].callee.name },
      }),
    ),
  }),
};
