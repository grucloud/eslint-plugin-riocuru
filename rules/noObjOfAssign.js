import { reportTo } from "./report.js";
import { and, callProp, eq, every, first, forEach, get, isEmpty, last, map, not, pipe, tap } from "riocuru";
import { calls, isPipe, pipeStages } from "./bindings.js";
import { plainField } from "./objectFields.js";

const objOfStage = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("objOf"),
  eq(get("arguments.length"), 1),
  not(eq(get("arguments.0.type"), "SpreadElement")),
);

const assignStage = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("assign"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  pipe(get("arguments.0.properties"), not(isEmpty)),
  pipe(get("arguments.0.properties"), every(plainField)),
);

const adjacentPairs = (stages) =>
  pipe(stages, callProp("slice", 1), map((stage, index) => [pipe(stages, callProp("at", index)), stage]));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer all({...}) over objOf(...) followed by assign({...})" },
    schema: [],
    messages: {
      noObjOfAssign: "Use all({ ... }) from riocuru instead of objOf(...) followed by assign({...}).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(pipe(first, objOfStage(context)), pipe(last, assignStage(context))),
        pipe(([previous]) => ({ node: previous, messageId: "noObjOfAssign" }), reportTo(context)),
      )),
    )),
  }),
};
