import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import isIn from "rubico/x/isIn.js";
import { calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { unary } from "./unary.js";

const { and, eq, forEach, get, map, not, or, pipe, switchCase, tap } = rubico;

const isZero = and([eq(get("type"), "Literal"), eq(get("value"), 0)]);
const isMinusOne = and([eq(get("type"), "UnaryExpression"), eq(get("operator"), "-"), eq(get("argument.value"), 1)]);

const rubicoFindIndex = (context) => and([
  eq(get("type"), "CallExpression"),
  calls(context)("findIndex"),
  eq(get("arguments.length"), 1),
]);

// The native method passes the index and the array to its predicate, Rubico some the item only.
const nativeFindIndex = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  eq(get("callee.property.name"), "findIndex"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), unary(context)),
]);

// gte(identity, 0): a stage comparing the index with a bound
const comparesIndex = ({ context, name, bound }) => and([
  eq(get("type"), "CallExpression"),
  calls(context)(name),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.0"), eq(combinatorName(context), "identity")),
  pipe(get("arguments.1"), bound),
]);
// The stage after findIndex(p) tells whether an item matches: some(p), or not(some(p))
const foundStage = (context) => or([
  comparesIndex({ context, name: "gte", bound: isZero }),
  comparesIndex({ context, name: "gt", bound: isMinusOne }),
  and([
    calls(context)("not"),
    eq(get("arguments.length"), 1),
    pipe(get("arguments.0"), comparesIndex({ context, name: "eq", bound: isMinusOne })),
  ]),
]);
const missingStage = (context) => or([
  comparesIndex({ context, name: "eq", bound: isMinusOne }),
  comparesIndex({ context, name: "lt", bound: isZero }),
]);

// xs.findIndex(p) !== -1, >= 0 or > -1, and the opposites
const nativeFound = or([
  and([pipe(get("operator"), isIn(["!==", "!=", ">"])), pipe(get("right"), isMinusOne)]),
  and([eq(get("operator"), ">="), pipe(get("right"), isZero)]),
]);
const nativeMissing = or([
  and([pipe(get("operator"), isIn(["===", "=="])), pipe(get("right"), isMinusOne)]),
  and([eq(get("operator"), "<"), pipe(get("right"), isZero)]),
]);

const report = (context) => ({ node, messageId, predicate }) => context.report({
  node,
  messageId,
  data: { predicate: context.sourceCode.getText(predicate) },
});
const existence = ({ found, missing }) => switchCase([found, () => "some", missing, () => "notSome", () => undefined]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico findIndex, and some for a findIndex compared with -1" },
    schema: [],
    messages: {
      prefer: "Use findIndex({{predicate}}) from rubico/x/findIndex.js.",
      some: "Use some({{predicate}}): comparing findIndex with -1 only tests for a match.",
      notSome: "Use not(some({{predicate}})): comparing findIndex with -1 only tests for a match.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        calls(context)("callProp"),
        eq(get("arguments.length"), 2),
        eq(get("arguments.0.value"), "findIndex"),
        pipe(get("arguments.1"), unary(context)),
      ]),
      (node) => report(context)({ node, messageId: "prefer", predicate: node.arguments[1] }),
    ),
    BinaryExpression: tap.if(
      and([
        pipe(get("left"), nativeFindIndex(context)),
        existence({ found: nativeFound, missing: nativeMissing }),
      ]),
      (node) => report(context)({
        node,
        messageId: existence({ found: nativeFound, missing: nativeMissing })(node),
        predicate: node.left.arguments[0],
      }),
    ),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      (stages) => pipe(stages, callProp("slice", 1), map((stage, index) => [pipe(stages, callProp("at", index)), stage])),
      forEach(tap.if(
        ([previous, stage]) => pipe(previous, and([
          rubicoFindIndex(context),
          () => existence({ found: foundStage(context), missing: missingStage(context) })(stage),
        ])),
        ([previous, stage]) => report(context)({
          node: previous,
          messageId: existence({ found: foundStage(context), missing: missingStage(context) })(stage),
          predicate: previous.arguments[0],
        }),
      )),
    )),
  }),
};
