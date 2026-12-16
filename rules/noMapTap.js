import rubico from "rubico";

const { and, eq, get, or, tap } = rubico;

const isTapCallee = or([
  and([eq(get("type"), "Identifier"), eq(get("name"), "tap")]),
  and([
    eq(get("type"), "MemberExpression"),
    eq(get("object.name"), "tap"),
    eq(get("property.name"), "if"),
  ]),
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer forEach(run) from rubico/x/forEach.js over map(tap(run))",
    },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[callee.type="Identifier"][callee.name="map"][arguments.length=1]': tap.if(
      and([
        eq(get("arguments.0.type"), "CallExpression"),
        (node) => isTapCallee(node.arguments[0].callee),
      ]),
      (node) =>
        context.report({
          node,
          message: "Use forEach(run) from rubico/x/forEach.js instead of map(tap(run)).",
        }),
    ),
  }),
};
