const reportStrict = (context) => (message) => (node) =>
  context.report({ node, message });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline === and !==; compare with Rubico eq(left, right)",
    },
    schema: [],
  },
  create: (context) => ({
    'BinaryExpression[operator="==="]': reportStrict(context)(
      "Avoid inline ===; compare with Rubico eq(left, right).",
    ),
    'BinaryExpression[operator="!=="]': reportStrict(context)(
      "Avoid inline !==; compare with Rubico not(eq(left, right)).",
    ),
  }),
};
