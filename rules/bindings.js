import { all, and, append, eq, get, gt, identity, isFunction, isIn, isString, keys, last, lt, not, or, pairwise, pipe, switchCase } from "riocuru";
import { COMBINATORS } from "./combinators.js";

const findVariable = (name) => (scope) =>
  pipe(scope,
    switchCase(
      not(Boolean),
      undefined,
      (s) => s.set.get(name),
      (s) => s.set.get(name),
      pipe(get("upper"), findVariable(name)),
    ),
  );

export const variableOf = (context) => (id) =>
  pipe(id, (node) => context.sourceCode.getScope(node), findVariable(id.name));

export const definition = (context) => pipe(variableOf(context), get("defs.0"));

const variableScope = (context) => (node) => context.sourceCode.getScope(node).variableScope;

// const poll = pipe(wait, (x) => poll(x)): without the arrow, the function at this path of it is read before it has
// a value. An enclosing function reads it later, when it runs.
export const isDefinedLater = (context) => (path) => pipe(
  all({
    wrapper: identity,
    scope: pipe(get("parent"), variableScope(context)),
    variable: pipe(get(path), switchCase(eq(get("type"), "Identifier"), variableOf(context), undefined)),
  }),
  and(
    eq(get("variable.defs.0.type"), "Variable"),
    eq(get("variable.scope.variableScope"), get("scope")),
    gt(get("variable.defs.0.node.range.1"), get("wrapper.range.0")),
  ),
);

// Keep unbound names for global riocuru helpers and standalone examples.
// A local declaration or an import from another package takes precedence.
const isRiocuruModule = eq("riocuru");

const isRequire = and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.name"), "require"),
  pipe(get("arguments.0.value"), isRiocuruModule),
);

const fromRiocuru = and(
  eq(get("type"), "ImportBinding"),
  pipe(get("parent.source.value"), isRiocuruModule),
);

// The module as a whole, import * as riocuru from "riocuru": its helpers are its members
const isRiocuruObject = (context) =>
  or(
    isRequire,
    and(
      eq(get("type"), "Identifier"),
      or(
        and(eq(get("name"), "riocuru"), not(definition(context))),
        pipe(definition(context), or(fromRiocuru, pipe(get("node.init"), isRequire))),
      ),
    ),
  );

const identifierName = (context) => (id) =>
  pipe(id,
    definition(context),
    switchCase(
      not(Boolean),
      () => id.name,
      fromRiocuru,
      switchCase(get("node.imported.name"), get("node.imported.name"), "riocuru"),
      and(eq(get("node.id.type"), "Identifier"), pipe(get("node.init"), isRequire)),
      "riocuru",
      and(
        eq(get("node.id.type"), "ObjectPattern"),
        pipe(get("node.init"), isRiocuruObject(context)),
      ),
      (def) => def.node.id.properties.find(eq(get("value.name"), id.name))?.key.name,
      undefined,
    ),
  );

export const combinatorName = (context) =>
  switchCase(
    eq(get("type"), "Identifier"),
    identifierName(context),
    and(eq(get("type"), "MemberExpression"), not(get("computed"))),
    (node) =>
      pipe(node,
        get("object"),
        combinatorName(context),
        switchCase(
          eq("riocuru"),
          () => node.property.name,
          isString,
          append(`.${node.property.name}`),
          undefined,
        ),
      ),
    undefined,
  );

export const calls = (context) => (name) =>
  pipe(get("callee"), combinatorName(context), eq(name));
export const isPipe = (context) => calls(context)("pipe");

export const isIdentity = (context) => pipe(combinatorName(context), eq("identity"));

// A single operand is the left one: gte(identity, x) is lte(x)
export const FLIPPED = new Map([["eq", "eq"], ["gt", "lt"], ["gte", "lte"], ["lt", "gt"], ["lte", "gte"]]);

