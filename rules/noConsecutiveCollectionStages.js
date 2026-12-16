import { canCombine } from "./callbacks.js";
import { calls, isPipe } from "./bindings.js";
import rubico from "rubico";
import identity from "rubico/x/identity.js";

const { all, and, eq, forEach, get, or, pipe, switchCase, tap } = rubico;

const isUnaryStage = (context) => (name) =>
  and([
    eq(get("type"), "CallExpression"),
    calls(context)(name),
    eq(get("arguments.length"), 1),
    pipe([get("arguments.0"), canCombine(context)]),
  ]);

const isPipeArrayCall = (context) =>
  and([
    isPipe(context),
    or([
      and([eq(get("arguments.length"), 1), eq(get("arguments.0.type"), "ArrayExpression")]),
      and([eq(get("arguments.length"), 2), eq(get("arguments.1.type"), "ArrayExpression")]),
    ]),
  ]);

const isPair = (context) => (first, second) =>
  and([
    pipe([get("prev"), isUnaryStage(context)(first)]),
    pipe([get("next"), isUnaryStage(context)(second)]),
  ]);

const reportNext =
  (context) =>
  (message) =>
  ({ next }) =>
    context.report({
      node: next,
      message: `Only for pure unary callbacks independent of traversal order, combine consecutive ${message}`,
    });

const checkConsecutivePair = (context) => (stage, index, elements) =>
  pipe(stage, [
    all({ prev: identity, next: () => elements[index + 1] }),
    switchCase([
      isPair(context)("map", "map"),
      reportNext(context)("map(f), map(g) stages into map(pipe([f, g]))."),
      isPair(context)("filter", "filter"),
      reportNext(context)("filter(f), filter(g) stages into filter(and([f, g]))."),
      isPair(context)("map", "some"),
      reportNext(context)("map(f), some(g) stages into some(pipe([f, g]))."),
      isPair(context)("map", "every"),
      reportNext(context)("map(f), every(g) stages into every(pipe([f, g]))."),
      identity,
    ]),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Combine adjacent map/filter/some/every stages in pipe([...]) into single-pass pipelines",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipeArrayCall(context),
      pipe([
        switchCase([
          eq(get("arguments.length"), 1),
          get("arguments.0.elements"),
          get("arguments.1.elements"),
        ]),
        forEach(checkConsecutivePair(context)),
      ]),
    ),
  }),
};
