import { reportWith } from "./report.js";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline negation arrows (=> !...); wrap predicates with riocuru not(...)",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="UnaryExpression"][body.operator="!"]': reportWith(context)({
      message: "Avoid inline negation arrow (=> !...); wrap the predicate with riocuru not(...).",
    }),
  }),
};
