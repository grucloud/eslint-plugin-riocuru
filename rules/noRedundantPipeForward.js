import { reportTo } from "./report.js";
import { isEagerPipe } from "./bindings.js";
import { and, eq, every, get, not, or, pipe, some, tap, isNotEmpty } from "riocuru";
import { hasStageReference, isSelfRecursive } from "./stageReferences.js";

const isIdentProp = and(
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("key.type"), "Identifier"),
  eq(get("value.type"), "Identifier"),
);

const isIdentForward = and(
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.arguments.0.type"), "Identifier"),
  (node) => pipe(node, eq(get("body.arguments.0.name"), node.params[0].name)),
);

const matchesSameObjectPairs = (node) =>
  pipe(node,
    get("body.arguments.0.properties"),
    every((argProp) =>
      pipe(node,
        get("params.0.properties"),
        some(
          and(
            eq(get("key.name"), argProp.key.name),
            eq(get("value.name"), argProp.value.name),
          ),
        ),
      ),
    ),
  );

const isObjectForward = and(
  eq(get("params.0.type"), "ObjectPattern"),
  pipe(get("params.0.properties"), isNotEmpty),
  eq(get("body.arguments.0.type"), "ObjectExpression"),
  (node) =>
    pipe(node, eq(get("body.arguments.0.properties.length"), node.params[0].properties.length)),
  pipe(get("params.0.properties"), every(isIdentProp)),
  pipe(get("body.arguments.0.properties"), every(isIdentProp)),
  matchesSameObjectPairs,
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow (x) => pipe(x, ...) and ({ a, b }) => pipe({ a, b }, ...) when stages do not close over the parameter",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        eq(get("params.length"), 1),
        eq(get("body.type"), "CallExpression"),
        pipe(get("body"), isEagerPipe(context)),
        or(isIdentForward, isObjectForward),
        not(hasStageReference(context)),
        not(isSelfRecursive(context)),
      ),
      pipe((node) => ({
          node,
          message:
            "Return pipe(...) directly instead of forwarding the whole input unchanged into pipe(...).",
        }), reportTo(context)),
    ),
  }),
};
