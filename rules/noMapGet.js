import rubico from "rubico";

const { and, eq, get, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer pluck(path) from rubico/x/pluck.js over map(get(path))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[callee.type="Identifier"][callee.name="map"][arguments.length=1]': tap.if(
      and([
        eq(get("arguments.0.type"), "CallExpression"),
        eq(get("arguments.0.callee.type"), "Identifier"),
        eq(get("arguments.0.callee.name"), "get"),
        eq(get("arguments.0.arguments.length"), 1),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use pluck(...) from rubico/x/pluck.js instead of map(get(...)).",
        }),
    ),
  }),
};
