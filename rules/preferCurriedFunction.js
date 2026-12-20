import { and, forEach, get, pipe, tap } from "riocuru";
import { isPipe, pipeStages, stageCallback } from "./bindings.js";
import { forwardsInput, positionalCall } from "./forwardedInput.js";

const wrapper = (context) => and(
  positionalCall(context),
  (arrow) => pipe(arrow, get("body"), forwardsInput(arrow.params[0].name)),
);

const inspect = (context) => tap.if(wrapper(context), (node) =>
  context.report({
    node,
    messageId: "curry",
    data: { callee: node.body.callee.name },
  }),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer curried functions for pipeline stages with fixed arguments" },
    schema: [],
    messages: { curry: "Curry the fixed arguments of {{callee}} and pass the resulting function as the stage." },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(pipeStages, forEach(pipe(stageCallback(context), inspect(context))))),
  }),
};
