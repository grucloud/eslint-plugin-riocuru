import { reportTo } from "./report.js";
import { and, eq, every, first, forEach, get, last, not, pipe, tap, isNotEmpty } from "riocuru";
import { adjacentPairs, calls, isPipe, pipeStages } from "./bindings.js";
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
  pipe(get("arguments.0.properties"), isNotEmpty),
  pipe(get("arguments.0.properties"), every(plainField)),
);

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
