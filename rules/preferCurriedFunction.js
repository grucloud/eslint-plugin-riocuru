import { and, eq, forEach, get, isIn, not, pipe, size, switchCase, tap } from "riocuru";
import { combinatorName, isPipe, pipeStages, stageCallback } from "./bindings.js";
import { reportTo } from "./report.js";
import { callsNamedFunction, forwardsInput, identifier, namedCall, positionalCall } from "./forwardedInput.js";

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

// region => compareOne({ ...options, region })
const properties = get("body.arguments.0.properties");
const spreadName = pipe(properties, get("0.argument.name"));
const itemName = get("params.0.name");

const optionsWrapper = (context) => and(
  callsNamedFunction(context),
  pipe(get("params.0"), identifier),
  not(eq(itemName, get("body.callee.name"))),
  eq(get("body.arguments.length"), 1),
  eq(get("body.arguments.0.type"), "ObjectExpression"),
  pipe(properties, and(
    eq(size, 2),
    eq(get("0.type"), "SpreadElement"),
    pipe(get("0.argument"), identifier),
    get("1.shorthand"),
  )),
  not(eq(itemName, spreadName)),
  eq(itemName, pipe(properties, get("1.value.name"))),
);

const collectionCall = (context) => and(
  eq(get("arguments.length"), 1),
  pipe(get("callee"), combinatorName(context), isIn(["forEach", "map", "filter"])),
);

const inspectOptions = (context) => tap.if(optionsWrapper(context), pipe(
  (node) => ({
    node,
    messageId: "curryOptions",
    data: { callee: node.body.callee.name, options: spreadName(node), item: itemName(node) },
  }),
  reportTo(context),
));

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
    docs: { description: "Prefer curried functions for stages and callbacks with fixed arguments" },
    schema: [],
    messages: {
      curry: "Curry the fixed arguments of {{callee}} and pass the resulting function as the stage.",
      curryOptions: "Curry {{callee}} to accept {{options}} first and {{item}} second, then pass {{callee}}({{options}}) as the callback.",
      curryProperty: 'Curry the fixed arguments of {{callee}} and pass the resulting function after get("{{key}}") in a pipe.',
    },
  },
  create: (context) => ({
    CallExpression: switchCase(
      isPipe(context), pipe(pipeStages, forEach(pipe(stageCallback(context), inspect(context)))),
      collectionCall(context), pipe(get("arguments.0"), inspectOptions(context)),
      undefined,
    ),
  }),
};
