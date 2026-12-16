const reportLogical = (context) => (message) => (node) =>
  context.report({ node, message });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline && and || logical operators; compose predicates with Rubico and/or",
    },
    schema: [],
  },
  create: (context) => ({
    'LogicalExpression[operator="&&"]': reportLogical(context)(
      "Avoid inline &&; compose predicates with Rubico and([...]).",
    ),
    'LogicalExpression[operator="||"]': reportLogical(context)(
      "Avoid inline ||; compose predicates with Rubico or([...]) (or use ?? for nullish defaults).",
    ),
  }),
};
