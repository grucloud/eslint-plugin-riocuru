import rubico from "rubico";

const { and, eq, get, not, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Use isIn([...]) from rubico/x/isIn.js instead of (x) => [...].includes(x)",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "MemberExpression"),
        not(get("body.callee.computed")),
        eq(get("body.callee.object.type"), "ArrayExpression"),
        eq(get("body.callee.property.type"), "Identifier"),
        eq(get("body.callee.property.name"), "includes"),
        eq(get("body.arguments.length"), 1),
        eq(get("body.arguments.0.type"), "Identifier"),
        (node) => pipe(node, [eq(get("body.arguments.0.name"), node.params[0].name)]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Use isIn([...]) from rubico/x/isIn.js instead of ({{param}}) => [...].includes({{param}}).",
          data: { param: node.params[0].name },
        }),
    ),
  }),
};
