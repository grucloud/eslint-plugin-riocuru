import { all, get, identity, not, pipe, switchCase } from "riocuru";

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
    IfStatement: reportControlFlow(context)(
      "Avoid if statements; use switchCase or tap.if instead.",
    ),
    ForStatement: reportControlFlow(context)(
      "Avoid for loops; use map, filter, or reduce instead.",
    ),
    ForInStatement: reportControlFlow(context)(
      "Avoid for..in loops; use Object.entries with map or filter instead.",
    ),
    ForOfStatement: reportControlFlow(context)(
      "Avoid for..of loops; use map or map.series instead.",
    ),
    WhileStatement: reportControlFlow(context)(
      "Avoid while loops; model iteration as a pipeline.",
    ),
    DoWhileStatement: reportControlFlow(context)(
      "Avoid do..while loops; model iteration as a pipeline.",
    ),
    SwitchStatement: reportControlFlow(context)(
      "Avoid switch statements; use switchCase instead.",
    ),
    TryStatement: pipe(all({ node: identity, message: tryMessage }), report(context)),
    ThrowStatement: reportControlFlow(context)(
      "Avoid throw statements; reject promises or use tryCatch.",
    ),
    AwaitExpression: reportControlFlow(context)(
      "Avoid await; return promises directly from pipeline stages.",
    ),
    "ArrowFunctionExpression[async=true]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
    "FunctionExpression[async=true]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
    "FunctionDeclaration[async=true]": reportControlFlow(context)(
      "Avoid async functions; let pipe sequence returned promises.",
    ),
  }),
};
