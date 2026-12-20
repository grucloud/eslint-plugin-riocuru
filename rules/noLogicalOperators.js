import { and, eq, get, unless } from "riocuru";

const reportLogical = (context) => (message) => (node) =>
  context.report({ node, message });

// { ...(a && { b }) } builds an object, it composes no predicate. Spreading false into an object adds nothing,
// where spreading it into an array throws: only an object spread of an object literal is allowed.
const isConditionalSpread = and(
  eq(get("parent.type"), "SpreadElement"),
  eq(get("parent.parent.type"), "ObjectExpression"),
  eq(get("right.type"), "ObjectExpression"),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline && and || logical operators; compose predicates with riocuru and/or",
    },
    schema: [],
  },
  create: (context) => ({
    'LogicalExpression[operator="&&"]': unless(
      isConditionalSpread,
      reportLogical(context)("Avoid inline &&; compose predicates with riocuru and(...)."),
    ),
    'LogicalExpression[operator="||"]': reportLogical(context)(
      "Avoid inline ||; compose predicates with riocuru or(...) (or use ?? for nullish defaults).",
    ),
  }),
};
