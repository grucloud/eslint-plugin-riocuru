export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow ternary expressions (? :); branch with Rubico switchCase([...])",
    },
    schema: [],
  },
  create: (context) => ({
    ConditionalExpression: (node) =>
      context.report({
        node,
        message: "Avoid ternary (? :); branch with Rubico switchCase([...]).",
      }),
  }),
};
