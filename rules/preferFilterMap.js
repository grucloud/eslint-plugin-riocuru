import { and, eq, first, forEach, get, last, not, pipe, tap } from "riocuru";
import { adjacentPairs, calls, definition, isPipe, pipeStages } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";
import { reportTo } from "./report.js";

export const keepsTruthy = (context) => and(
  oneArgument,
  eq(get("arguments.0.type"), "Identifier"),
  eq(get("arguments.0.name"), "Boolean"),
  not(pipe(get("arguments.0"), definition(context))),
);

export const nativeFilterMap = (context) => and(
  method("filter"),
  keepsTruthy(context),
  pipe(get("callee.object"), and(method("map"), oneArgument)),
);

const stage = (context) => (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  oneArgument,
  calls(context)(name),
);

const report = (context) => pipe(
  (node) => ({
    node,
    messageId: "prefer",
    data: { mapper: context.sourceCode.getText(node.arguments[0]) },
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use filterMap to keep truthy mapped results" },
    schema: [],
    messages: { prefer: "Use filterMap({{mapper}}) from riocuru to keep truthy mapped results." },
  },
  create: (context) => ({
    CallExpression: tap.if(nativeFilterMap(context), pipe(get("callee.object"), report(context))),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(
          pipe(first, stage(context)("map")),
          pipe(last, and(stage(context)("filter"), keepsTruthy(context))),
        ),
        pipe(first, report(context)),
      )),
    )),
  }),
};
