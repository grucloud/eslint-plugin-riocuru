const reportBinding = (context) => (message) => (node) =>
  context.report({ node, message });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow mutable let and var bindings; flow values through pipe, assign, or all instead",
    },
    schema: [],
  },
  create: (context) => ({
    'VariableDeclaration[kind="let"]': reportBinding(context)(
      "Avoid mutable let bindings; flow values through pipe, assign, or all instead.",
    ),
    'VariableDeclaration[kind="var"]': reportBinding(context)(
      "Avoid var declarations; use const and flow values through pipelines.",
    ),
  }),
};
