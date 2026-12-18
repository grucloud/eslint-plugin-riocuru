import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import first from "rubico/x/first.js";
import identity from "rubico/x/identity.js";
import isEmpty from "rubico/x/isEmpty.js";
import isString from "rubico/x/isString.js";
import last from "rubico/x/last.js";
import when from "rubico/x/when.js";
import { calls, definition, isPipe, pipeStages } from "./bindings.js";

const { all, and, eq, forEach, get, lt, map, not, or, pipe, some, switchCase, tap } = rubico;

// A key read by name or by a string literal: a.b, a["b-c"]
const memberKey = switchCase([
  not(get("computed")), get("property.name"),
  pipe(get("property.value"), isString), get("property.value"),
  () => undefined,
]);

// The keys of a chain of reads from the parameter: x.a.b gives ["a", "b"]
const chainKeys = (name) => switchCase([
  and([eq(get("type"), "Identifier"), eq(get("name"), name)]), () => [],
  eq(get("type"), "MemberExpression"), pipe(
    all([(member) => chainKeys(name)(member.object), memberKey]),
    switchCase([
      and([first, pipe(last, isString)]), ([keys, key]) => [...keys, key],
      () => undefined,
    ]),
  ),
  () => undefined,
]);

const keyName = switchCase([
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  () => undefined,
]);

// The keys of a destructured parameter down to the name it binds: ({ a: { b } }) gives ["a", "b"] and b
const patternPath = switchCase([
  eq(get("type"), "Identifier"), (id) => ({ keys: [], leaf: id.name }),
  and([
    eq(get("type"), "ObjectPattern"),
    eq(get("properties.length"), 1),
    pipe(get("properties.0"), and([
      eq(get("type"), "Property"),
      not(get("computed")),
      pipe(get("key"), keyName, isString),
    ])),
  ]),
  pipe(
    get("properties.0"),
    all([pipe(get("key"), keyName), (property) => patternPath(property.value)]),
    switchCase([
      last, ([key, inner]) => ({ keys: [key, ...inner.keys], leaf: inner.leaf }),
      () => undefined,
    ]),
  ),
  () => undefined,
]);

// prefer-size reports .length, and prefer-first-last the indexes.
const notLength = not(pipe(last, eq(identity, "length")));
const selectorKeys = and([
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 1),
]);

const arrowKeys = switchCase([
  eq(get("params.0.type"), "Identifier"),
  (arrow) => pipe(arrow,
    get("body"),
    when(eq(get("type"), "ChainExpression"), get("expression")),
    chainKeys(arrow.params[0].name),
  ),
  (arrow) => pipe(arrow,
    get("params.0"),
    patternPath,
    switchCase([
      and([Boolean, pipe(get("leaf"), (leaf) => pipe(arrow, and([eq(get("body.type"), "Identifier"), eq(get("body.name"), leaf)])))]),
      get("keys"),
      () => undefined,
    ]),
  ),
]);

// f(x.a.b): a named function called with one field read from the parameter. A method call, x.f(x.a),
// needs its receiver, and f(x.a, y) its other arguments.
const fieldCall = and([
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  not(get("body.optional")),
  eq(get("body.callee.type"), "Identifier"),
  (arrow) => not(eq(arrow.body.callee.name, arrow.params[0].name)),
  eq(get("body.arguments.length"), 1),
]);

// pipe(get("a"), f) reads f at once, where the arrow reads it when called. The callee must be defined
// before the arrow: a global, an import, a parameter, a hoisted function, or a variable declared earlier.
// A recursive f, or one declared later, is not defined yet.
const definedBefore = (context) => (arrow) => pipe(arrow,
  get("body.callee"),
  definition(context),
  or([
    not(Boolean),
    not(eq(get("type"), "Variable")),
    (declaration) => lt(declaration.node.range[1], arrow.range[0]),
  ]),
);

const callKeys = (arrow) => pipe(arrow,
  get("body.arguments.0"),
  when(eq(get("type"), "ChainExpression"), get("expression")),
  chainKeys(arrow.params[0].name),
);

const readsFields = and([Array.isArray, not(isEmpty), notLength]);

// A path get reads: "a.b", or ["a", "b.c"] when a key holds a separator
const pathText = switchCase([
  some(or([callProp("includes", "."), callProp("includes", "["), callProp("includes", "]")])),
  JSON.stringify,
  pipe(callProp("join", "."), JSON.stringify),
]);

const stringGet = (context) => and([
  eq(get("type"), "CallExpression"),
  calls(context)("get"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0.value"), isString),
]);

const report = (context) => ({ node, path, messageId, callee }) =>
  context.report({ node, messageId, data: { path, callee } });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico get for selector arrows and adjacent get stages" },
    schema: [],
    messages: {
      selector: "Use get({{path}}) instead of the selector arrow.",
      call: "Use pipe(get({{path}}), {{callee}}) instead of the selector arrow.",
      merge: "Merge the adjacent get stages: get({{path}}).",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: pipe(
      tap.if(
        and([selectorKeys, pipe(arrowKeys, readsFields)]),
        (node) => report(context)({ node, path: pipe(node, arrowKeys, pathText), messageId: "selector" }),
      ),
      tap.if(
        and([selectorKeys, fieldCall, pipe(callKeys, readsFields), definedBefore(context)]),
        (node) => report(context)({
          node,
          path: pipe(node, callKeys, pathText),
          callee: node.body.callee.name,
          messageId: "call",
        }),
      ),
    ),
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      (stages) => pipe(stages, callProp("slice", 1), map((stage, index) => [pipe(stages, callProp("at", index)), stage])),
      forEach(tap.if(
        ([previous, stage]) => pipe(previous, and([stringGet(context), () => stringGet(context)(stage)])),
        ([previous, stage]) => report(context)({
          node: previous,
          // Two string paths join into one: get("a") then get("b.c") is get("a.b.c")
          path: JSON.stringify(`${previous.arguments[0].value}.${stage.arguments[0].value}`),
          messageId: "merge",
        }),
      )),
    )),
  }),
};
