import append from "rubico/x/append.js";
import isFunction from "rubico/x/isFunction.js";
import first from "rubico/x/first.js";
import last from "rubico/x/last.js";
import isString from "rubico/x/isString.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import keys from "rubico/x/keys.js";
import callProp from "rubico/x/callProp.js";
import identity from "rubico/x/identity.js";
import unless from "rubico/x/unless.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, eq, get, gt, lt, not, or, pipe, some, switchCase } = rubico;

const findVariable = (name) => (scope) =>
  pipe(scope,
    switchCase([
      not(Boolean),
      () => undefined,
      (s) => s.set.get(name),
      (s) => s.set.get(name),
      pipe(get("upper"), findVariable(name)),
    ]),
  );

export const variableOf = (context) => (id) =>
  pipe(id, (node) => context.sourceCode.getScope(node), findVariable(id.name));

export const definition = (context) => pipe(variableOf(context), get("defs.0"));

// Keep unbound names for global Rubico helpers and standalone examples.
// A local declaration or an import from another package takes precedence.
const isRubicoModule = or([
  eq(identity, "rubico"),
  and([isString, callProp("startsWith", "rubico/")]),
]);

const isRequire = and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.name"), "require"),
  pipe(get("arguments.0.value"), isRubicoModule),
]);

const fromRubico = and([
  eq(get("type"), "ImportBinding"),
  pipe(get("parent.source.value"), isRubicoModule),
]);

const moduleName = switchCase([
  eq(identity, "rubico"),
  () => "rubico",
  pipe(callProp("split", "/"), last, callProp("split", "."), first),
]);

const isRubicoObject = (context) =>
  or([
    isRequire,
    and([
      eq(get("type"), "Identifier"),
      or([
        and([eq(get("name"), "rubico"), not(definition(context))]),
        pipe(definition(context), or([fromRubico, pipe(get("node.init"), isRequire)])),
      ]),
    ]),
  ]);

const identifierName = (context) => (id) =>
  pipe(id,
    definition(context),
    switchCase([
      not(Boolean),
      () => id.name,
      fromRubico,
      switchCase([
        get("node.imported.name"),
        get("node.imported.name"),
        pipe(get("parent.source.value"), moduleName),
      ]),
      and([eq(get("node.id.type"), "Identifier"), pipe(get("node.init"), isRequire)]),
      pipe(get("node.init.arguments.0.value"), moduleName),
      and([
        eq(get("node.id.type"), "ObjectPattern"),
        pipe(get("node.init"), isRubicoObject(context)),
      ]),
      (def) => def.node.id.properties.find((p) => eq(p.value?.name, id.name))?.key.name,
      () => undefined,
    ]),
  );

export const combinatorName = (context) =>
  switchCase([
    eq(get("type"), "Identifier"),
    identifierName(context),
    and([eq(get("type"), "MemberExpression"), not(get("computed"))]),
    (node) =>
      pipe(node,
        get("object"),
        combinatorName(context),
        switchCase([
          eq(identity, "rubico"),
          () => node.property.name,
          isString,
          append(`.${node.property.name}`),
          () => undefined,
        ]),
      ),
    () => undefined,
  ]);

export const calls = (context) => (name) =>
  pipe(get("callee"), combinatorName(context), eq(identity, name));
export const isPipe = (context) => calls(context)("pipe");

const reductions = isIn(["reduce", "transform"]);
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
const configurationOnly = isIn(["callProp", "pipe", "filterOut", "append", "prepend", "find", "when", "unless"]);
export const comparisons = isIn(["eq", "gt", "gte", "lt", "lte"]);
export const declaredValue = (context) =>
  pipe(
    definition(context),
    switchCase([
      eq(get("type"), "FunctionName"),
      get("node"),
      and([eq(get("node.id.type"), "Identifier"), eq(get("parent.kind"), "const")]),
      get("node.init"),
      () => undefined,
    ]),
  );

const pathLiteral = or([
  eq(get("type"), "ArrayExpression"),
  and([eq(get("type"), "Literal"), pipe(get("value"), or([isString, Number.isInteger]))]),
]);

// Distinguish get(path, defaultValue) and reduce(reducer, seed) from
// unambiguous eager calls. Do not infer the type of an unknown path.
const knownPath = (context) =>
  or([
    pathLiteral,
    eq(get("type"), "TemplateLiteral"),
    and([eq(get("type"), "Identifier"), pipe(declaredValue(context), pathLiteral)]),
  ]);

// A string first argument selects the variadic path overload of omit.
const stringPath = or([
  eq(get("type"), "TemplateLiteral"),
  and([eq(get("type"), "Literal"), pipe(get("value"), isString)]),
]);

const startsWithPath = (context) => pipe(
  get("arguments.0"),
  or([
    stringPath,
    and([eq(get("type"), "Identifier"), pipe(declaredValue(context), stringPath)]),
  ]),
);

