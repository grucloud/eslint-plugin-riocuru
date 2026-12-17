import rubico from "rubico";
import { lengthComparison } from "./countSelectors.js";

const { not, tap } = rubico;

// A length compared with 0 belongs to prefer-is-empty.
const reportStrict = (context) => (message) =>
  tap.if(not(lengthComparison), (node) => context.report({ node, message }));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline ===, !==, <, <=, > and >=; compare with Rubico eq, lt, lte, gt or gte",
    },
    schema: [],
  },
  create: (context) => ({
    'BinaryExpression[operator="==="]': reportStrict(context)(
      "Avoid inline ===; compare with Rubico eq(left, right).",
    ),
    'BinaryExpression[operator="!=="]': reportStrict(context)(
      "Avoid inline !==; compare with Rubico not(eq(left, right)).",
    ),
    'BinaryExpression[operator="<"]': reportStrict(context)(
      "Avoid inline <; compare with Rubico lt(left, right).",
    ),
    'BinaryExpression[operator="<="]': reportStrict(context)(
      "Avoid inline <=; compare with Rubico lte(left, right).",
    ),
    'BinaryExpression[operator=">"]': reportStrict(context)(
      "Avoid inline >; compare with Rubico gt(left, right).",
    ),
    'BinaryExpression[operator=">="]': reportStrict(context)(
      "Avoid inline >=; compare with Rubico gte(left, right).",
    ),
  }),
};
