import { all, and, assign, eq, filter, first, get, gt, identity, isIn, last, lt, map, not, or, pick, pipe, pluck, reduce, some, switchCase, tap, when, isNotEmpty } from "riocuru";
import { combinatorName, declaredValue, isComposition, isEagerPipe, isFunctionType, isPipe, isPipeFunction, pipeStages } from "./bindings.js";

const transforms = isIn(["map", "map.call", "filter", "filterOut", "difference", "intersection", "compact", "flatMap", "pluck"]);
const searches = isIn(["find", "some", "none", "every"]);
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

const composed = (context) => and(isPipe(context), isComposition(context));

// The mode after the stages of a pipe, for an input with this mode
const modeAfter = (context) => ({ mode, value }) =>
  pipe(
    value,
    pipeStages,
    map(stageOf(context)),
    reduce((state, stage) => advance(context)({ state, ...stage }), { origin: mode, mode }),
    get("mode"),
  );

// The result only depends on the pipe and on the mode of its input. Without this cache, each level of
// const f1 = pipe(f0, f0) doubles the work. The nodes belong to one file: they are released with it.
const results = { eager: new WeakMap(), lazy: new WeakMap(), lazyAsync: new WeakMap() };
const cached = (compute) =>
  pipe(
    assign({ cache: ({ mode }) => results[mode ?? "eager"] }),
    tap.if(
      not(({ cache, value }) => cache.has(value)),
      (input) => input.cache.set(input.value, compute(input)),
    ),
    ({ cache, value }) => cache.get(value),
  );

const invoked = (context) => pipe(get("value.callee"), earlierValue(context));

// The mode of the argument of a call. The arrow delays this recursion until there is a call.
const inputMode = (context) => pipe(get("value.arguments.0"), (input) => lazyMode(context)(input));

// A composed pipe is a function until it is invoked: pipe(rows, transform) does it as transform(rows) does.
const lazyStage = (context) =>
  pipe(
    all({ value: pipe(get("node"), earlierValue(context)), mode: get("mode"), asStage: get("asStage") }),
    switchCase(
      and(get("asStage"), pipe(get("value"), composed(context))),
      cached(modeAfter(context)),
      pipe(get("value"), isEagerPipe(context)),
      pipe(pick(["value"]), cached(modeAfter(context))),
      and(pipe(get("value"), isCall), pipe(invoked(context), composed(context))),
      pipe(all({ value: invoked(context), mode: inputMode(context) }), cached(modeAfter(context))),
      undefined,
    ),
  );

// "lazy", "lazyAsync", or undefined for another value
export const lazyMode = (context) =>
  switchCase(lazyCall(context), lazyCall(context), pipe(all({ node: identity }), lazyStage(context)));

export const isLazyStage = (context) =>
  or(lazyCall(context), pipe(all({ node: identity, asStage: () => true }), lazyStage(context)));

export const asyncStage = (context) =>
  and(transformation, not(eq(get("name"), "pluck")), pipe(get("node.arguments.0"), asyncCallback(context)));

// function () { return arguments[2]; }: an arrow has no arguments of its own
const usesArguments = (context) =>
  and(
    pipe(get("type"), isIn(["FunctionDeclaration", "FunctionExpression"])),
    pipe(
      (node) => context.sourceCode.getScope(node),
      ({ set }) => set.get("arguments"),
      get("references"),
      isNotEmpty,
    ),
  );

// Whether a function can read an argument after the first ones: (x, i, source), (x, ...args) or arguments
export const readsAfter = ({ context, params }) =>
  pipe(
    resolve(context),
    or(
      gt(get("params.length"), params),
      pipe(get("params"), last, eq(get("type"), "RestElement")),
      usesArguments(context),
      // The first function of a composed pipe receives all the arguments
      and(
        composed(context),
        pipe(pipeStages, first, earlierValue(context), (stage) => readsAfter({ context, params })(stage)),
      ),
    ),
  );

// The callback of a stage which has the parameter of the collection: it is not the same one without lazy
export const readsCollection = (context) => (params) =>
  pipe(get("node.arguments.0"), readsAfter({ context, params }));

// reduce(add, (source) => source.length) and reduce(add, size): the initializer receives the collection
export const initializerReadsCollection = (context) =>
  pipe(
    get("node.arguments.1"),
    switchCase(
      pipe(resolve(context), get("type"), isFunctionType),
      readsAfter({ context, params: 0 }),
      isPipeFunction(context),
    ),
  );

const startsLazy = (context) =>
  switchCase(pipe(get("name"), lazyModes), get("name"), pipe(get("node"), lazyCall(context)));
const preserves = pipe(get("name"), isIn(["take", "drop", "tap", "tap.if", "identity"]));

const hasUnsafeCallback = (context) => or(asyncStage(context), readsCollection(context)(2));

// Keep the originating lazy stage until an unknown stage or a consumer changes the value.
// A tap or a sequence helper preserves laziness but makes removal unsafe.
const advance = (context) =>
  pipe(
    assign({ started: startsLazy(context) }),
    assign({
      piped: switchCase(
        get("started"),
        undefined,
        pipe(all({ node: get("node"), mode: get("state.mode"), asStage: () => true }), lazyStage(context)),
      ),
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
