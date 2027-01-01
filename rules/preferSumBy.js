import { and, eq, first, forEach, last, not, or, pipe, tap } from "riocuru";
import { adjacentPairs, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { unaryStage } from "./collectionShortcuts.js";
import { asyncPredicate } from "./filteredCounts.js";
import { reportWith } from "./report.js";

const selects = (context) => or(
  unaryStage(context)("pluck"),
  and(unaryStage(context)("map"), not(asyncPredicate(context))),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Select and sum numbers in one pass" },
    schema: [],
    messages: { prefer: "For an array of numeric results, use sumBy(selector) or sumBy(get(path)) from riocuru. Async selectors run sequentially." },
  },
  create: (context) => ({
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(pipe(first, selects(context)), pipe(last, combinatorName(context), eq("sum"))),
        pipe(first, reportWith(context)({ messageId: "prefer" })),
      )),
    )),
  }),
};
