import { and, eq, get, not, or, tap } from "riocuru";
import { calls } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";
import { reportWith } from "./report.js";

const lineSeparator = and(
  oneArgument,
  eq(get("arguments.0.regex.pattern"), "\\r?\\n"),
  eq(get("arguments.0.regex.flags"), ""),
  not(get("optional")),
);

export const nativeLines = and(method("split"), lineSeparator);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Split LF and CRLF text with lines" },
    schema: [],
    messages: { prefer: "Use lines from riocuru to split LF and CRLF text, preserving blank lines." },
  },
  create: (context) => ({
    CallExpression: tap.if(and(
      lineSeparator,
      or(method("split"), calls(context)("split")),
    ), reportWith(context)({ messageId: "prefer" })),
  }),
};
