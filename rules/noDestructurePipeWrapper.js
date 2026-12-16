import rubico from "rubico";
import { hasStageReference, isSelfRecursive } from "./stageReferences.js";

const { and, eq, get, not, pipe, tap } = rubico;

const hasMatchingPipeFirstArg = (node) =>
  pipe(node, [eq(get("body.arguments.0.name"), node.params[0].properties[0].value.name)]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow ({ x }) => pipe(x, [...]) wrappers in favor of pipe([get('x'), ...]) when stages do not close over x",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("params.0.properties.length"), 1),
        eq(get("params.0.properties.0.type"), "Property"),
        eq(get("params.0.properties.0.key.type"), "Identifier"),
        eq(get("params.0.properties.0.value.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "Identifier"),
        eq(get("body.callee.name"), "pipe"),
        eq(get("body.arguments.length"), 2),
        eq(get("body.arguments.0.type"), "Identifier"),
        eq(get("body.arguments.1.type"), "ArrayExpression"),
        hasMatchingPipeFirstArg,
        // A later stage reading the field from the scope keeps it: the pipe transforms it, the stage reuses it
        not(hasStageReference(context)),
        not(isSelfRecursive(context)),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Replace ({ {{prop}} }) => pipe(...) with pipe([get('{{prop}}'), ...]).",
          data: { prop: node.params[0].properties[0].key.name },
        }),
    ),
  }),
};
