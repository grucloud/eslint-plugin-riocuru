import { and, eq, get, not, or, pipe, tap } from "riocuru";
import { FLIPPED, combinatorName, comparisons, isFunctionArg, isIdentity } from "./bindings.js";
import { lengthComparison } from "./countSelectors.js";
import { lookup } from "./lookup.js";

// A comparison is a stage even with two values: gt(a, b) returns a function, which is truthy, and
// gt(a, b)() compares. A length compared with 0 belongs to prefer-is-empty.
// assert(index >= 0) states an invariant: the comparison is the assertion, not a predicate to compose.
const isAssertArgument = and(
  eq(get("parent.type"), "CallExpression"),
  or(eq(get("parent.callee.name"), "assert"), eq(get("parent.callee.object.name"), "assert")),
);

const reportStrict = (context) => ({ op, call }) =>
  tap.if(and(not(lengthComparison), not(isAssertArgument)), (node) =>
    context.report({
      node,
      message: "Avoid inline {{op}}; compare with riocuru {{call}}, a stage: with two values, call it, {{call}}().",
      data: { op, call },
    }),
  );

// A single operand is the left one: eq(identity, x) is eq(x), and gte(identity, x) is lte(x).
// A function on the right belongs to no-two-fn-comparison.
const comparesIdentity = (context) => and(
  pipe(get("callee"), combinatorName(context), comparisons),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.0"), isIdentity(context)),
  not(eq(get("arguments.1.type"), "SpreadElement")),
  not(pipe(get("arguments.1"), isFunctionArg(context))),
);

const reportIdentity = (context) => (node) =>
  context.report({
    node,
    message: "Drop identity: write {{call}}({{value}}); a single operand is the left one.",
    data: {
      call: pipe(node, get("callee"), combinatorName(context), lookup(FLIPPED)),
      value: context.sourceCode.getText(node.arguments[1]),
    },
  });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline ===, !==, <, <=, > and >=; compare with riocuru eq, lt, lte, gt or gte, and write eq(value) or lte(value) instead of eq(identity, value) or gte(identity, value)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(comparesIdentity(context), reportIdentity(context)),
    'BinaryExpression[operator="==="]': reportStrict(context)({ op: "===", call: "eq(left, right)" }),
    'BinaryExpression[operator="!=="]': reportStrict(context)({ op: "!==", call: "not(eq(left, right))" }),
    'BinaryExpression[operator="<"]': reportStrict(context)({ op: "<", call: "lt(left, right)" }),
    'BinaryExpression[operator="<="]': reportStrict(context)({ op: "<=", call: "lte(left, right)" }),
    'BinaryExpression[operator=">"]': reportStrict(context)({ op: ">", call: "gt(left, right)" }),
    'BinaryExpression[operator=">="]': reportStrict(context)({ op: ">=", call: "gte(left, right)" }),
  }),
};
