import rubico from "rubico";

const { and, eq, get, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow nested call arrows (x) => outer(inner(x)) in favor of pipe([inner, outer])",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "Identifier"),
        eq(get("body.arguments.length"), 1),
        eq(get("body.arguments.0.type"), "CallExpression"),
        eq(get("body.arguments.0.callee.type"), "Identifier"),
        eq(get("body.arguments.0.arguments.length"), 1),
        eq(get("body.arguments.0.arguments.0.type"), "Identifier"),
        (node) =>
          pipe(node, [eq(get("body.arguments.0.arguments.0.name"), node.params[0].name)]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Use pipe([{{inner}}, {{outer}}]) instead of ({{param}}) => {{outer}}({{inner}}({{param}})).",
          data: {
            param: node.params[0].name,
            inner: node.body.arguments[0].callee.name,
            outer: node.body.callee.name,
          },
        }),
    ),
  }),
};
