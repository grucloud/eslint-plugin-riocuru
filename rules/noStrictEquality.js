import rubico from "rubico";
import { lengthComparison } from "./countSelectors.js";

const { not, tap } = rubico;

// A comparison is a stage even with two values: gt(a, b) returns a function, which is truthy, and
// gt(a, b)() compares. A length compared with 0 belongs to prefer-is-empty.
const reportStrict = (context) => ({ op, call }) =>
  tap.if(not(lengthComparison), (node) =>
    context.report({
      node,
      message: "Avoid inline {{op}}; compare with riocuru {{call}}, a stage: with two values, call it, {{call}}().",
      data: { op, call },
    }),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline ===, !==, <, <=, > and >=; compare with riocuru eq, lt, lte, gt or gte",
    },
    schema: [],
  },
  create: (context) => ({
    'BinaryExpression[operator="==="]': reportStrict(context)({ op: "===", call: "eq(left, right)" }),
    'BinaryExpression[operator="!=="]': reportStrict(context)({ op: "!==", call: "not(eq(left, right))" }),
    'BinaryExpression[operator="<"]': reportStrict(context)({ op: "<", call: "lt(left, right)" }),
    'BinaryExpression[operator="<="]': reportStrict(context)({ op: "<=", call: "lte(left, right)" }),
    'BinaryExpression[operator=">"]': reportStrict(context)({ op: ">", call: "gt(left, right)" }),
    'BinaryExpression[operator=">="]': reportStrict(context)({ op: ">=", call: "gte(left, right)" }),
  }),
};
