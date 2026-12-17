import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import { calls, isPipe, pipeStages } from "./bindings.js";
import { hasRefInRange } from "./stageReferences.js";

const { and, eq, forEach, get, not, pipe, switchCase, tap } = rubico;

// A method on the stage input cannot be bound when the pipeline is built.
const parameterReceiver = (context) => (arrow) =>
  pipe(arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    hasRefInRange(arrow.body.callee.object.range),
  );

const inlineRequest = (context) => and([
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "MemberExpression"),
  not(get("body.callee.computed")),
  eq(get("body.callee.property.type"), "Identifier"),
  eq(get("body.callee.object.type"), "Identifier"),
  not(eq(get("body.callee.object.name"), "console")),
  eq(get("body.arguments.length"), 1),
  pipe(get("body.arguments.0.type"), isIn(["ObjectExpression", "ArrayExpression"])),
  not(parameterReceiver(context)),
]);

const inspect = (context) => tap.if(
  inlineRequest(context),
  ({ body }) => context.report({
    node: body.arguments[0],
    messageId: "separate",
    data: { receiver: body.callee.object.name, method: body.callee.property.name },
  }),
);

const checkStage = (context) => switchCase([
  and([eq(get("type"), "CallExpression"), calls(context)("tap"), eq(get("arguments.length"), 1)]),
  pipe(get("arguments.0"), inspect(context)),
  inspect(context),
]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Separate inline object and array arguments from method calls in pipe stages" },
    schema: [],
    messages: {
      separate: "Build the argument first, then call {{receiver}}.{{method}} in a separate stage.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(pipeStages, forEach(checkStage(context))),
    ),
  }),
};
