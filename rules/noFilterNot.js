import rubico from "rubico";

const { and, eq, get, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer filterOut(f) from rubico/x/filterOut.js over filter(not(f))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[callee.type="Identifier"][callee.name="filter"][arguments.length=1]': tap.if(
      and([
        eq(get("arguments.0.type"), "CallExpression"),
        eq(get("arguments.0.callee.type"), "Identifier"),
        eq(get("arguments.0.callee.name"), "not"),
        eq(get("arguments.0.arguments.length"), 1),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use filterOut(f) from rubico/x/filterOut.js instead of filter(not(f)).",
        }),
    ),
  }),
};
