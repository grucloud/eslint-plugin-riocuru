import rubico from "rubico";

const { and, eq, get, gt, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow selector-parameter functions (idOf) => pipe([idOf, ...]); take the value directly instead",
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
        eq(get("body.callee.name"), "pipe"),
        eq(get("body.arguments.length"), 1),
        eq(get("body.arguments.0.type"), "ArrayExpression"),
        gt(get("body.arguments.0.elements.length"), 1),
        eq(get("body.arguments.0.elements.0.type"), "Identifier"),
        (node) => pipe(node, [eq(get("body.arguments.0.elements.0.name"), node.params[0].name)]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Avoid taking selector parameter {{param}} as the first stage of pipe([...]); take the value directly and let the caller compose pipe([get(...), fn]).",
          data: { param: node.params[0].name },
        }),
    ),
  }),
};
