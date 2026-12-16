import rubico from "rubico";

const { all, and, eq, get, not, pipe, some, switchCase, tap } = rubico;

const hasRefOrCall = (name) => (node) =>
  pipe(node, [
    switchCase([
      not(Boolean),
      () => false,
      eq(get("type"), "CallExpression"),
      () => true,
      eq(get("type"), "Identifier"),
      eq(get("name"), name),
      eq(get("type"), "MemberExpression"),
      pipe([get("object"), hasRefOrCall(name)]),
      eq(get("type"), "BinaryExpression"),
      pipe([all([get("left"), get("right")]), some(hasRefOrCall(name))]),
      eq(get("type"), "ArrayExpression"),
      pipe([get("elements"), some(hasRefOrCall(name))]),
      eq(get("type"), "ObjectExpression"),
      pipe([get("properties"), some(pipe([get("value"), hasRefOrCall(name)]))]),
      eq(get("type"), "TemplateLiteral"),
      pipe([get("expressions"), some(hasRefOrCall(name))]),
      () => false,
    ]),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer callProp('method', ...args) from rubico/x/callProp.js over (x) => x.method(...args)",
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
        eq(get("body.callee.object.type"), "Identifier"),
        (node) => pipe(node, [eq(get("body.callee.object.name"), node.params[0].name)]),
        (node) =>
          pipe(node, [get("body.arguments"), not(some(hasRefOrCall(node.params[0].name)))]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            'Use callProp("{{method}}"...) from rubico/x/callProp.js instead of ({{param}}) => {{param}}.{{method}}(...).',
          data: {
            param: node.params[0].name,
            method: node.body.callee.property.name,
          },
        }),
    ),
  }),
};
