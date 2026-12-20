import { reportWith } from "./report.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use functions, pipelines or factories instead of classes" },
    schema: [],
    messages: {
      noClass: "Replace this class with a function, a riocuru pipeline or a factory returning a plain object.",
    },
  },
  create: (context) => ({
    "ClassDeclaration, ClassExpression": reportWith(context)({
      messageId: "noClass",
    }),
  }),
};
