export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow block-bodied arrow functions; keep every pipeline stage a single expression",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="BlockStatement"]': (node) =>
      context.report({
        node,
        message: "Use an expression body or extract stages instead of a block arrow function.",
      }),
  }),
};
