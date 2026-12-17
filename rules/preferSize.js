import rubico from "rubico";
import { comparesZero, countSelector, lengthGet } from "./countSelectors.js";

const { and, get, not, pipe, tap } = rubico;

const outsideComparison = (context) => pipe([get("parent"), not(comparesZero(context))]);

const report = (context) => (node) => context.report({ node, messageId: "preferSize" });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico size for length selectors" },
    schema: [],
    messages: { preferSize: "Use size from rubico/x/size.js to count the collection." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and([lengthGet(context), outsideComparison(context)]),
      report(context),
    ),
    ArrowFunctionExpression: tap.if(and([countSelector, outsideComparison(context)]), report(context)),
  }),
};
