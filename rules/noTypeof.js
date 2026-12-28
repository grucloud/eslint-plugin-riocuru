import { lookup } from "./lookup.js";
import { reportTo } from "./report.js";
import { and, eq, get, isIn, pipe, switchCase, tap, when } from "riocuru";

const PREDICATES = new Map([
  ["string", "isString"],
  ["function", "isFunction"],
  ["object", "isObject"],
]);

const hasPredicate = (value) => PREDICATES.has(value);

// The type string compared with typeof, on either side of ==, ===, != or !==, when riocuru has its predicate.
const comparedType = (node) =>
  pipe(
    node,
    switchCase(eq(get("parent.left"), node), get("parent.right"), get("parent.left")),
    switchCase(and(eq(get("type"), "Literal"), pipe(get("value"), hasPredicate)), get("value"), undefined),
  );

// The other types, such as "number" and "bigint", have no predicate.
const hasNamedPredicate = and(
  eq(get("parent.type"), "BinaryExpression"),
  pipe(get("parent.operator"), isIn(["==", "===", "!=", "!=="])),
  comparedType,
);

const negates = pipe(get("parent.operator"), isIn(["!=", "!=="]));

const predicateOf = (node) =>
  pipe(
    node,
    comparedType,
    lookup(PREDICATES),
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
      description: "Disallow comparing typeof with \"string\", \"function\" or \"object\"; use riocuru isString, isFunction or isObject",
    },
    schema: [],
  },
  create: (context) => ({
    'UnaryExpression[operator="typeof"]': tap.if(hasNamedPredicate, pipe(typeReport, reportTo(context))),
  }),
};
