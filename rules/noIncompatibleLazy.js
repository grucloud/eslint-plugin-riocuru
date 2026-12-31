import { and, eq, get, isIn, not, or, pipe, switchCase, tap, when } from "riocuru";
import { asyncStage, isCall, lazyValue, stageOf, visitLazy } from "./lazyStages.js";

const readers = isIn(["size", "isEmpty", "last", "keys", "values", "sortKeys"]);
const factories = isIn([
  "append",
  "at",
  "filter.deep",
  "filterOut.deep",
  "get",
  "has",
  "includes",
  "join",
  "map.deep",
  "omit",
  "pick",
  "pluck.deep",
  "prepend",
  "slice",
  "sortKeys.deep",
  "sortKeys.with",
  "values.deep",
]);
const report =
  (context) =>
  (messageId) =>
  ({ node, name }) =>
    context.report({ node, messageId, data: { name } });

// not(isEmpty) reads the iterator as isEmpty does
const negated = (context) =>
  when(
    and(eq(get("name"), "not"), pipe(get("node"), isCall)),
    pipe(get("node.arguments.0"), stageOf(context), (stage) => negated(context)(stage)),
  );

const inspect = (context) =>
  pipe(
    negated(context),
    switchCase(
      asyncStage(context),
      report(context)("async"),
      or(
        and(not(pipe(get("node"), isCall)), pipe(get("name"), readers)),
        and(pipe(get("node"), isCall), pipe(get("name"), factories)),
      ),
      report(context)("reader"),
      undefined,
    ),
  );

// In isIn(collection) the collection is bound first. In includes(item) it arrives last.
const direct = (context) =>
  tap.if(
    pipe(get("arguments.0"), lazyValue(context)),
    pipe(
      get("callee"),
      stageOf(context),
      negated(context),
      switchCase(
        and(not(pipe(get("node"), isCall)), or(pipe(get("name"), readers), eq(get("name"), "isIn"))),
        report(context)("reader"),
        pipe(get("node"), isCall),
        inspect(context),
        undefined,
      ),
    ),
  );

export default {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "Reject asynchronous lazy transformations and incompatible iterator consumers" },
    messages: {
      async: "{{name}} cannot await a lazy callback. Use an eager transformation or a synchronous callback.",
      reader: "{{name}} cannot read a lazy iterator. Materialize finite input with Array.from first.",
    },
  },
  create: (context) => ({ CallExpression: pipe(visitLazy({ context, inspect }), direct(context)) }),
};
