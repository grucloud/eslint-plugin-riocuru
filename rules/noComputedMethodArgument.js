import { reportTo } from "./report.js";
import { and, eq, forEach, get, pipe, tap } from "riocuru";
import { isComputedArgument } from "./noComputedCallpropArgument.js";

// The arrow takes one named parameter, the receiver of the method it calls.
const hasOneNamedParam = and(eq(get("params.length"), 1), eq(get("params.0.type"), "Identifier"));

// (receiver) => receiver.method(...): the call made on the arrow's parameter
const isMethodCallOnParam = (arrow) =>
  and(
    eq(get("type"), "CallExpression"),
    eq(get("callee.type"), "MemberExpression"),
    eq(get("callee.computed"), false),
    eq(get("callee.object.type"), "Identifier"),
    eq(get("callee.object.name"), arrow.params[0].name),
  );

const reportArguments = (context) => (arrow) =>
  pipe(arrow,
    get("body"),
    tap.if(
      isMethodCallOnParam(arrow),
      pipe(
        get("arguments"),
        forEach(
          tap.if(isComputedArgument, pipe((node) => ({ node, messageId: "computed", data: { method: arrow.body.callee.property.name } }), reportTo(context)),
          ),
        ),
      ),
    ),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Compute a method argument in a pipeline stage, where it can be tapped" },
    schema: [],
    messages: {
      computed:
        "Compute this argument of {{method}} in a pipeline stage, gathered with all(...) when the receiver is needed too, so it can be tapped.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(hasOneNamedParam, reportArguments(context)),
  }),
};
