import { all, and, assign, eq, filter, get, gt, identity, isIn, lt, map, not, or, pipe, pluck, reduce, some, switchCase, tap, when } from "riocuru";
import { combinatorName, declaredValue, isComposition, isEagerPipe, isPipe, pipeStages } from "./bindings.js";

const transforms = isIn(["map", "map.call", "filter", "filterOut", "flatMap", "pluck"]);
const searches = isIn(["find", "some", "every"]);
export const isCall = eq(get("type"), "CallExpression");
export const unary = eq(get("arguments.length"), 1);

export const stageOf = (context) =>
  all({
    node: identity,
    name: pipe(switchCase(isCall, get("callee"), identity), combinatorName(context)),
  });

// Array iterators yield undefined for holes that eager filters skip.
export const sparseArray = and(
  eq(get("type"), "ArrayExpression"),
  pipe(get("elements"), some(eq(null))),
);

export const transformation = pipe(get("name"), transforms);
export const terminal = or(
  and(eq(get("name"), "first"), not(pipe(get("node"), isCall))),
  and(pipe(get("name"), searches), pipe(get("node"), and(isCall, unary))),
);

export const resolve = (context) =>
  switchCase(eq(get("type"), "Identifier"), declaredValue(context), identity);
const asyncCalls = isIn([
  "Promise.resolve",
  "Promise.reject",
  "Promise.all",
  "Promise.allSettled",
  "Promise.any",
  "Promise.race",
  "fetch",
]);

// Not .catch(...), which the schema libraries also have
const chainsPromise = and(isCall, pipe(get("callee.property.name"), isIn(["then", "finally"])));

const isAsync = and(get("async"), not(get("generator")));

const returnsPromise = (context) =>
  or(
    and(isCall, pipe(get("callee"), resolve(context), isAsync)),
    pipe(get("callee"), combinatorName(context), asyncCalls),
    eq(get("callee.name"), "Promise"),
    chainsPromise,
  );

// The value of a concise arrow, and the ones returned directly by a block
const returnedValues = switchCase(
  eq(get("body.type"), "BlockStatement"),
  pipe(get("body.body"), filter(eq(get("type"), "ReturnStatement")), pluck("argument")),
  pipe(get("body"), (body) => [body]),
);

// scan and scan(table), for async function* scan() {}
export const isAsyncGenerator = (context) =>
  pipe(
    resolve(context),
    when(isCall, pipe(get("callee"), resolve(context))),
    and(get("async"), get("generator")),
  );

// scan and (table) => scan(table)
export const returnsAsyncGenerator = (context) =>
  or(
    isAsyncGenerator(context),
    pipe(resolve(context), returnedValues, some(and(isCall, isAsyncGenerator(context)))),
  );

export const asyncCallback = (context) =>
  or(
    pipe(combinatorName(context), asyncCalls),
    pipe(
      resolve(context),
      or(
        isAsync,
        pipe(returnedValues, some(returnsPromise(context))),
      ),
    ),
  );

// The mode of a lazy iterator is the name of the function which gives it
export const lazyModes = isIn(["lazy", "lazyAsync"]);

const lazyCall = (context) =>
  pipe(
    resolve(context),
    switchCase(
      isCall,
      pipe(get("callee"), combinatorName(context), switchCase(lazyModes, identity, undefined)),
      undefined,
    ),
  );

// Follow earlier initializers only, including a composed pipe used as a callee.
const earlierValue = (context) =>
  pipe(
    all({ node: identity, value: resolve(context) }),
    switchCase(
      and(get("value"), ({ node, value }) => or(eq(value, node), lt(value.range[1], node.range[0]))()),
      get("value"),
      undefined,
    ),
  );

// A composed pipe is a function until it is invoked.
const lazyPipe = ({ context, asStage = false }) =>
  pipe(
    earlierValue(context),
    switchCase(
      // pipe(rows, transform, size) invokes transform just as transform(rows) does.
      or(isEagerPipe(context), and(() => asStage, isPipe(context), isComposition(context))),
      identity,
      isCall,
      pipe(
        get("callee"),
        earlierValue(context),
        switchCase(and(isPipe(context), isComposition(context)), identity, undefined),
      ),
      undefined,
    ),
    switchCase(
      identity,
      pipe(
        pipeStages,
        map(stageOf(context)),
        reduce((state, stage) => advance(context)({ state, ...stage }), {}),
        get("mode"),
      ),
      undefined,
    ),
  );

// "lazy", "lazyAsync", or undefined for another value
export const lazyMode = (context) =>
  switchCase(lazyCall(context), lazyCall(context), lazyPipe({ context }));

export const isLazyStage = (context) =>
  or(lazyCall(context), lazyPipe({ context, asStage: true }));

export const asyncStage = (context) =>
  and(transformation, not(eq(get("name"), "pluck")), pipe(get("node.arguments.0"), asyncCallback(context)));

// The callback of a stage which has the parameter of the collection: it is not the same one without lazy
export const readsCollection = (context) => (params) =>
  pipe(get("node.arguments.0"), resolve(context), gt(get("params.length"), params));

const startsLazy = (context) =>
  switchCase(pipe(get("name"), lazyModes), get("name"), pipe(get("node"), lazyCall(context)));
const preserves = pipe(get("name"), isIn(["take", "drop", "tap", "tap.if", "identity"]));

const hasUnsafeCallback = (context) => or(asyncStage(context), readsCollection(context)(2));

// Keep the originating lazy stage until an unknown stage or a consumer changes the value.
// A tap or a sequence helper preserves laziness but makes removal unsafe.
// Resolve a nested pipe once: each more time doubles the cost of every level of a chain.
const advance = (context) =>
  pipe(
    assign({ started: startsLazy(context) }),
    assign({
      piped: switchCase(get("started"), undefined, pipe(get("node"), lazyPipe({ context, asStage: true }))),
    }),
    nextState(context),
  );

const nextState = (context) =>
  switchCase(
    get("started"),
    all({
      origin: get("node"),
      mode: get("started"),
      explicit: pipe(get("name"), lazyModes),
      source: ({ state, node }) => node.arguments?.[0] ?? state.previous,
      count: () => 0,
    }),
    get("piped"),
    all({
      origin: get("node"),
      mode: get("piped"),
      count: () => 0,
      keep: () => true,
    }),
    and(get("state.origin"), transformation),
    (stage) => ({
      ...stage.state,
      count: stage.state.count + 1,
      unsafe: pipe(stage, or(get("state.unsafe"), hasUnsafeCallback(context))),
    }),
    and(get("state.origin"), preserves),
    ({ state }) => ({ ...state, keep: true }),
    ({ node }) => ({ previous: node }),
  );

export const visitLazy = ({ context, inspect }) =>
  tap.if(
    isPipe(context),
    pipe(
      pipeStages,
      map(stageOf(context)),
      reduce(
        pipe(
          (...[state, stage]) => ({ state, ...stage }),
          tap.if(get("state.origin"), inspect(context)),
          advance(context),
        ),
        {},
      ),
    ),
  );
