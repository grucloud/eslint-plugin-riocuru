import { and, eq, every, get, not, isEmpty, pipe, tap } from "riocuru";

// A block of statements run for their effects, such as asserts and logs, has nothing to compose.
const isEffectsOnly = pipe(get("body.body"), and(not(isEmpty), every(eq(get("type"), "ExpressionStatement"))));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow block-bodied arrow functions, except a block of expression statements",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="BlockStatement"]': tap.if(not(isEffectsOnly), (node) =>
      context.report({
        node,
        message: "Use an expression body or extract stages instead of a block arrow function.",
      }),
    ),
  }),
};
