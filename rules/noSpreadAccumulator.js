import rubico from "rubico";
import first from "rubico/x/first.js";
import isEmpty from "rubico/x/isEmpty.js";
import { calls } from "./bindings.js";

const { and, eq, get, not, or, pipe, switchCase, tap } = rubico;

// [] or () => [], {} or () => ({})
const emptyLiteral = (type) => (key) =>
  or([
    and([eq(get("type"), type), pipe(get(key), isEmpty)]),
    and([eq(get("type"), "ArrowFunctionExpression"), eq(get("params.length"), 0), eq(get("body.type"), type), pipe(get(`body.${key}`), isEmpty)]),
  ]);
const emptyArray = emptyLiteral("ArrayExpression")("elements");
const emptyObject = emptyLiteral("ObjectExpression")("properties");

const spreadOf = (name) => and([eq(get("type"), "SpreadElement"), eq(get("argument.type"), "Identifier"), eq(get("argument.name"), name)]);

// [...acc, item]
const appends = (name) => and([
  eq(get("type"), "ArrayExpression"),
  eq(get("elements.length"), 2),
  pipe(get("elements.0"), spreadOf(name)),
  pipe(get("elements.1"), and([Boolean, not(eq(get("type"), "SpreadElement"))])),
]);

// { ...acc, [key]: value }
const setsKey = (name) => and([
  eq(get("type"), "ObjectExpression"),
  eq(get("properties.length"), 2),
  pipe(get("properties.0"), spreadOf(name)),
  pipe(get("properties.1"), and([eq(get("type"), "Property"), get("computed"), not(get("method")), eq(get("kind"), "init")])),
]);

// The accumulator is read only by its spread.
const spreadOnly = (context) =>
  pipe((node) => context.sourceCode.getDeclaredVariables(node), first, eq(get("references.length"), 1));

const reducerOf = and([
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 2),
  eq(get("params.0.type"), "Identifier"),
]);

const isReduce = (context) => or([
  calls(context)("reduce"),
  and([eq(get("callee.type"), "MemberExpression"), not(get("callee.computed")), eq(get("callee.property.name"), "reduce")]),
]);

const spreadReduce = (context) => and([
  isReduce(context),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.0"), and([reducerOf, spreadOnly(context)])),
]);

const formOf = switchCase([
  (node) => pipe(node, get("arguments.0.body"), appends(node.arguments[0].params[0].name)),
  pipe(get("arguments.1"), switchCase([emptyArray, () => "array", () => undefined])),
  (node) => pipe(node, get("arguments.0.body"), setsKey(node.arguments[0].params[0].name)),
  pipe(get("arguments.1"), switchCase([emptyObject, () => "object", () => undefined])),
  () => undefined,
]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow reduce rebuilding a spread accumulator; use map, or map then Object.fromEntries" },
    schema: [],
    messages: {
      array: "Use map instead of reduce appending to [...acc]: the spread copies the accumulator at every item.",
      object: "Use map to [key, value] pairs, then Object.fromEntries, instead of reduce into { ...acc, [key]: value }: the spread copies the accumulator at every item.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(spreadReduce(context), (node) =>
      pipe(node, formOf, tap.if(Boolean, (messageId) => context.report({ node, messageId })))),
  }),
};
