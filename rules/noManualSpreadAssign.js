import { distinctKeys, plainField } from "./objectFields.js";
import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import first from "rubico/x/first.js";
import find from "rubico/x/find.js";

const { and, eq, every, get, gt, not, pipe, some, tap } = rubico;

const findRestParam = pipe(
  get("params.0.properties"),
  find(eq(get("type"), "RestElement")),
);

const hasMatchingSpread = (restName) =>
  some(
    and([
      eq(get("type"), "SpreadElement"),
      eq(get("argument.type"), "Identifier"),
      eq(get("argument.name"), restName),
    ]),
  );

// Later spreads can overwrite the update, so require the input first.
const spreadsInput = and([
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "ObjectExpression"),
  gt(get("body.properties.length"), 1),
  pipe(get("body.properties"), first, and([
    eq(get("type"), "SpreadElement"),
    eq(get("argument.type"), "Identifier"),
  ])),
  (node) => pipe(node, eq(get("body.properties.0.argument.name"), node.params[0].name)),
  pipe(get("body.properties"), callProp("slice", 1), and([every(plainField), distinctKeys])),
]);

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
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("body.type"), "ObjectExpression"),
        findRestParam,
        (node) =>
          pipe(node,
            get("body.properties"),
            hasMatchingSpread(findRestParam(node).argument.name),
          ),
      ]),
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
