import {
  and,
  callProp,
  eq,
  first,
  forEach,
  get,
  gte,
  isEmpty,
  isIn,
  lte,
  map,
  not,
  or,
  pipe,
  size,
  tap,
} from "riocuru";
import { calls, isFunctionType, isPipe, pipeStages } from "./bindings.js";
import { reportWith } from "./report.js";

const isOneOrTwo = and(gte(size, 1), lte(size, 2));

const nonComputedMember = (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  not(get("callee.optional")),
  eq(get("callee.property.type"), "Identifier"),
  pipe(get("callee.property.name"), name),
);

export const nativeReduceRight = and(
  nonComputedMember(eq("reduceRight")),
  pipe(get("arguments"), isOneOrTwo),
);

const usesIndex = and(
  pipe(get("type"), isFunctionType),
  gte(get("params.length"), 3),
);

const reversedCall = and(
  nonComputedMember(isIn(["reverse", "toReversed"])),
  pipe(get("arguments"), isEmpty),
);

const reversedReduce = and(
  nonComputedMember(eq("reduce")),
  pipe(get("arguments"), isOneOrTwo),
  not(pipe(get("arguments.0"), usesIndex)),
  pipe(get("callee.object"), reversedCall),
);

const reverseStage = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("callProp"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "Literal"),
  pipe(get("arguments.0.value"), isIn(["reverse", "toReversed"])),
);

const reduceStage = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("reduce"),
  pipe(get("arguments"), isOneOrTwo),
  not(pipe(get("arguments.0"), usesIndex)),
);

const adjacentPairs = (stages) => pipe(
  stages,
  callProp("slice", 1),
  map((stage, index) => [pipe(stages, callProp("at", index)), stage]),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer reduceRight from riocuru over .reduceRight(...) and reversing before reduce",
    },
    schema: [],
    messages: {
      method: "Use reduceRight(...) from riocuru instead of .reduceRight(...).",
      reversed: "Use reduceRight(...) from riocuru instead of reversing before reduce.",
    },
  },
  create: (context) => ({
    CallExpression: pipe(
      tap.if(nativeReduceRight, reportWith(context)({ messageId: "method" })),
      tap.if(reversedReduce, reportWith(context)({ messageId: "reversed" })),
      tap.if(isPipe(context), pipe(
        pipeStages,
        adjacentPairs,
        forEach(tap.if(
          ([previous, stage]) => pipe(previous, and(reverseStage(context), () => reduceStage(context)(stage))),
          pipe(first, reportWith(context)({ messageId: "reversed" })),
        )),
      )),
    ),
  }),
};
