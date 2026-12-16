import rubico from "rubico";
import { hasStageReference, isSelfRecursive } from "./stageReferences.js";

const { and, eq, every, get, gt, not, or, pipe, some, tap } = rubico;

const isIdentProp = and([
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("key.type"), "Identifier"),
  eq(get("value.type"), "Identifier"),
]);

const isIdentForward = and([
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.arguments.0.type"), "Identifier"),
  (node) => pipe(node, [eq(get("body.arguments.0.name"), node.params[0].name)]),
]);

const matchesSameObjectPairs = (node) =>
  pipe(node, [
    get("body.arguments.0.properties"),
    every((argProp) =>
      pipe(node, [
        get("params.0.properties"),
        some(
          and([
            eq(get("key.name"), argProp.key.name),
            eq(get("value.name"), argProp.value.name),
          ]),
        ),
      ]),
    ),
  ]);

const isObjectForward = and([
  eq(get("params.0.type"), "ObjectPattern"),
  gt(get("params.0.properties.length"), 0),
  eq(get("body.arguments.0.type"), "ObjectExpression"),
  (node) =>
    pipe(node, [eq(get("body.arguments.0.properties.length"), node.params[0].properties.length)]),
  pipe([get("params.0.properties"), every(isIdentProp)]),
  pipe([get("body.arguments.0.properties"), every(isIdentProp)]),
  matchesSameObjectPairs,
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow (x) => pipe(x, [...]) and ({ a, b }) => pipe({ a, b }, [...]) when stages do not close over the parameter",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "Identifier"),
        eq(get("body.callee.name"), "pipe"),
        eq(get("body.arguments.length"), 2),
        eq(get("body.arguments.1.type"), "ArrayExpression"),
        or([isIdentForward, isObjectForward]),
        not(hasStageReference(context)),
        not(isSelfRecursive(context)),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Return pipe([...]) directly instead of forwarding the whole input unchanged into pipe(...).",
        }),
    ),
  }),
};
