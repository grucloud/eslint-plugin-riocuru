import { reportTo } from "./report.js";
import { and, eq, get, isIn, lte, not, or, pipe, switchCase, tap } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";
import { hasRefInRange } from "./stageReferences.js";

const isNestedCall = and(
  eq(get("type"), "CallExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe(get("arguments.length"), lte(Number, 1)),
  not(eq(get("arguments.0.type"), "SpreadElement")),
);

const isObject = eq(get("type"), "ObjectExpression");

// isDeepEqual(a)({ ... }) compares two values: neither is the data of the other.
const comparesValues = (context) => pipe(get("callee.callee"), combinatorName(context), eq("isDeepEqual"));

const readsParam = (context) => (range) => pipe(
  get("parent"),
  (arrow) => context.sourceCode.getDeclaredVariables(arrow),
  hasRefInRange(range),
);

// (x) => f(a)({ b: x }): the object reads the parameter and f(a) does not, so all({ ... }) can build it.
// Other objects are often settings, as in compares(context)({ name: "eq" }).
const isBuiltFromInput = (context) => and(
  pipe(get("arguments.0"), isObject),
  not(comparesValues(context)),
  eq(get("parent.type"), "ArrowFunctionExpression"),
  eq(get("parent.params.length"), 1),
  (node) => pipe(node, eq(get("parent.body"), node)),
  (node) => pipe(node, readsParam(context)(node.arguments[0].range)),
  not((node) => pipe(node, readsParam(context)(node.callee.range))),
);

// f(a)(g(x)) and (x) => f(a)({ b: x }): a configured function called on the result of another call, or
// on an object built from the input, read inside out. riocuru combinators, switchCase(...)(x), are
// no-data-last-combinator's.
export const isNestedCurriedCall = (context) =>
  and(
    eq(get("callee.type"), "CallExpression"),
    eq(get("callee.callee.type"), "Identifier"),
    not(pipe(get("callee.callee"), combinatorName(context), isIn(COMBINATORS))),
    eq(get("arguments.length"), 1),
    or(pipe(get("arguments.0"), isNestedCall), isBuiltFromInput(context)),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Pipe a value through g, then f(a), instead of calling f(a)(g(x)), and build an object from the input with all, then f(a), instead of (x) => f(a)({ b: x })" },
    schema: [],
    messages: {
      nested: "Use pipe(…, {{inner}}, {{outer}}(…)) instead of {{outer}}(…)({{inner}}(…)).",
      build: "Use pipe(all({ … }), {{outer}}(…)) instead of {{outer}}(…)({ … }).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isNestedCurriedCall(context), pipe((node) => ({
        node,
        messageId: pipe(node, switchCase(pipe(get("arguments.0"), isObject), "build", "nested")),
        data: { outer: node.callee.callee.name, inner: pipe(node, get("arguments.0.callee.name")) },
      }), reportTo(context)),
    ),
  }),
};
