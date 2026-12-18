const reportLogical = (context) => (message) => (node) =>
  context.report({ node, message });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline && and || logical operators; compose predicates with riocuru and/or",
    },
    schema: [],
  },
  create: (context) => ({
    'LogicalExpression[operator="&&"]': reportLogical(context)(
      "Avoid inline &&; compose predicates with riocuru and([...]).",
    ),
    'LogicalExpression[operator="||"]': reportLogical(context)(
      "Avoid inline ||; compose predicates with riocuru or([...]) (or use ?? for nullish defaults).",
    ),
  }),
};
