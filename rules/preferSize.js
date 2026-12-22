import { and, get, not, pipe, tap } from "riocuru";
import { comparesZero, countSelector, lengthGet, pipelineComparison } from "./countSelectors.js";

const outsideComparison = (context) => and(
  pipe(get("parent"), not(comparesZero(context))),
  not(pipelineComparison(context)),
);

const report = (context) => (node) => context.report({ node, messageId: "preferSize" });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru size for length selectors" },
    schema: [],
    messages: { preferSize: "Use size from riocuru to count the collection." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and(lengthGet(context), outsideComparison(context)),
      report(context),
    ),
    ArrowFunctionExpression: tap.if(and(countSelector, outsideComparison(context)), report(context)),
  }),
};
