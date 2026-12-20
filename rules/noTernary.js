import { reportWith } from "./report.js";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow ternary expressions (? :); branch with riocuru switchCase(...)",
    },
    schema: [],
  },
  create: (context) => ({
    ConditionalExpression: reportWith(context)({
      message: "Avoid ternary (? :); branch with riocuru switchCase(...).",
    }),
  }),
};
