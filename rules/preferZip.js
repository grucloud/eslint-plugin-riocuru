import { pairVisitor } from "./pairPatterns.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Consider zip for arrays paired by index" },
    schema: [],
    messages: {
      prefer: "Consider pipe({{other}}, zip({{source}})) from riocuru. zip stops at the shorter array, while map keeps the length of {{source}}.",
    },
  },
  create: pairVisitor(false),
};
