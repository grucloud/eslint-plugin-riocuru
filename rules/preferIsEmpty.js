import { reportTo } from "./report.js";
import { and, eq, forEach, get, identity, isString, or, pipe, switchCase, tap, when } from "riocuru";
import { calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import { comparesZero, countSelector, lengthComparison, lengthGet, lengthNegation, pipelineComparison } from "./countSelectors.js";

const count = (context) => or(
  pipe(combinatorName(context), eq(identity, "size")),
  lengthGet(context),
  and(eq(get("type"), "ArrowFunctionExpression"), countSelector),
);

const reportKind = ({ context, kindOf }) => (node) =>
  pipe(node, kindOf, when(isString, pipe((messageId) => ({ node, messageId }), reportTo(context))));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer isEmpty and not(isEmpty) for direct and piped emptiness checks" },
    schema: [],
    messages: {
      empty: "Use isEmpty from riocuru to check for an empty collection.",
      nonempty: "Use not(isEmpty) with isEmpty from riocuru to check for a nonempty collection.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(pipeStages, forEach(tap.if(count(context), reportKind({ context, kindOf: pipelineComparison(context) })))),
    ),
    "CallExpression[arguments.length=2]": tap.if(
      and(comparesZero(context), pipe(get("arguments.0"), count(context))),
      switchCase(
        calls(context)("eq"),
        pipe((node) => ({ node, messageId: "empty" }), reportTo(context)),
        pipe((node) => ({ node, messageId: "nonempty" }), reportTo(context)),
      ),
    ),
    BinaryExpression: reportKind({ context, kindOf: lengthComparison }),
    'UnaryExpression[operator="!"]': reportKind({ context, kindOf: lengthNegation }),
  }),
};
