import rubico from "rubico";
import callProp from "rubico/x/callProp.js";

const { and, eq, every, get, gt, map, not, pipe, some, tap } = rubico;

const isIdentProp = and([
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("key.type"), "Identifier"),
  eq(get("value.type"), "Identifier"),
]);

const matchesSamePairs = (node) =>
  pipe(node, [
    get("body.properties"),
    every((bodyProp) =>
      pipe(node, [
        get("params.0.properties"),
        some(
          and([
            eq(get("key.name"), bodyProp.key.name),
            eq(get("value.name"), bodyProp.value.name),
          ]),
        ),
      ]),
    ),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow manually destructuring and rebuilding identical object keys; use Rubico pick([...])",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        gt(get("params.0.properties.length"), 0),
        eq(get("body.type"), "ObjectExpression"),
        (node) => pipe(node, [eq(get("body.properties.length"), node.params[0].properties.length)]),
        pipe([get("params.0.properties"), every(isIdentProp)]),
        pipe([get("body.properties"), every(isIdentProp)]),
        matchesSamePairs,
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Use Rubico pick([{{keys}}]) instead of manually destructuring and rebuilding the same keys.",
          data: {
            keys: pipe(node, [
              get("params.0.properties"),
              map((p) => `"${p.key.name}"`),
              callProp("join", ", "),
            ]),
          },
        }),
    ),
  }),
};
