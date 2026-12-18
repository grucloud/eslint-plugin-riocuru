import rubico from "rubico";
import { isPipeFunction, isPipe, stageArray } from "./bindings.js";

const { and, eq, every, get, gt, not, or, pipe, tap } = rubico;

const explicitStages = and([
  gt(get("elements.length"), 0),
  pipe(get("elements"), every(and([Boolean, not(eq(get("type"), "SpreadElement"))]))),
]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer variadic riocuru pipe stages over a literal stage array" },
    schema: [],
    messages: { variadic: "Pass the stages directly to pipe without the surrounding array." },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        isPipe(context),
        pipe(stageArray, explicitStages),
        or([
          eq(get("arguments.length"), 1),
          and([
            eq(get("arguments.length"), 2),
            not(eq(get("arguments.0.type"), "SpreadElement")),
            not(pipe(get("arguments.0"), isPipeFunction(context))),
          ]),
        ]),
      ]),
      (node) => context.report({ node: stageArray(node), messageId: "variadic" }),
    ),
  }),
};
