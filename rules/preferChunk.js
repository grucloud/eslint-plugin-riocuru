import { and, eq, get, isIn, not, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";
import { reportWith } from "./report.js";

const globalCall = (context) => ({ owner, name }) => and(
  method(name),
  eq(get("callee.object.name"), owner),
  pipe(get("callee.object"), not(definition(context))),
);

// Math.ceil(items.length / width)
const length = (context) => and(
  eq(get("type"), "ObjectExpression"),
  eq(get("properties.length"), 1),
  eq(get("properties.0.computed"), false),
  eq(get("properties.0.key.name"), "length"),
  pipe(get("properties.0.value"), and(
    globalCall(context)({ owner: "Math", name: "ceil" }),
    oneArgument,
    eq(get("arguments.0.operator"), "/"),
    eq(get("arguments.0.left.computed"), false),
    eq(get("arguments.0.left.property.name"), "length"),
    eq(get("arguments.0.left.object.type"), "Identifier"),
    pipe(get("arguments.0.right.type"), isIn(["Identifier", "Literal"])),
  )),
);

// (_, i) => items.slice(i * width, (i + 1) * width)
const sliceBatch = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 2),
  eq(get("params.0.type"), "Identifier"),
  eq(get("params.1.type"), "Identifier"),
  pipe(get("body"), method("slice")),
  eq(get("body.arguments.length"), 2),
  eq(get("body.arguments.0.operator"), "*"),
  eq(get("body.arguments.0.left.name"), get("params.1.name")),
  eq(get("body.arguments.1.operator"), "*"),
  eq(get("body.arguments.1.left.operator"), "+"),
  eq(get("body.arguments.1.left.left.name"), get("params.1.name")),
  eq(get("body.arguments.1.left.right.value"), 1),
);

const width = get("name", get("value"));

const matchesBatch = ({ source, divisor, body, names }) =>
  pipe(body, and(
    eq(get("callee.object.name"), source),
    not(() => names.includes(source)),
    not(() => names.includes(divisor.name)),
    eq(pipe(get("arguments.0.right"), width), width(divisor)),
    eq(pipe(get("arguments.1.right"), width), width(divisor)),
  ));

const sameInputs = ({ arguments: [options, mapper] }) =>
  matchesBatch({
    source: options.properties[0].value.arguments[0].left.object.name,
    divisor: options.properties[0].value.arguments[0].right,
    body: mapper.body,
    names: [mapper.params[0].name, mapper.params[1].name],
  });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Split a sequence into fixed-size batches" },
    schema: [],
    messages: { prefer: "Use pipe(items, chunk(width)) from riocuru for a positive integer batch size." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=2]": tap.if(and(
      globalCall(context)({ owner: "Array", name: "from" }),
      pipe(get("arguments.0"), length(context)),
      pipe(get("arguments.1"), sliceBatch),
      sameInputs,
    ), reportWith(context)({ messageId: "prefer" })),
  }),
};
