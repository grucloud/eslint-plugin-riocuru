import { and, eq, forEach, get, not, pipe, switchCase, tap } from "riocuru";
import { isPipe, pipeStages, stageCallback } from "./bindings.js";
import { reportTo } from "./report.js";
import { forwardsInput, identifier, namedCall, positionalCall } from "./forwardedInput.js";

const wrapper = (context) => and(
  positionalCall(context),
  (arrow) => pipe(arrow, get("body"), forwardsInput(arrow.params[0].name)),
);

// { server } or { server: s }: one property, without a default
const singleProperty = and(
  eq(get("type"), "ObjectPattern"),
  eq(get("properties.length"), 1),
  eq(get("properties.0.type"), "Property"),
  not(get("properties.0.computed")),
  pipe(get("properties.0.key"), identifier),
  pipe(get("properties.0.value"), identifier),
);

const forwardsName = (name) => and(not(eq(get("callee.name"), name)), forwardsInput(name));

const forwardsProperty = ({ params, body }) => pipe(body, forwardsName(params[0].properties[0].value.name));

// ({ server }) => once(server, "listening")
const propertyWrapper = (context) => and(
  namedCall(context),
  pipe(get("params.0"), singleProperty),
  forwardsProperty,
);

const inspect = (context) => tap(switchCase(
  wrapper(context),
  pipe(
    (node) => ({ node, messageId: "curry", data: { callee: node.body.callee.name } }),
    reportTo(context),
  ),
  propertyWrapper(context),
  pipe(
    (node) => ({
      node,
      messageId: "curryProperty",
      data: { callee: node.body.callee.name, key: node.params[0].properties[0].key.name },
    }),
    reportTo(context),
  ),
  undefined,
));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer curried functions for pipeline stages with fixed arguments" },
    schema: [],
    messages: {
      curry: "Curry the fixed arguments of {{callee}} and pass the resulting function as the stage.",
      curryProperty: 'Curry the fixed arguments of {{callee}} and pass the resulting function after get("{{key}}") in a pipe.',
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(pipeStages, forEach(pipe(stageCallback(context), inspect(context))))),
  }),
};
