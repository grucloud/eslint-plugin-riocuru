import { isNestedCallArrow } from "./noNestedCallArrow.js";
import { isNestedCurriedCall } from "./noNestedCurriedCall.js";
import { visitBranches } from "./branches.js";
import { and, eq, forEach, get, isEmpty, isIn, isString, not, or, pipe, tap } from "riocuru";
import { calls, combinatorName, isPipe, pipeStages, stageCallback } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";
import { hasRefInRange } from "./stageReferences.js";

const isCombinator = isIn(COMBINATORS);
const riocuruCombinator = (context) => pipe(get("body.callee"), combinatorName(context), isCombinator);
// A callee supplied by the stage input is unavailable when building the pipeline.
const parameterCallee = (context) => (arrow) =>
  pipe(arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    hasRefInRange(arrow.body.callee.range),
  );

// Promise assertions must receive the original promise before pipe can resolve it.
const promiseAssertion = and(
  eq(get("body.callee.object.name"), "assert"),
  pipe(get("body.callee.property.name"), isIn(["rejects", "doesNotReject"])),
);

const inlineRequest = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("body.type"), "CallExpression"),
  or(
    eq(get("body.callee.type"), "Identifier"),
    and(
      eq(get("body.callee.type"), "MemberExpression"),
      not(get("body.callee.computed")),
      eq(get("body.callee.property.type"), "Identifier"),
      eq(get("body.callee.object.type"), "Identifier"),
      not(eq(get("body.callee.object.name"), "console")),
    ),
  ),
  eq(get("body.arguments.length"), 1),
  pipe(get("body.arguments.0"), or(
    pipe(get("type"), isIn(["ObjectExpression", "ArrayExpression", "TemplateLiteral", "CallExpression"])),
    and(eq(get("type"), "Literal"), not(get("regex")), not(get("bigint"))),
  )),
  not(isNestedCallArrow),
  not(promiseAssertion),
  not(parameterCallee(context)),
  not(riocuruCombinator(context)),
);

// A constant error message needs no intermediate stage in a conditional branch.
const failureBranch = and(
  eq(get("type"), "ArrowFunctionExpression"),
  pipe(get("params"), isEmpty),
  eq(get("body.callee.name"), "fail"),
  eq(get("body.arguments.0.type"), "Literal"),
  pipe(get("body.arguments.0.value"), isString),
);

const curriedStageCall = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  pipe(get("params"), isEmpty),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "CallExpression"),
  eq(get("body.callee.callee.type"), "Identifier"),
  not(pipe(get("body.callee.callee"), combinatorName(context), isCombinator)),
  eq(get("body.arguments.length"), 1),
  not(eq(get("body.arguments.0.type"), "SpreadElement")),
  not(pipe(get("body"), isNestedCurriedCall(context))),
);

const reportSeparate = (context) => ({ body }) => context.report({
  node: body.arguments[0],
  messageId: "separate",
  data: { callee: context.sourceCode.getText(body.callee) },
});

const inspect = (context) => tap.if(
  or(inlineRequest(context), curriedStageCall(context)),
  reportSeparate(context),
);

const isTapIf = (context) => and(
  calls(context)("tap.if"),
  eq(get("arguments.length"), 2),
  not(eq(get("arguments.0.type"), "SpreadElement")),
);

const inspectTapIf = (context) => tap.if(
  and(inlineRequest(context), eq(get("body.arguments.0.type"), "ObjectExpression")),
  reportSeparate(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Separate nested calls, inline objects, arrays and literal arguments from function and method calls in pipeline stages, conditional branches and object callbacks" },
    schema: [],
    messages: {
      separate: "Build the argument first, then call {{callee}} in a separate stage.",
    },
  },
  create: (context) => ({
    'ObjectExpression > Property[kind="init"][method=false]': pipe(get("value"), inspect(context)),
    CallExpression: pipe(
      tap.if(isPipe(context), pipe(pipeStages, forEach(pipe(stageCallback(context), inspect(context))))),
      tap.if(isTapIf(context), pipe(get("arguments.1"), inspectTapIf(context))),
      visitBranches(context)(() => tap.if(not(failureBranch), pipe(stageCallback(context), inspect(context)))),
    ),
  }),
};
