import first from "rubico/x/first.js";
import last from "rubico/x/last.js";
import isString from "rubico/x/isString.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import callProp from "rubico/x/callProp.js";
import identity from "rubico/x/identity.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, eq, get, gt, lt, not, or, pipe, some, switchCase } = rubico;

const findVariable = (name) => (scope) =>
  pipe(scope, [
    switchCase([
      not(Boolean),
      () => undefined,
      (s) => s.set.get(name),
      (s) => s.set.get(name),
      pipe([get("upper"), findVariable(name)]),
    ]),
  ]);

export const variableOf = (context) => (id) =>
  pipe(id, [(node) => context.sourceCode.getScope(node), findVariable(id.name)]);

export const definition = (context) => pipe([variableOf(context), get("defs.0")]);

// Keep unbound names for global Rubico helpers and standalone examples.
// A local declaration or an import from another package takes precedence.
const isRubicoModule = or([
  eq(identity, "rubico"),
  and([isString, callProp("startsWith", "rubico/")]),
]);

const isRequire = and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.name"), "require"),
  pipe([get("arguments.0.value"), isRubicoModule]),
]);

const fromRubico = and([
  eq(get("type"), "ImportBinding"),
  pipe([get("parent.source.value"), isRubicoModule]),
]);

const moduleName = switchCase([
  eq(identity, "rubico"),
  () => "rubico",
  pipe([callProp("split", "/"), last, callProp("split", "."), first]),
]);

const isRubicoObject = (context) =>
  or([
    isRequire,
    and([
      eq(get("type"), "Identifier"),
      or([
        and([eq(get("name"), "rubico"), not(definition(context))]),
        pipe([definition(context), or([fromRubico, pipe([get("node.init"), isRequire])])]),
      ]),
    ]),
  ]);

const identifierName = (context) => (id) =>
  pipe(id, [
    definition(context),
    switchCase([
      not(Boolean),
      () => id.name,
      fromRubico,
      switchCase([
        get("node.imported.name"),
        get("node.imported.name"),
        pipe([get("parent.source.value"), moduleName]),
      ]),
      and([eq(get("node.id.type"), "Identifier"), pipe([get("node.init"), isRequire])]),
      pipe([get("node.init.arguments.0.value"), moduleName]),
      and([
        eq(get("node.id.type"), "ObjectPattern"),
        pipe([get("node.init"), isRubicoObject(context)]),
      ]),
      (def) => def.node.id.properties.find((p) => eq(p.value?.name, id.name))?.key.name,
      () => undefined,
    ]),
  ]);

export const combinatorName = (context) =>
  switchCase([
    eq(get("type"), "Identifier"),
    identifierName(context),
    and([eq(get("type"), "MemberExpression"), not(get("computed"))]),
    (node) =>
      pipe(node, [
        get("object"),
        combinatorName(context),
        switchCase([
          eq(identity, "rubico"),
          () => node.property.name,
          (name) => `${name}.${node.property.name}`,
        ]),
      ]),
    () => undefined,
  ]);

export const calls = (context) => (name) =>
  pipe([get("callee"), combinatorName(context), eq(identity, name)]);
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
const configurationOnly = isIn(["callProp", "pipe", "filterOut", "append", "prepend", "find"]);
const comparisons = isIn(["eq", "gt", "gte", "lt", "lte"]);
const pathLiteral = or([
  eq(get("type"), "ArrayExpression"),
  and([eq(get("type"), "Literal"), pipe([get("value"), or([isString, Number.isInteger])])]),
]);

// Distinguish get(path, defaultValue) and reduce(reducer, seed) from
// unambiguous eager calls. Do not infer the type of an unknown path.
const knownPath = (context) =>
  or([
    pathLiteral,
    eq(get("type"), "TemplateLiteral"),
    and([eq(get("type"), "Identifier"), pipe([declaredValue(context), pathLiteral])]),
  ]);

export const isEager = (context) => (name) =>
  and([
    gt(get("arguments.length"), 1),
    switchCase([
      () => eq(name, "get"),
      or([
        gt(get("arguments.length"), 2),
        and([
          not(pipe([get("arguments.0"), knownPath(context)])),
          or([
            eq(get("arguments.0.type"), "ObjectExpression"),
            pipe([get("arguments.1"), pathLiteral]),
          ]),
        ]),
      ]),
      () => reductions(name),
      or([
        gt(get("arguments.length"), 2),
        pipe([get("arguments.0.type"), isIn(["ArrayExpression", "ObjectExpression", "Literal"])]),
        and([
          eq(get("arguments.0.type"), "Identifier"),
          not(pipe([get("arguments.0"), isFunctionArg(context)])),
          pipe([get("arguments.1.type"), isIn(["ArrowFunctionExpression", "FunctionExpression"])]),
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

export const declaredValue = (context) =>
  pipe([
    definition(context),
    switchCase([
      eq(get("type"), "FunctionName"),
      get("node"),
      and([eq(get("node.id.type"), "Identifier"), eq(get("parent.kind"), "const")]),
      get("node.init"),
      () => undefined,
    ]),
  ]);

// all resolves collections of values immediately. Only a resolver makes
// the single-argument form a stage.
const hasResolvers = (context) =>
  and([
    eq(get("arguments.length"), 1),
    pipe([
      get("arguments.0"),
      switchCase([
        eq(get("type"), "ArrayExpression"),
        pipe([get("elements"), some(isFunctionArg(context))]),
        eq(get("type"), "ObjectExpression"),
        pipe([get("properties"), some(pipe([get("value"), isFunctionArg(context)]))]),
        () => false,
      ]),
    ]),
  ]);

const isStageCall = (context) => (node) =>
  pipe(node, [
    get("callee"),
    combinatorName(context),
    and([
      isStageFactory,
      switchCase([
        eq(identity, "pipe"),
        () => eq(node.arguments.length, 1),
        comparisons,
        () => pipe(node, [get("arguments"), some(isFunctionArg(context))]),
        isIn(["all", "all.series"]),
        () => pipe(node, [hasResolvers(context)]),
        (name) => pipe(node, [not(isEager(context)(name))]),
      ]),
    ]),
  ]);

// Only follow earlier initializers, so cyclic references terminate.
// Function declarations are hoisted.
const resolvesToFunction = (context) => (id) =>
  pipe(id, [
    declaredValue(context),
    and([
      Boolean,
      or([eq(get("type"), "FunctionDeclaration"), (value) => lt(value.range[1], id.range[0])]),
      (value) => isFunctionArg(context)(value),
    ]),
  ]);

export const isFunctionArg = (context) =>
  or([
    pipe([get("type"), isFunctionType]),
    and([eq(get("type"), "CallExpression"), isStageCall(context)]),
    and([
      eq(get("type"), "Identifier"),
      or([pipe([combinatorName(context), builtins]), resolvesToFunction(context)]),
    ]),
  ]);
