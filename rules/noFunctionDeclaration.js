import { reportWith } from "./report.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer expression-bodied arrows and pipelines to function declarations" },
    schema: [],
    messages: {
      declaration: "Replace the function declaration with a const arrow or a riocuru pipeline.",
    },
  },
  create: (context) => ({
    // An arrow cannot yield, so nothing can replace a generator.
    "FunctionDeclaration[generator=false]": reportWith(context)({
      messageId: "declaration",
    }),
  }),
};
