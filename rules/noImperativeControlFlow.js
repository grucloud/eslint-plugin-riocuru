import { all, and, assign, callProp, forEach, get, identity, map, not, pipe, switchCase, tap } from "riocuru";
import { isFunctionType } from "./bindings.js";
import { isThrowOnly } from "./throwOnly.js";

const tryMessage = switchCase(
  not(get("finalizer")),
  "Avoid try/catch statements; use tryCatch instead.",
  get("handler"),
  "Avoid try/catch/finally statements; use tryCatch(attempt, recover, cleanup) instead.",
  "Avoid try/finally statements; use tryCatch(attempt, undefined, cleanup) instead.",
);

const report = (context) => (problem) => context.report(problem);

const reportControlFlow = (context) => (message) => (node) =>
  context.report({ node, message });

const isFunction = pipe(get("type"), isFunctionType);

// A function which only throws is a named failure, for switchCase or tap.if.
const isNamedFailure = and(
  pipe(get("parent"), isThrowOnly),
  pipe(get("parent.parent"), isFunction),
);

// The nodes between a yield and its generator
const nodesAroundYield = (context) => pipe(
  (node) => context.sourceCode.getAncestors(node),
  all({ ancestors: identity, generator: callProp("findLastIndex", isFunction) }),
  ({ ancestors, generator }) => ancestors.slice(generator + 1),
);

// A loop that yields produces a sequence, which no combinator can do lazily. A yield is visited before its loops end.
const loopListeners = ({ context, yielding }) => pipe(
  {
    ForStatement: "Avoid for loops; use map, filter, or reduce instead.",
    ForOfStatement: "Avoid for..of loops; use map or map.series instead.",
    WhileStatement: "Avoid while loops; model iteration as a pipeline.",
    DoWhileStatement: "Avoid do..while loops; model iteration as a pipeline.",
  },
  map.entries(([type, message]) => [
    `${type}:exit`,
    tap.if(not((node) => yielding.has(node)), reportControlFlow(context)(message)),
  ]),
  assign({
    YieldExpression: () => pipe(nodesAroundYield(context), forEach((node) => yielding.add(node))),
  }),
);

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow imperative control flow and async/await syntax; use riocuru combinators instead",
    },
    schema: [],
  },
  create: (context) => ({
    ...loopListeners({ context, yielding: new WeakSet() }),
    IfStatement: reportControlFlow(context)(
      "Avoid if statements; use switchCase or tap.if instead.",
    ),
    ForInStatement: reportControlFlow(context)(
      "Avoid for..in loops; use Object.entries with map or filter instead.",
    ),
    SwitchStatement: reportControlFlow(context)(
      "Avoid switch statements; use switchCase instead.",
    ),
    TryStatement: pipe(all({ node: identity, message: tryMessage }), report(context)),
    ThrowStatement: tap.if(not(isNamedFailure), reportControlFlow(context)(
      "Avoid throw statements; reject promises or use tryCatch, or move the throw into a function of its own.",
    )),
    AwaitExpression: reportControlFlow(context)(
      "Avoid await; return promises directly from pipeline stages.",
    ),
    "ArrowFunctionExpression[async=true]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
    "FunctionExpression[async=true][generator=false]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
    "FunctionDeclaration[async=true][generator=false]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
  }),
};
