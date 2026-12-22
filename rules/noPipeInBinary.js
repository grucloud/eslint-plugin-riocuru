import { and, eq, get, tap } from "riocuru";
import { isEagerPipe } from "./bindings.js";

const inBinary = eq(get("parent.type"), "BinaryExpression");

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Compute an eager pipe(...) in a preceding stage instead of inside a binary expression" },
    schema: [],
    messages: {
      noPipeInBinary: "Compute this pipe(...) in a preceding stage instead of inside a binary expression.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(inBinary, isEagerPipe(context)),
      (node) => context.report({ node, messageId: "noPipeInBinary" }),
    ),
  }),
};
