import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import when from "rubico/x/when.js";

const { and, eq, get, pipe, switchCase } = rubico;

const PREDICATES = new Map([
  ["string", "isString"],
  ["function", "isFunction"],
  ["object", "isObject"],
]);

const GENERIC = "Avoid typeof; use type predicates from riocuru (isString, isFunction, isObject, etc.).";

const hasPredicate = (value) => PREDICATES.has(value);

// The type string compared with typeof, on either side of ==, ===, != or !==, when Rubico has its predicate.
const comparedType = (node) =>
  pipe(
    node,
    switchCase([eq(get("parent.left"), node), get("parent.right"), get("parent.left")]),
    switchCase([and([eq(get("type"), "Literal"), pipe(get("value"), hasPredicate)]), get("value"), () => undefined]),
  );

const isTypeComparison = and([
  eq(get("parent.type"), "BinaryExpression"),
  pipe(get("parent.operator"), isIn(["==", "===", "!=", "!=="])),
  comparedType,
]);

const negates = pipe(get("parent.operator"), isIn(["!=", "!=="]));

const predicateOf = (node) =>
  pipe(
    node,
    comparedType,
    (type) => PREDICATES.get(type),
    when(() => negates(node), (name) => `not(${name})`),
  );

const typeReport = (node) => ({
  node: node.parent,
  message: 'Use riocuru {{predicate}} instead of typeof {{operator}} "{{type}}".',
  data: { predicate: predicateOf(node), operator: node.parent.operator, type: comparedType(node) },
});

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow typeof checks; use riocuru type predicates (isString, isFunction, isObject, etc.)",
    },
    schema: [],
  },
  create: (context) => ({
    'UnaryExpression[operator="typeof"]': pipe(
      switchCase([isTypeComparison, typeReport, (node) => ({ node, message: GENERIC })]),
      (descriptor) => context.report(descriptor),
    ),
  }),
};
