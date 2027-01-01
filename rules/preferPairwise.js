import { pairVisitor } from "./pairPatterns.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use pairwise for adjacent array items" },
    schema: [],
    messages: {
      prefer: "Use pipe({{source}}, pairwise) from riocuru for adjacent [previous, current] pairs.",
    },
  },
  create: pairVisitor(true),
};
