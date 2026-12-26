import { reportTo } from "./report.js";
import { and, eq, get, isEmpty, last, or, pipe, tap } from "riocuru";
import { calls } from "./bindings.js";

// {} or []: defaults that fill nothing
const emptyLiteral = or(
  and(eq(get("type"), "ObjectExpression"), pipe(get("properties"), isEmpty)),
  and(eq(get("type"), "ArrayExpression"), pipe(get("elements"), isEmpty)),
);

// defaultsDeep(defaults) or defaultsDeep(data, defaults): the defaults come last.
export default {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow defaultsDeep with empty defaults, which only copies the object" },
    schema: [],
    messages: {
      empty:
        "defaultsDeep with empty defaults adds nothing: it only makes a shallow copy. Use identity, or the data itself.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        calls(context)("defaultsDeep"),
        or(eq(get("arguments.length"), 1), eq(get("arguments.length"), 2)),
        pipe(get("arguments"), last, emptyLiteral),
      ),
      pipe((node) => ({ node, messageId: "empty" }), reportTo(context)),
    ),
  }),
};
