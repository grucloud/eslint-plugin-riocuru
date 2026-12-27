import { buildsValue, canCombine, usesItemAndIndex } from "./callbacks.js";
import { calls, isPipe, pipeStages } from "./bindings.js";
import { and, eq, forEach, get, identity, or, pipe, switchCase, tap } from "riocuru";

const isStageOf = ({ context, name, callback }) =>
  and(
    eq(get("type"), "CallExpression"),
    calls(context)(name),
    eq(get("arguments.length"), 1),
    pipe(get("arguments.0"), callback),
  );

const isUnaryStage = (context) => (name) =>
  isStageOf({ context, name, callback: canCombine(context) });

const isPair = (context) => ({ first, second }) =>
  and(
    pipe(get("prev"), isUnaryStage(context)(first)),
    pipe(get("next"), isUnaryStage(context)(second)),
  );

// The callback of flatMap can do anything: that of map has no effect, and runs just before it.
const isMapFlatMap = (context) =>
  and(
    pipe(get("prev"), isStageOf({ context, name: "map", callback: buildsValue(context) })),
    pipe(get("next"), isStageOf({ context, name: "flatMap", callback: or(usesItemAndIndex, canCombine(context)) })),
  );

const reportFlatMap =
  (context) =>
  ({ next }) =>
    context.report({
      node: next,
      message: "Combine consecutive map(f), flatMap(g) stages into flatMap(pipe(f, g)), or flatMap((x, i) => pipe(x, f, …)) when g uses the index.",
    });

const reportNext =
  (context) =>
  (message) =>
  ({ next }) =>
    context.report({
      node: next,
      message: `Only for pure unary callbacks independent of traversal order, combine consecutive ${message}`,
    });

const checkConsecutivePair = (context) =>
  switchCase(
    isPair(context)({ first: "map", second: "map" }),
    reportNext(context)("map(f), map(g) stages into map(pipe(f, g))."),
    isPair(context)({ first: "filter", second: "filter" }),
    reportNext(context)("filter(f), filter(g) stages into filter(and(f, g))."),
    isPair(context)({ first: "map", second: "some" }),
    reportNext(context)("map(f), some(g) stages into some(pipe(f, g))."),
    isPair(context)({ first: "map", second: "every" }),
    reportNext(context)("map(f), every(g) stages into every(pipe(f, g))."),
    isMapFlatMap(context),
    reportFlatMap(context),
    identity,
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Combine adjacent map/filter/flatMap/some/every stages in pipe(...) into single-pass pipelines",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(
        pipeStages,
        forEach((stage, index, elements) => checkConsecutivePair(context)({ prev: stage, next: elements[index + 1] })),
      ),
    ),
  }),
};
