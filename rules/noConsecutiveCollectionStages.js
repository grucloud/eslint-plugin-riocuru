import rubico from "rubico";
import identity from "rubico/x/identity.js";

const { and, eq, forEach, get, or, pipe, switchCase, tap } = rubico;

const isUnaryStage = (name) =>
  and([
    Boolean,
    eq(get("type"), "CallExpression"),
    eq(get("callee.type"), "Identifier"),
    eq(get("callee.name"), name),
    eq(get("arguments.length"), 1),
  ]);

const isMap = isUnaryStage("map");
const isFilter = isUnaryStage("filter");
const isSome = isUnaryStage("some");
const isEvery = isUnaryStage("every");

const isPipeArrayCall = and([
  eq(get("callee.type"), "Identifier"),
  eq(get("callee.name"), "pipe"),
  or([
    and([eq(get("arguments.length"), 1), eq(get("arguments.0.type"), "ArrayExpression")]),
    and([eq(get("arguments.length"), 2), eq(get("arguments.1.type"), "ArrayExpression")]),
  ]),
]);

const reportNext = (context) => (message) => ({ next }) =>
  context.report({ node: next, message });

const checkConsecutivePair = (context) => (stage, index, elements) =>
  pipe(
    { prev: stage, next: elements[index + 1] },
    [
      switchCase([
        and([pipe([get("prev"), isMap]), pipe([get("next"), isMap])]),
        reportNext(context)("Combine consecutive map(f), map(g) stages into map(pipe([f, g]))."),
        and([pipe([get("prev"), isFilter]), pipe([get("next"), isFilter])]),
        reportNext(context)(
          "Combine consecutive filter(f), filter(g) stages into filter(and([f, g])).",
        ),
        and([pipe([get("prev"), isMap]), pipe([get("next"), isSome])]),
        reportNext(context)(
          "Combine consecutive map(f), some(g) stages into some(pipe([f, g])).",
        ),
        and([pipe([get("prev"), isMap]), pipe([get("next"), isEvery])]),
        reportNext(context)(
          "Combine consecutive map(f), every(g) stages into every(pipe([f, g])).",
        ),
        identity,
      ]),
    ],
  );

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
      isPipeArrayCall,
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
