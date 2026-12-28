import { all, and, callProp, eq, first, forEach, get, gt, identity, includes, isEmpty, isString, last, lt, map, not, or, pipe, pluck, some, switchCase, tap, when } from "riocuru";
import { calls, definition, isDefinedLater, isPipe, pipeStages, variableOf } from "./bindings.js";

// A key read by name or by a string literal: a.b, a["b-c"]
const memberKey = switchCase(
  not(get("computed")), get("property.name"),
  pipe(get("property.value"), isString), get("property.value"),
  undefined,
);

// The keys of a chain of reads from the parameter: x.a.b gives ["a", "b"]
const chainKeys = (name) => switchCase(
  and(eq(get("type"), "Identifier"), eq(get("name"), name)), () => [],
  eq(get("type"), "MemberExpression"), pipe(
    // chainKeys(name) recurses: it runs when the stage does
    all([pipe(get("object"), (object) => chainKeys(name)(object)), memberKey]),
    switchCase(
      and(first, pipe(last, isString)), ([keys, key]) => [...keys, key],
      undefined,
    ),
  ),
  undefined,
);

const keyName = switchCase(
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  undefined,
);

// The keys of a destructured parameter down to the name it binds: ({ a: { b } }) gives ["a", "b"] and b
const patternPath = switchCase(
  eq(get("type"), "Identifier"), (id) => ({ keys: [], leaf: id.name }),
  and(
    eq(get("type"), "ObjectPattern"),
    eq(get("properties.length"), 1),
    pipe(get("properties.0"), and(
      eq(get("type"), "Property"),
      not(get("computed")),
      pipe(get("key"), keyName, isString),
    )),
  ),
  pipe(
    get("properties.0"),
    all([pipe(get("key"), keyName), (property) => patternPath(property.value)]),
    switchCase(
      last, ([key, inner]) => ({ keys: [key, ...inner.keys], leaf: inner.leaf }),
      undefined,
    ),
  ),
  undefined,
);

// prefer-size reports .length, and prefer-first-last the indexes.
const notLength = not(pipe(last, eq("length")));
const selectorKeys = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 1),
);

const arrowKeys = switchCase(
  eq(get("params.0.type"), "Identifier"),
  (arrow) => pipe(arrow,
    get("body"),
    when(eq(get("type"), "ChainExpression"), get("expression")),
    chainKeys(arrow.params[0].name),
  ),
  (arrow) => pipe(arrow,
    get("params.0"),
    patternPath,
    switchCase(
      and(Boolean, pipe(get("leaf"), (leaf) => pipe(arrow, and(eq(get("body.type"), "Identifier"), eq(get("body.name"), leaf))))),
      get("keys"),
      undefined,
    ),
  ),
);

// get reads the entries of a Map, not its properties: get("constructor.name") finds nothing in a Map.
const notConstructor = not(includes("constructor"));

const readsFields = and(Array.isArray, not(isEmpty), notLength, notConstructor);

const unchain = when(eq(get("type"), "ChainExpression"), get("expression"));

// The call of the arrow, x?.a and o?.f(...) included
const bodyCall = pipe(get("body"), unchain);

// The argument of the call, x.a.b in f(x.a.b)
const fieldArgument = pipe(bodyCall, get("arguments.0"));

const callKeys = (arrow) => pipe(arrow, fieldArgument, unchain, chainKeys(arrow.params[0].name));

// A call with one argument, a field read from the parameter, which it uses nowhere else: get reads the
// field, and the call follows. With other arguments, as in assert.equal(x.a, "b"), the call stays as is:
// the stage after get would be a longer arrow.
const fieldCall = (context) => and(
  eq(get("params.0.type"), "Identifier"),
  pipe(bodyCall, and(eq(get("type"), "CallExpression"), eq(get("arguments.length"), 1))),
  pipe((arrow) => context.sourceCode.getDeclaredVariables(arrow), eq(get("0.references.length"), 1)),
  pipe(callKeys, readsFields),
);

// f(x.a): pipe(get("a"), f), where (value) => f(value) would pass its argument through
const isBareCall = pipe(bodyCall, and(eq(get("callee.type"), "Identifier"), not(get("optional"))));

// pipe(get("a"), f) reads f at once, where the arrow reads it when called. f must be defined before the
// arrow: a global, an import, a parameter, a hoisted function, or a variable declared earlier. A recursive
// f, or one declared later, is not defined yet.
const definedBefore = (context) => (arrow) => pipe(arrow,
  get("body.callee"),
  definition(context),
  or(
    not(Boolean),
    not(eq(get("type"), "Variable")),
    lt(get("node.range.1"), arrow.range[0]),
  ),
);

// The parameter of the stage after get: value, unless the call reads a value of its own
const valueName = (context) => (arrow) => pipe(arrow,
  (node) => context.sourceCode.getScope(node),
  get("through"),
  switchCase(some(eq(get("identifier.name"), "value")), () => arrow.params[0].name, "value"),
);

// The call with name in place of the field argument: o.f(value)
const callText = ({ context, name }) => pipe(
  all([get("body"), fieldArgument, () => name]),
  ([body, argument, name]) => [
    context.sourceCode.text.slice(body.range[0], argument.range[0]),
    name,
    context.sourceCode.text.slice(argument.range[1], body.range[1]),
  ],
  callProp("join", ""),
);

// console.error(x.message): riocuru/no-bare-console-stage wants a console call in its own tap, and Node binds
// the console methods: pipe(get("message"), tap(console.error))
const isConsoleCall = pipe(bodyCall, get("callee"), and(
  eq(get("type"), "MemberExpression"),
  eq(get("object.type"), "Identifier"),
  eq(get("object.name"), "console"),
));

