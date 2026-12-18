export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline negation arrows (=> !...); wrap predicates with riocuru not(...)",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="UnaryExpression"][body.operator="!"]': (node) =>
      context.report({
        node,
        message: "Avoid inline negation arrow (=> !...); wrap the predicate with riocuru not(...).",
      }),
  }),
};
