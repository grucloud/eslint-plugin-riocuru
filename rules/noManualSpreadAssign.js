import { reportTo } from "./report.js";
import { distinctKeys, plainField } from "./objectFields.js";
import { isPipe } from "./bindings.js";
import { and, callProp, eq, every, filter, find, first, get, gt, isIn, map, not, pipe, some, switchCase, tap, when } from "riocuru";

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
const hasLeadSpreadUpdates = and(
  not(get("async")),
  eq(get("body.type"), "ObjectExpression"),
  gt(get("body.properties.length"), 1),
  pipe(get("body.properties"), first, and(
    eq(get("type"), "SpreadElement"),
    eq(get("argument.type"), "Identifier"),
  )),
  pipe(get("body.properties"), callProp("slice", 1), and(every(plainField), distinctKeys)),
);

const spreadsInput = and(
  eq(get("params.length"), 1),
  hasLeadSpreadUpdates,
  (node) => pipe(node, eq(get("body.properties.0.argument.name"), node.params[0].name)),
);

const inPipe = (context) =>
  pipe(
    get("parent"),
    when(eq(get("type"), "ArrayExpression"), get("parent")),
    and(eq(get("type"), "CallExpression"), isPipe(context)),
  );

const spreadsClosedOver = (context) =>
  and(hasLeadSpreadUpdates, inPipe(context));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru assign for object updates using an input, rest, or closed-over pipe spread",
    },
    schema: [],
    messages: {
      spreadInput: "Use riocuru assign({ ... }) to update fields instead of spreading the input.",
      spreadClosedOver:
        "Pass {{name}} into the pipe and use riocuru assign({ ... }) instead of () => ({ ...{{name}}, ... }).",
    },
  },
  create: (context) => ({
    'ArrowFunctionExpression[params.0.type="Identifier"]': tap.if(
      spreadsInput,
      pipe((node) => ({ node, messageId: "spreadInput" }), reportTo(context)),
    ),
    "ArrowFunctionExpression[params.length=0]": tap.if(
      spreadsClosedOver(context),
      pipe((node) => ({
          node,
          messageId: "spreadClosedOver",
          data: { name: node.body.properties[0].argument.name },
        }), reportTo(context)),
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
      pipe((node) => ({
          node,
          message:
            "Use riocuru assign({ ... }) instead of destructuring ...{{rest}} and spreading it back into a new object.",
          data: { rest: findRestParam(node).argument.name },
        }), reportTo(context)),
    ),
  }),
};
