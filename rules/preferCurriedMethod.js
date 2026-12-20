import { and, eq, every, filter, forEach, get, identity, isIn, not, or, pipe, size, tap } from "riocuru";
import { definition, isPipe, pipeStages, stageCallback } from "./bindings.js";

const identifier = eq(get("type"), "Identifier");

const forwardsInput = (name) => pipe(
  get("arguments"),
  and(
    every(or(identifier, eq(get("type"), "Literal"))),
    pipe(filter(and(identifier, eq(get("name"), name))), size, eq(identity, 1)),
  ),
);

const globalReceiver = (context) => and(
  pipe(get("name"), isIn(["console", "JSON", "Math", "Object", "Array", "Number", "Buffer", "Promise"])),
  not(definition(context)),
);

const wrapper = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 1),
  pipe(get("params.0"), identifier),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "MemberExpression"),
  not(get("body.callee.computed")),
  eq(get("body.callee.property.type"), "Identifier"),
  pipe(get("body.callee.object"), and(identifier, not(globalReceiver(context)))),
  not((arrow) => Object.is(arrow.body.callee.object.name, arrow.params[0].name)),
  (arrow) => pipe(arrow, get("body"), forwardsInput(arrow.params[0].name)),
);

const inspect = (context) => tap.if(wrapper(context), (node) =>
  context.report({
    node,
    messageId: "curry",
    data: { method: node.body.callee.property.name, receiver: node.body.callee.object.name },
  }),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer a curried helper for a method on a captured receiver" },
    schema: [],
    messages: { curry: "Use a curried helper for {{receiver}}.{{method}} that accepts the pipeline input last." },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(pipeStages, forEach(pipe(stageCallback(context), inspect(context))))),
  }),
};
