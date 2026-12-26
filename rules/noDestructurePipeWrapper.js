import { reportTo } from "./report.js";
import { isEagerPipe } from "./bindings.js";
import { and, eq, get, not, pipe, tap } from "riocuru";
import { hasStageReference, isSelfRecursive } from "./stageReferences.js";

const hasMatchingPipeFirstArg = (node) =>
  pipe(node, eq(get("body.arguments.0.name"), node.params[0].properties[0].value.name));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow ({ x }) => pipe(x, ...) wrappers in favor of pipe(get('x'), ...) when stages do not close over x",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("params.0.properties.length"), 1),
        eq(get("params.0.properties.0.type"), "Property"),
        eq(get("params.0.properties.0.key.type"), "Identifier"),
        eq(get("params.0.properties.0.value.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        pipe(get("body"), isEagerPipe(context)),
        eq(get("body.arguments.0.type"), "Identifier"),
        hasMatchingPipeFirstArg,
        // A later stage reading the field from the scope keeps it: the pipe transforms it, the stage reuses it
        not(hasStageReference(context)),
        not(isSelfRecursive(context)),
      ),
      pipe((node) => ({
          node,
          message:
            "Replace ({ {{prop}} }) => pipe(...) with pipe(get('{{prop}}'), ...).",
          data: { prop: node.params[0].properties[0].key.name },
        }), reportTo(context)),
    ),
  }),
};
