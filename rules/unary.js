import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import { combinatorName, declaredValue, isFunctionArg, variableOf } from "./bindings.js";

const { and, eq, get, gt, not, or, pipe } = rubico;

// Whether a function reads one argument only. A Rubico combinator can pass more than the value to its
// callbacks: switchCase passes every argument, and filter passes the index and the array.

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

// A call to a local curried factory, such as const f = (cfg) => () => g(cfg), whose returned arrow fits: f(cfg)
export const factoryCall = ({ context, returned }) => and([
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe(get("callee"), declaredValue(context), and([
    eq(get("type"), "ArrowFunctionExpression"),
    pipe(get("body"), returned),
  ])),
]);
const unaryFactoryCall = (context) => factoryCall({ context, returned: unaryArrow });

const unaryValue = (context) => or([
  unaryArrow,
  and([
    eq(get("type"), "CallExpression"),
    pipe(get("callee"), combinatorName(context), unaryFactory),
    isFunctionArg(context),
  ]),
  unaryFactoryCall(context),
]);

// Host functions that read a second argument, unbound when the config does not declare them:
// in map(switchCase([p, fetch, identity])), fetch gets the index as its options.
const multiArgHost = isIn(["fetch", "structuredClone", "setTimeout", "setInterval", "setImmediate"]);

// switchCase forwards every argument to its functions, when and unless only the value.
export const unary = (context) => or([
  unaryValue(context),
  pipe(combinatorName(context), isIn([
    "identity", "isEmpty", "isString", "isObject", "isFunction",
    "size", "first", "last", "Boolean", "String", "Number", "Array.isArray",
    "isNaN", "isFinite", "parseFloat", "encodeURIComponent", "decodeURIComponent",
  ])),
  and([
    eq(get("type"), "Identifier"),
    or([
      // A global may be a value, which switchCase returns and when calls: only an unbound name stands for a function.
      and([not(variableOf(context)), not(pipe(get("name"), multiArgHost))]),
      pipe(declaredValue(context), unaryValue(context)),
    ]),
  ]),
]);
