export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow ternary expressions (? :); branch with riocuru switchCase(...)",
    },
    schema: [],
  },
  create: (context) => ({
    ConditionalExpression: (node) =>
      context.report({
        node,
        message: "Avoid ternary (? :); branch with riocuru switchCase(...).",
      }),
  }),
};
