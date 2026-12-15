import rubico from "rubico";

const { and, eq, get, identity, pipe, switchCase } = rubico;

const isZeroArgCallWrapper = and([
  eq(get("params.length"), 0),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "Identifier"),
  eq(get("body.arguments.length"), 0),
]);

const isIdentityWrapper = and([
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "Identifier"),
  (node) => pipe(node, [eq(get("body.name"), node.params[0].name)]),
]);

const isUnaryCallWrapper = and([
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "Identifier"),
  eq(get("body.arguments.length"), 1),
  eq(get("body.arguments.0.type"), "Identifier"),
  (node) => pipe(node, [eq(get("body.arguments.0.name"), node.params[0].name)]),
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow redundant wrapper arrows () => fn(), (x) => x, and (x) => fn(x) while preserving method receivers",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type!="BlockStatement"]': switchCase([
      isZeroArgCallWrapper,
      (node) =>
        context.report({
          node,
          message: `Pass ${node.body.callee.name} directly instead of () => ${node.body.callee.name}().`,
        }),
      isIdentityWrapper,
      (node) =>
        context.report({
          node,
          message: "Use identity from rubico/x instead of (x) => x.",
        }),
      isUnaryCallWrapper,
      (node) =>
        context.report({
          node,
          message: `Pass ${node.body.callee.name} directly instead of (${node.params[0].name}) => ${node.body.callee.name}(${node.params[0].name}).`,
        }),
      identity,
    ]),
  }),
};
