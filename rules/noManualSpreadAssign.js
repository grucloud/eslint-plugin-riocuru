import { distinctKeys, plainField } from "./objectFields.js";
import { and, callProp, eq, every, filter, find, first, get, gt, isIn, map, not, pipe, some, switchCase, tap } from "riocuru";

const findRestParam = pipe(
  get("params.0.properties"),
  find(eq(get("type"), "RestElement")),
);

const hasMatchingSpread = (restName) =>
  some(
    and(
      eq(get("type"), "SpreadElement"),
      eq(get("argument.type"), "Identifier"),
      eq(get("argument.name"), restName),
    ),
  );

const propertyName = switchCase(
  eq(get("key.type"), "Identifier"),
  get("key.name"),
  pipe(get("key.value"), String),
);

const plainNames = pipe(
  filter(and(eq(get("type"), "Property"), not(get("computed")))),
  map(propertyName),
);

// A destructured key missing from the output is renamed or dropped: assign keeps every key, so it cannot do that.
const writesBackDestructuredKeys = (node) =>
  pipe(node,
    get("params.0.properties"),
    plainNames,
    every(isIn(pipe(node, get("body.properties"), plainNames))),
  );

// Later spreads can overwrite the update, so require the input first.
const spreadsInput = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "ObjectExpression"),
  gt(get("body.properties.length"), 1),
  pipe(get("body.properties"), first, and(
    eq(get("type"), "SpreadElement"),
    eq(get("argument.type"), "Identifier"),
  )),
  (node) => pipe(node, eq(get("body.properties.0.argument.name"), node.params[0].name)),
  pipe(get("body.properties"), callProp("slice", 1), and(every(plainField), distinctKeys)),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru assign for object updates using an input or rest spread",
    },
    schema: [],
    messages: { spreadInput: "Use riocuru assign({ ... }) to update fields instead of spreading the input." },
  },
  create: (context) => ({
    'ArrowFunctionExpression[params.0.type="Identifier"]': tap.if(
      spreadsInput,
      (node) => context.report({ node, messageId: "spreadInput" }),
    ),
    ArrowFunctionExpression: tap.if(
      and(
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("body.type"), "ObjectExpression"),
        findRestParam,
        (node) =>
          pipe(node,
            get("body.properties"),
            hasMatchingSpread(findRestParam(node).argument.name),
          ),
        writesBackDestructuredKeys,
      ),
      (node) =>
        context.report({
          node,
          message:
            "Use riocuru assign({ ... }) instead of destructuring ...{{rest}} and spreading it back into a new object.",
          data: { rest: findRestParam(node).argument.name },
        }),
    ),
  }),
};