// { name: "gte", bound } matches gte(identity, bound) and lte(bound): a stage comparing its input with a bound
export const comparesInput = (context) => ({ name, bound }) => and(
  eq(get("type"), "CallExpression"),
  or(
    and(
      calls(context)(FLIPPED.get(name)),
      eq(get("arguments.length"), 1),
      pipe(get("arguments.0"), bound),
    ),
    and(
      calls(context)(name),
      eq(get("arguments.length"), 2),
      pipe(get("arguments.0"), isIdentity(context)),
      pipe(get("arguments.1"), bound),
    ),
  ),
);

const reductions = isIn(["reduce", "reduceRight", "scan", "transform"]);
const threeArgs = isIn([
  "set",
  "tryCatch",
  "tap.if",
  "map.pool",
  "map.call",
  "eq",
  "gt",
  "gte",
  "lt",
  "lte",
]);
const configurationOnly = isIn([
  "callProp",
  "pipe",
  "filterOut",
  "append",
  "prepend",
  "find",
  "findLast",
  "findLastIndex",
  "mapKeys",
  "filterMap",
  "dropLast",
  "takeLast",
  "when",
  "unless",
  "at",
  "endsWith",
  "indexOf",
  "lastIndexOf",
  "chunk",
  "clamp",
  "difference",
  "excludes",
  "intersection",
  "none",
  "sumBy",
  "count",
  "join",
  "match",
  "matchAll",
  "replace",
  "replaceAll",
  "slice",
  "sort",
  "split",
  "startsWith",
]);
export const comparisons = isIn(["eq", "gt", "gte", "lt", "lte"]);
export const declaredValue = (context) =>
  pipe(
    definition(context),
    switchCase(
      eq(get("type"), "FunctionName"),
      get("node"),
      and(eq(get("node.id.type"), "Identifier"), eq(get("parent.kind"), "const")),
      get("node.init"),
      undefined,
    ),
  );

const pathLiteral = or(
  eq(get("type"), "ArrayExpression"),
  and(eq(get("type"), "Literal"), pipe(get("value"), or(isString, Number.isInteger))),
);

// Distinguish get(path, defaultValue) and reduce(reducer, seed) from
// unambiguous eager calls. Do not infer the type of an unknown path.
const knownPath = (context) =>
  or(
    pathLiteral,
    eq(get("type"), "TemplateLiteral"),
    and(eq(get("type"), "Identifier"), pipe(declaredValue(context), pathLiteral)),
  );

// A string first argument selects the variadic path overload of omit.
const stringPath = or(
  eq(get("type"), "TemplateLiteral"),
  and(eq(get("type"), "Literal"), pipe(get("value"), isString)),
);

const startsWithPath = (context) => pipe(
  get("arguments.0"),
  or(
    stringPath,
    and(eq(get("type"), "Identifier"), pipe(declaredValue(context), stringPath)),
  ),
);

// Several arguments configure these stages: the stages of compose, the tests of and and or, the cases
// of switchCase, and the cleanup of tryCatch(attempt, recover, finalize)
const variadicStages = isIn(["and", "compose", "or", "switchCase", "tryCatch"]);

export const isEager = (context) => (name) =>
  and(
    gt(get("arguments.length"), 1),
    switchCase(
      () => variadicStages(name),
      false,
      eq(name, "get"),
      or(
        gt(get("arguments.length"), 2),
        and(
          not(pipe(get("arguments.0"), knownPath(context))),
          or(
            eq(get("arguments.0.type"), "ObjectExpression"),
            pipe(get("arguments.1"), pathLiteral),
          ),
        ),
      ),
      eq(name, "omit"),
      not(startsWithPath(context)),
      () => reductions(name),
      or(
        gt(get("arguments.length"), 2),
        pipe(get("arguments.0.type"), isIn(["ArrayExpression", "ObjectExpression", "Literal"])),
        and(
          eq(get("arguments.0.type"), "Identifier"),
          not(pipe(get("arguments.0"), isFunctionArg(context))),
          pipe(get("arguments.1.type"), isIn(["ArrowFunctionExpression", "FunctionExpression"])),
        ),
      ),
      () => threeArgs(name),
      gt(get("arguments.length"), 2),
      () => configurationOnly(name),
      false,
      true,
    ),
  );

