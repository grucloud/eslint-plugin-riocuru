import { and, eq, get, not, pipe, some, switchCase, when } from "riocuru";
import { calls, declaredValue, isPipe, pipeStages } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";

// filter tests its items together, count and some one after the other: an async predicate keeps filter.
const asyncPredicate = (context) => pipe(
  get("arguments.0"),
  when(eq(get("type"), "Identifier"), declaredValue(context)),
  get("async"),
);

// filter(predicate), a stage of riocuru
export const filterStage = (context) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  oneArgument,
  calls(context)("filter"),
  not(asyncPredicate(context)),
);

// The stage before this one in its pipe, if any
const previousStage = (context) => (node) => pipe(
  node,
  get("parent"),
  when(eq(get("type"), "ArrayExpression"), get("parent")),
  switchCase(
    isPipe(context),
    pipe(
      pipeStages,
      (stages) => stages[stages.indexOf(node) - 1],
    ),
    undefined,
  ),
);

export const followsFilter = (context) => pipe(previousStage(context), filterStage(context));

// The filter call of items.filter(predicate).length
export const nativeCount = and(
  method("filter"),
  oneArgument,
  eq(get("parent.type"), "MemberExpression"),
  eq(get("parent.computed"), false),
  eq(get("parent.optional"), false),
  eq(get("parent.property.name"), "length"),
);

// Whether xs.length === 0, !xs.length or !!xs.length reads the length of a filter
export const testsNativeCount = pipe(
  (node) => [node.left, node.right, node.argument, node.argument?.argument],
  some(pipe(get("object"), nativeCount)),
);
