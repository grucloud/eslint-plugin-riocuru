import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import first from "rubico/x/first.js";
import identity from "rubico/x/identity.js";
import isIn from "rubico/x/isIn.js";
import size from "rubico/x/size.js";
import { calls, combinatorName, declaredValue, definition, isFunctionArg } from "./bindings.js";

const { all, and, eq, filter, get, gt, not, or, pipe, switchCase, tap } = rubico;

const unaryArrow = and([
  eq(get("type"), "ArrowFunctionExpression"),
  not(gt(get("params.length"), 1)),
  not(eq(get("params.0.type"), "RestElement")),
]);

// These configured stages consume just the input value. Other combinators
// can forward additional callback arguments to user-supplied resolvers.
const unaryFactory = isIn([
  "get", "omit", "pick", "map", "filter", "filterOut", "callProp",
  "append", "prepend", "pluck", "isIn", "when", "unless",
]);

// A local curried factory, such as const f = (cfg) => () => g(cfg), called: f(cfg)
const unaryFactoryCall = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe(get("callee"), declaredValue(context), and([
    eq(get("type"), "ArrowFunctionExpression"),
    pipe(get("body"), unaryArrow),
  ])),
]);

const unaryValue = (context) => or([
  unaryArrow,
  and([
    eq(get("type"), "CallExpression"),
    pipe(get("callee"), combinatorName(context), unaryFactory),
    isFunctionArg(context),
  ]),
  unaryFactoryCall(context),
]);

// switchCase forwards every argument to its functions, when and unless only the value.
const unary = (context) => or([
  unaryValue(context),
  pipe(combinatorName(context), isIn([
    "identity", "isEmpty", "isString", "isObject", "isFunction",
    "size", "first", "last", "Boolean", "String", "Number", "Array.isArray",
  ])),
  and([
    eq(get("type"), "Identifier"),
    or([
      and([not(definition(context)), not(pipe(get("name"), isIn(["parseInt", "undefined", "NaN", "Infinity"])))]),
      pipe(declaredValue(context), unaryValue(context)),
    ]),
  ]),
]);

const isIdentity = (context) => eq(combinatorName(context), "identity");
const negated = (context) => and([
  eq(get("type"), "CallExpression"),
  calls(context)("not"),
  eq(get("arguments.length"), 1),
]);
const predicateOf = (context) => switchCase([negated(context), get("arguments.0"), identity]);

const branches = get("arguments.0.elements");
const matches = (context) => and([
  calls(context)("switchCase"),
  eq(get("arguments.0.type"), "ArrayExpression"),
  eq(get("arguments.0.elements.length"), 3),
  pipe(branches, first, predicateOf(context), unary(context)),
  pipe(branches, get(1), unary(context)),
  pipe(branches, get(2), unary(context)),
  pipe(branches, callProp("slice", 1), filter(isIdentity(context)), eq(size, 1)),
]);

// A negated predicate swaps the helper: switchCase([not(p), identity, f]) is when(p, f).
const messageIdOf = (context) => pipe(
  all([pipe(first, negated(context)), pipe(get(1), isIdentity(context))]),
  ([inverted, skip]) => eq(inverted, skip),
  switchCase([identity, () => "when", () => "unless"]),
);
const transformOf = (context) => switchCase([pipe(get(1), isIdentity(context)), get(2), get(1)]);
const text = (context) => (node) => context.sourceCode.getText(node);

const report = (context) => pipe(
  all({
    node: identity,
    messageId: pipe(branches, messageIdOf(context)),
    data: pipe(branches, all({
      predicate: pipe(first, predicateOf(context), text(context)),
      transform: pipe(transformOf(context), text(context)),
    })),
  }),
  (descriptor) => context.report(descriptor),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer when or unless for a unary switchCase with an identity branch" },
    schema: [],
    messages: {
      when: "Use when({{predicate}}, {{transform}}) from rubico/x/when.js.",
      unless: "Use unless({{predicate}}, {{transform}}) from rubico/x/unless.js.",
    },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(matches(context), report(context)),
  }),
};
