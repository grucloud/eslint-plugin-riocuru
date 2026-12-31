import { all, and, eq, forEach, get, isIn, not, or, pipe, slice, switchCase, tap } from "riocuru";
import { asyncStage, isCall, lazyMode, returnsAsyncGenerator, stageOf, visitLazy } from "./lazyStages.js";

const readers = isIn(["size", "isEmpty", "last", "keys", "values", "sortKeys", "isIn"]);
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
// These ones only read a synchronous iterator: Array.from gives an empty array for an async one
const syncReaders = isIn(["Array.from", "uniq"]);

const report =
  (context) =>
  (messageId) =>
  ({ node, name }) =>
    context.report({ node, messageId, data: { name } });

// tap.if passes the same iterator to both the predicate and the effect.
const inspectCallbacks = (context) =>
  ({ state, node, name }) =>
    pipe(
      node,
      get("arguments"),
      slice(0, pipe(name, switchCase(eq("tap.if"), 2, 1))),
      forEach(pipe(stageOf(context), (stage) => ({ state, ...stage }), inspect(context))),
    );

const isAsync = eq(get("state.mode"), "lazyAsync");

const needsCollection = switchCase(
  pipe(get("node"), isCall),
  pipe(get("name"), factories),
  pipe(get("name"), readers),
);

const inspect = (context) =>
  switchCase(
    and(pipe(get("name"), isIn(["not", "tap", "tap.if"])), pipe(get("node"), isCall)),
    inspectCallbacks(context),
    and(not(isAsync), asyncStage(context)),
    report(context)("async"),
    and(
      not(isAsync),
      eq(get("name"), "flatMap"),
      pipe(get("node.arguments.0"), returnsAsyncGenerator(context)),
    ),
    report(context)("generator"),
    and(isAsync, eq(get("name"), "lazy")),
    report(context)("mixed"),
    and(isAsync, or(needsCollection, and(not(pipe(get("node"), isCall)), pipe(get("name"), syncReaders)))),
    report(context)("asyncReader"),
    needsCollection,
    report(context)("reader"),
    undefined,
  );

// Bare isIn receives the collection. isIn(list) already has one.
const direct = (context) =>
  tap.if(
    pipe(get("arguments.0"), lazyMode(context)),
    pipe(
      all({
        state: all({ mode: pipe(get("arguments.0"), lazyMode(context)) }),
        stage: pipe(get("callee"), stageOf(context)),
      }),
      ({ state, stage }) => ({ state, ...stage }),
      inspect(context),
    ),
  );

export default {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "Reject asynchronous lazy transformations and incompatible iterator consumers" },
    messages: {
      async:
        "{{name}} cannot await a lazy callback. Use lazyAsync, an eager transformation or a synchronous callback.",
      asyncReader:
        "{{name}} cannot read a lazy async iterator. Materialize finite input with Array.fromAsync first.",
      generator:
        "After lazy, {{name}} adds the async generator as one item, not what it yields. Use lazyAsync.",
      mixed: "lazy needs a synchronous source, and lazyAsync gives an async iterator. Keep only lazyAsync.",
      reader: "{{name}} cannot read a lazy iterator. Materialize finite input with Array.from first.",
    },
  },
  create: (context) => ({ CallExpression: pipe(visitLazy({ context, inspect }), direct(context)) }),
};
