import { all, and, eq, every, get, gt, identity, isIn, not, or, pipe, switchCase, tap, when } from "riocuru";
import { combinatorName } from "./bindings.js";
import { initializerReadsCollection, isCall, lazyMode, lazyModes, readsCollection, resolve, sparseArray, terminal, visitLazy } from "./lazyStages.js";
import { reportTo } from "./report.js";

const direct = and(eq(get("state.count"), 0), not(get("state.keep")));
const isSync = eq(get("state.mode"), "lazy");
const materializer = switchCase(eq("lazy"), "Array.from", "Array.fromAsync");
const materializes = and(
  not(pipe(get("node"), isCall)),
  eq(get("name"), pipe(get("state.mode"), materializer)),
);

// Lazy reads the items of a generator one by one, without keeping them all
const isGenerator = (context) =>
  pipe(
    resolve(context),
    when(isCall, pipe(get("callee"), resolve(context))),
    get("generator"),
  );

// Array.fromAsync stops observing an array at the first rejection. Keep
// lazyAsync if later entries might be promises, or the source a bare iterator.
const literalArray = and(
  eq(get("type"), "ArrayExpression"),
  pipe(get("elements"), every(eq(get("type"), "Literal"))),
);

// A const binding does not prevent later mutations of the array.
const knownIterable = (context) => (mode) =>
  or(
    and(eq(mode, "lazy"), pipe(resolve(context), eq(get("type"), "ArrayExpression"))),
    literalArray,
    pipe(resolve(context), and(isCall, isGenerator(context))),
  );

const typedSource = isIn(["ObjectExpression", "Literal", "TemplateLiteral", "NewExpression"]);

const readsEverything = (context) =>
  or(materializes, and(
    eq(get("name"), "reduce"),
    not(readsCollection(context)(3)),
    not(initializerReadsCollection(context)),
  ));

// Eager stages give the same items, and are faster when all of them are read
const transformsEverything = (context) =>
  and(
    // lazyAsync also runs the callbacks one by one
    isSync,
    gt(get("state.count"), 0),
    not(get("state.keep")),
    not(get("state.unsafe")),
    readsEverything(context),
    pipe(
      get("state.source"),
      not(or(isGenerator(context), pipe(resolve(context), or(sparseArray, pipe(get("type"), typedSource))))),
    ),
  );

const inspect = (context) =>
  switchCase(
    eq(get("name"), get("state.mode")),
    pipe(({ node, name }) => ({ node, messageId: "duplicate", data: { name } }), reportTo(context)),
    and(
      // The promises of an array are not awaited without lazyAsync
      isSync,
      direct,
      terminal,
      not(readsCollection(context)(2)),
      pipe(get("state.source"), resolve(context), eq(get("type"), "ArrayExpression")),
    ),
    pipe(
      ({ state, name }) => ({ node: state.origin, messageId: "search", data: { name } }),
      reportTo(context),
    ),
    and(get("state.explicit"), or(
      and(direct, materializes, ({ state }) => knownIterable(context)(state.mode)(state.source)),
      transformsEverything(context),
    )),
    pipe(
      ({ state }) => ({ node: state.origin, messageId: "unnecessary", data: { name: state.mode } }),
      reportTo(context),
    ),
    undefined,
  );

// lazy(lazy(rows)) and Array.from(lazy(rows)), without a pipe
const wrapped = (context) =>
  pipe(
    all({
      node: identity,
      name: pipe(get("callee"), combinatorName(context)),
      inner: get("arguments.0"),
      mode: pipe(get("arguments.0"), lazyMode(context)),
    }),
    switchCase(
      not(get("mode")),
      undefined,
      eq(get("name"), get("mode")),
      pipe(({ node, name }) => ({ node, messageId: "duplicate", data: { name } }), reportTo(context)),
      and(
        eq(get("name"), pipe(get("mode"), materializer)),
        eq(get("node.arguments.length"), 1),
        pipe(get("inner"), isCall),
        pipe(get("inner.callee"), combinatorName(context), lazyModes),
        ({ mode, inner }) => knownIterable(context)(mode)(inner.arguments[0]),
      ),
      pipe(
        ({ inner, mode }) => ({ node: inner, messageId: "unnecessary", data: { name: mode } }),
        reportTo(context),
      ),
      undefined,
    ),
  );

export default {
  meta: {
    type: "suggestion",
    schema: [],
    docs: { description: "Avoid lazy when it is repeated, when every item is read, or directly before a search in an array" },
    messages: {
      search: "{{name}} already stops early on an array, so lazy only adds a cost. Consider removing it.",
      duplicate: "This iterator is already lazy. Remove the repeated {{name}} stage.",
      unnecessary:
        "Every item is read, so {{name}} only adds a cost. Consider removing it if the eager operation preserves the same result and callback behavior.",
    },
  },
  create: (context) => ({
    CallExpression: pipe(
      visitLazy({ context, inspect }),
      wrapped(context),
    ),
  }),
};