// x.a?.b ?? fallback, a read with a default
const isDefault = and(eq(get("body.type"), "LogicalExpression"), eq(get("body.operator"), "??"));

const defaultKeys = pipe(all({ params: get("params"), body: get("body.left") }), arrowKeys);

const isUndefinedName = and(eq(get("type"), "Identifier"), eq(get("name"), "undefined"));

// x.a ?? undefined turns null into undefined: get("a", undefined) does not
const readsDefault = and(
  selectorKeys,
  isDefault,
  pipe(defaultKeys, readsFields),
  not(pipe(get("body.right"), isUndefinedName)),
);

const isEmptyLiteral = or(
  and(eq(get("type"), "ArrayExpression"), pipe(get("elements"), isEmpty)),
  and(eq(get("type"), "ObjectExpression"), pipe(get("properties"), isEmpty)),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), isEmpty)),
);

const isConstantValue = or(
  eq(get("type"), "Literal"),
  isEmptyLiteral,
  and(eq(get("type"), "UnaryExpression"), eq(get("argument.type"), "Literal")),
);

const isAssignedAgain = pipe(get("references", []), some(and(callProp("isWrite"), not(get("init")))));

// A name whose value is the same when the stage is built: not the parameter, nor a variable set later
const isFixedName = (context) => and(
  eq(get("body.right.type"), "Identifier"),
  (arrow) => pipe(arrow, get("body.right"), definition(context), not(eq(get("node"), arrow))),
  not(isDefinedLater(context)("body.right")),
  pipe(get("body.right"), variableOf(context), not(isAssignedAgain)),
);

// The left side reads the parameter once: a second reference is in the fallback
const usesParameter = (context) => pipe(
  (arrow) => context.sourceCode.getDeclaredVariables(arrow),
  gt(get("0.references.length"), 1),
);

const textOf = (context) => (node) => context.sourceCode.getText(node);

const lazyText = (context) => pipe(
  all({
    parameter: switchCase(usesParameter(context), pipe(get("params.0"), textOf(context)), ""),
    fallback: pipe(get("body.right"), textOf(context)),
  }),
  ({ parameter, fallback }) => `(${parameter}) => ${fallback}`,
);

const fallbackText = (context) => switchCase(
  or(pipe(get("body.right"), isConstantValue), isFixedName(context)),
  pipe(get("body.right"), textOf(context)),
  lazyText(context),
);

// A path get reads: "a.b", or ["a", "b.c"] when a key holds a separator
const pathText = switchCase(
  some(or(callProp("includes", "."), callProp("includes", "["), callProp("includes", "]"))),
  JSON.stringify,
  pipe(callProp("join", "."), JSON.stringify),
);

const stringGet = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("get"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0.value"), isString),
);

const report = (context) => ({ node, path, messageId, callee, name, call, fallback }) =>
  context.report({ node, messageId, data: { path, callee, name, call, fallback } });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru get for selector arrows and adjacent get stages" },
    schema: [],
    messages: {
      selector: "Use get({{path}}) instead of the selector arrow.",
      fallback: "Use get({{path}}, {{fallback}}) instead of the selector arrow.",
      name: "Use get({{path}}, {{fallback}}) instead of the selector arrow. get calls a function: if {{fallback}} is one, use () => {{fallback}}.",
      call: "Use pipe(get({{path}}), {{callee}}) instead of the selector arrow.",
      wrap: "Use pipe(get({{path}}), ({{name}}) => {{call}}) instead of the selector arrow.",
      console: "Use pipe(get({{path}}), tap({{callee}})) instead of the selector arrow.",
      merge: "Merge the adjacent get stages: get({{path}}).",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: pipe(
      tap.if(
        and(selectorKeys, pipe(arrowKeys, readsFields)),
        pipe(all({ node: identity, path: pipe(arrowKeys, pathText), messageId: "selector" }), report(context)),
      ),
      tap.if(
        readsDefault,
        pipe(
          all({
            node: identity,
            path: pipe(defaultKeys, pathText),
            fallback: fallbackText(context),
            messageId: switchCase(isFixedName(context), "name", "fallback"),
          }),
          report(context),
        ),
      ),
      tap.if(
        and(selectorKeys, fieldCall(context)),
        switchCase(
          and(isBareCall, definedBefore(context)),
          pipe(
            all({ node: identity, path: pipe(callKeys, pathText), callee: get("body.callee.name"), messageId: "call" }),
            report(context),
          ),
          isConsoleCall,
          pipe(
            all({
              node: identity,
              path: pipe(callKeys, pathText),
              callee: pipe(bodyCall, get("callee"), (callee) => context.sourceCode.getText(callee)),
              messageId: "console",
            }),
            report(context),
          ),
          not(isBareCall),
          (node) => pipe(node, valueName(context), (name) => pipe(
            node,
            all({ node: identity, path: pipe(callKeys, pathText), name, call: callText({ context, name }), messageId: "wrap" }),
            report(context),
          )),
          undefined,
        ),
      ),
    ),
    CallExpression: tap.if(isPipe(context), pipe(
      pipeStages,
      (stages) => pipe(stages, callProp("slice", 1), map((stage, index) => [pipe(stages, callProp("at", index)), stage])),
      forEach(tap.if(
        ([previous, stage]) => pipe(previous, and(stringGet(context), () => stringGet(context)(stage))),
        pipe(
          all({
            node: first,
            // Two string paths join into one: get("a") then get("b.c") is get("a.b.c")
            path: pipe(pluck("arguments.0.value"), callProp("join", "."), JSON.stringify),
            messageId: "merge",
          }),
          report(context),
        ),
      )),
    )),
  }),
};
