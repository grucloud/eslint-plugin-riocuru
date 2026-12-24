import { reportTo } from "./report.js";
import { all, and, eq, forEach, get, isString, not, or, pipe, switchCase, tap, when } from "riocuru";
import { calls, combinatorName, isPipe, pipeStages } from "./bindings.js";
import {
  collectionPath, comparesZero, countSelector, lengthComparison, lengthGet, lengthNegation, nestedLengthGet, pipelineComparison,
} from "./countSelectors.js";

const count = (context) => or(
  pipe(combinatorName(context), eq("size")),
  lengthGet(context),
  and(eq(get("type"), "ArrowFunctionExpression"), countSelector),
);

const NESTED_MESSAGES = { empty: "emptyPath", nonempty: "nonemptyPath" };

// get("a.length") compared with 0: the message names the path of the collection, get("a")
const reportNested = ({ context, selector, kind }) => pipe(
  selector,
  collectionPath(context),
  (path) => ({ node: selector.parent, messageId: NESTED_MESSAGES[kind], data: { path } }),
  reportTo(context),
);

const reportNestedStage = (context) => (selector) => pipe(
  selector,
  pipelineComparison(context),
  when(isString, pipe((kind) => ({ context, selector, kind }), reportNested)),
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
      emptyPath: "Use pipe(get({{path}}), isEmpty) to check for an empty collection.",
      nonemptyPath: "Use pipe(get({{path}}), not(isEmpty)) to check for a nonempty collection.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(pipeStages, forEach(switchCase(
        count(context), reportKind({ context, kindOf: pipelineComparison(context) }),
        nestedLengthGet(context), reportNestedStage(context),
        undefined,
      ))),
    ),
    "CallExpression[arguments.length=2]": switchCase(
      not(comparesZero(context)),
      undefined,
      pipe(get("arguments.0"), nestedLengthGet(context)),
      pipe(
        all({ context: () => context, selector: get("arguments.0"), kind: switchCase(calls(context)("eq"), "empty", "nonempty") }),
        reportNested,
      ),
      pipe(get("arguments.0"), count(context)),
      switchCase(
        calls(context)("eq"),
        pipe((node) => ({ node, messageId: "empty" }), reportTo(context)),
        pipe((node) => ({ node, messageId: "nonempty" }), reportTo(context)),
      ),
      undefined,
    ),
    BinaryExpression: reportKind({ context, kindOf: lengthComparison }),
    'UnaryExpression[operator="!"]': reportKind({ context, kindOf: lengthNegation }),
  }),
};
