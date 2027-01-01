import { and, not, or, pipe, tap } from "riocuru";
import { method } from "./collectionPatterns.js";
import { unaryStage } from "./collectionShortcuts.js";
import { counted, nativeCount, previousStage } from "./filteredCounts.js";
import { keepsTruthy, nativeFilterMap } from "./preferFilterMap.js";
import { reportWith } from "./report.js";

export const nativeCompact = (context) => and(
  method("filter"),
  keepsTruthy(context),
  not(nativeCount),
  not(nativeFilterMap(context)),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use compact to remove falsy values" },
    schema: [],
    messages: { prefer: "Use compact from riocuru to remove all falsy values." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(or(
      nativeCompact(context),
      and(
        unaryStage(context)("filter"),
        keepsTruthy(context),
        not(counted(context)),
        not(pipe(previousStage(context), unaryStage(context)("map"))),
      ),
    ), reportWith(context)({ messageId: "prefer" })),
  }),
};