const builtins = isIn([
  "identity",
  "Boolean",
  "Number",
  "String",
  "size",
  "compact",
  "isNotEmpty",
  "sum",
  "min",
  "max",
  "lines",
  "isString",
  "isObject",
  "isEmpty",
  "isFunction",
  "isNil",
  "flatten",
  "reverse",
  "lazy",
  "lazyAsync",
  "toLowerCase",
  "toUpperCase",
  "trim",
]);

const isStageFactory = isIn(COMBINATORS);
export const isFunctionType = isIn([
  "ArrowFunctionExpression",
  "FunctionExpression",
  "FunctionDeclaration",
]);

const isStageCall = (context) => (node) =>
  pipe(node,
    get("callee"),
    combinatorName(context),
    and(
      isStageFactory,
      switchCase(
        eq("pipe"),
        () => pipe(node, isComposition(context)),
        // Every comparison and all return a stage, values only included
        or(comparisons, isIn(["all", "all.series"])),
        true,
        (name) => pipe(node, not(isEager(context)(name))),
      ),
    ),
  );

// Only follow earlier initializers, so cyclic references terminate.
// Function declarations are hoisted.
const resolvesToFunction = (context) => (id) =>
  pipe(id,
    declaredValue(context),
    and(
      Boolean,
      or(eq(get("type"), "FunctionDeclaration"), lt(get("range.1"), id.range[0])),
      (value) => isFunctionArg(context)(value),
    ),
  );

export const isFunctionArg = (context) =>
  or(
    pipe(get("type"), isFunctionType),
    and(eq(get("type"), "CallExpression"), isStageCall(context)),
    and(
      eq(get("type"), "Identifier"),
      or(pipe(combinatorName(context), builtins), resolvesToFunction(context)),
    ),
  );

// The first argument can be data or a stage. Stage visitors match only
// functions and stage factories, so they can scan both without guessing.
export const stageArray = pipe(get("arguments"), last, switchCase(eq(get("type"), "ArrayExpression"), identity, undefined));

export const pipeStages = switchCase(
  stageArray,
  pipe(stageArray, get("elements")),
  get("arguments"),
);

export const adjacentPairs = pairwise;

// A direct tap callback receives the same input as the surrounding stage.
export const stageCallback = (context) => switchCase(
  and(eq(get("type"), "CallExpression"), calls(context)("tap"), eq(get("arguments.length"), 1)),
  get("arguments.0"),
  identity,
);

// A configured local helper such as end(res) can itself be a stage.
// Inspect only the outer return expression to avoid following recursive calls.
const returnsStage = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  (call) => pipe(call, get("callee"), declaredValue(context), and(
    eq(get("type"), "ArrowFunctionExpression"),
    lt(get("range.1"), call.range[0]),
    not(get("async")),
    or(
      pipe(get("body.type"), isFunctionType),
      and(
        eq(get("body.type"), "CallExpression"),
        pipe(get("body.callee"), combinatorName(context), isStageFactory),
        pipe(get("body"), isStageCall(context)),
      ),
    ),
  )),
);

// Check actual methods so data properties such as Math.PI stay eager inputs. These functions need no
// receiver: Array.from, JSON.parse or console.log work detached.
const namespaces = { JSON, console, Math, Object, Array, Number, String, Buffer };

export const stageMember = (context) => and(
  eq(get("type"), "MemberExpression"),
  not(get("computed")),
  eq(get("object.type"), "Identifier"),
  pipe(get("object.name"), isIn(keys(namespaces))),
  not(pipe(get("object"), definition(context))),
  pipe(
    (node) => Object.getOwnPropertyDescriptor(namespaces[node.object.name], node.property.name),
    get("value"),
    isFunction,
  ),
);

export const isPipeFunction = (context) =>
  or(isFunctionArg(context), stageMember(context), returnsStage(context));

export const isComposition = (context) => or(
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), isPipeFunction(context)),
);

export const isEagerPipe = (context) => and(
  isPipe(context),
  gt(get("arguments.length"), 1),
  not(isComposition(context)),
  not(eq(get("arguments.0.type"), "SpreadElement")),
  or(not(stageArray), eq(get("arguments.length"), 2)),
);
