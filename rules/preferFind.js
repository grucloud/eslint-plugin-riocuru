import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import { calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { unary } from "./unary.js";

const { and, eq, forEach, get, map, not, or, pipe, switchCase, tap } = rubico;

// filter passes the index and the array to its predicate, and find the item only: the predicate must read one argument.
const rubicoFilter = (context) => and([
  eq(get("type"), "CallExpression"),
  calls(context)("filter"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), unary(context)),
]);
const isFirst = (context) => eq(combinatorName(context), "first");

const findCallProp = (context) => and([
  calls(context)("callProp"),
  eq(get("arguments.length"), 2),
  eq(get("arguments.0.value"), "find"),
  pipe(get("arguments.1"), unary(context)),
]);

// xs.filter(p): the native method
const nativeFilter = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  eq(get("callee.property.name"), "filter"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), unary(context)),
]);
// xs.filter(p)[0] or xs.filter(p).at(0)
const firstOfNativeFilter = (context) => or([
  and([
    eq(get("type"), "MemberExpression"),
    get("computed"),
    eq(get("property.value"), 0),
    pipe(get("object"), nativeFilter(context)),
  ]),
  and([
    eq(get("type"), "CallExpression"),
    eq(get("callee.type"), "MemberExpression"),
    not(get("callee.computed")),
    eq(get("callee.property.name"), "at"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), 0),
    pipe(get("callee.object"), nativeFilter(context)),
  ]),
]);

const nativePredicate = switchCase([
  eq(get("type"), "MemberExpression"), get("object.arguments.0"),
  get("callee.object.arguments.0"),
]);

const report = (context) => ({ node, predicate }) => context.report({
  node,
  messageId: "prefer",
  data: { predicate: context.sourceCode.getText(predicate) },
});

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico find for the first item that matches" },
    schema: [],
    messages: { prefer: "Use find({{predicate}}) from rubico/x/find.js: it stops at the first match." },
  },
  create: (context) => ({
    CallExpression: tap.if(
      findCallProp(context),
      (node) => report(context)({ node, predicate: node.arguments[1] }),
    ),
    "CallExpression, MemberExpression": tap.if(
      firstOfNativeFilter(context),
      (node) => report(context)({
        node,
        predicate: nativePredicate(node),
      }),
    ),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      (stages) => pipe(stages, callProp("slice", 1), map((stage, index) => [pipe(stages, callProp("at", index)), stage])),
      forEach(tap.if(
        ([previous, stage]) => pipe(previous, and([rubicoFilter(context), () => isFirst(context)(stage)])),
        ([previous]) => report(context)({ node: previous, predicate: previous.arguments[0] }),
      )),
    )),
  }),
};