export const isEager = (context) => (name) =>
  and([
    gt(get("arguments.length"), 1),
    switchCase([
      () => eq(name, "get"),
      or([
        gt(get("arguments.length"), 2),
        and([
          not(pipe(get("arguments.0"), knownPath(context))),
          or([
            eq(get("arguments.0.type"), "ObjectExpression"),
            pipe(get("arguments.1"), pathLiteral),
          ]),
        ]),
      ]),
      () => eq(name, "omit"),
      not(startsWithPath(context)),
      () => reductions(name),
      or([
        gt(get("arguments.length"), 2),
        pipe(get("arguments.0.type"), isIn(["ArrayExpression", "ObjectExpression", "Literal"])),
        and([
          eq(get("arguments.0.type"), "Identifier"),
          not(pipe(get("arguments.0"), isFunctionArg(context))),
          pipe(get("arguments.1.type"), isIn(["ArrowFunctionExpression", "FunctionExpression"])),
        ]),
      ]),
      () => threeArgs(name),
      gt(get("arguments.length"), 2),
      () => configurationOnly(name),
      () => false,
      () => true,
    ]),
  ]);

const builtins = isIn([
  "identity",
  "Boolean",
  "Number",
  "String",
  "size",
  "isString",
  "isObject",
  "isEmpty",
  "isFunction",
]);

const isStageFactory = isIn(RUBICO_COMBINATORS);
const isFunctionType = isIn([
  "ArrowFunctionExpression",
  "FunctionExpression",
  "FunctionDeclaration",
]);

// all resolves collections of values immediately. Only a resolver makes
// the single-argument form a stage.
const hasResolvers = (context) =>
  and([
    eq(get("arguments.length"), 1),
    pipe(
      get("arguments.0"),
      switchCase([
        eq(get("type"), "ArrayExpression"),
        pipe(get("elements"), some(isFunctionArg(context))),
        eq(get("type"), "ObjectExpression"),
        pipe(get("properties"), some(pipe(get("value"), isFunctionArg(context)))),
        () => false,
      ]),
    ),
  ]);

const isStageCall = (context) => (node) =>
  pipe(node,
    get("callee"),
    combinatorName(context),
    and([
      isStageFactory,
      switchCase([
        eq(identity, "pipe"),
        () => isComposition(context)(node),
        comparisons,
        () => pipe(node, get("arguments"), some(isFunctionArg(context))),
        isIn(["all", "all.series"]),
        () => pipe(node, hasResolvers(context)),
        (name) => pipe(node, not(isEager(context)(name))),
      ]),
    ]),
  );

// Only follow earlier initializers, so cyclic references terminate.
// Function declarations are hoisted.
const resolvesToFunction = (context) => (id) =>
  pipe(id,
    declaredValue(context),
    and([
      Boolean,
      or([eq(get("type"), "FunctionDeclaration"), (value) => lt(value.range[1], id.range[0])]),
      (value) => isFunctionArg(context)(value),
    ]),
  );

export const isFunctionArg = (context) =>
  or([
    pipe(get("type"), isFunctionType),
    and([eq(get("type"), "CallExpression"), isStageCall(context)]),
    and([
      eq(get("type"), "Identifier"),
      or([pipe(combinatorName(context), builtins), resolvesToFunction(context)]),
    ]),
  ]);

// The first argument can be data or a stage. Stage visitors match only
// functions and stage factories, so they can scan both without guessing.
export const stageArray = pipe(get("arguments"), last, unless(eq(get("type"), "ArrayExpression"), () => undefined));

export const pipeStages = switchCase([
  stageArray,
  pipe(stageArray, get("elements")),
  get("arguments"),
]);

// A configured local helper such as end(res) can itself be a stage.
// Inspect only the outer return expression to avoid following recursive calls.
const returnsStage = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  (call) => pipe(call, get("callee"), declaredValue(context), and([
    eq(get("type"), "ArrowFunctionExpression"),
    (factory) => lt(factory.range[1], call.range[0]),
    not(get("async")),
    or([
      pipe(get("body.type"), isFunctionType),
      and([
        eq(get("body.type"), "CallExpression"),
        pipe(get("body.callee"), combinatorName(context), isStageFactory),
        pipe(get("body"), isStageCall(context)),
      ]),
    ]),
  ])),
]);

// Check actual methods so data properties such as Math.PI stay eager inputs. These functions need no
// receiver: Array.from, JSON.parse or console.log work detached.
const namespaces = { JSON, console, Math, Object, Array, Number, String, Buffer };

export const stageMember = (context) => and([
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
]);

export const isPipeFunction = (context) =>
  or([isFunctionArg(context), stageMember(context), returnsStage(context)]);

const isComposition = (context) => or([
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), isPipeFunction(context)),
]);

export const isEagerPipe = (context) => and([
  isPipe(context),
  gt(get("arguments.length"), 1),
  not(isComposition(context)),
  not(eq(get("arguments.0.type"), "SpreadElement")),
  or([not(stageArray), eq(get("arguments.length"), 2)]),
]);
