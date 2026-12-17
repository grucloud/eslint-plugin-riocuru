import rubico from "rubico";
import isEmpty from "rubico/x/isEmpty.js";
import last from "rubico/x/last.js";
import { calls } from "./bindings.js";

const { and, eq, get, or, pipe, tap } = rubico;

// {} or []: defaults that fill nothing
const emptyLiteral = or([
  and([eq(get("type"), "ObjectExpression"), pipe(get("properties"), isEmpty)]),
  and([eq(get("type"), "ArrayExpression"), pipe(get("elements"), isEmpty)]),
]);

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
      and([
        calls(context)("defaultsDeep"),
        or([eq(get("arguments.length"), 1), eq(get("arguments.length"), 2)]),
        pipe(get("arguments"), last, emptyLiteral),
      ]),
      (node) => context.report({ node, messageId: "empty" }),
    ),
  }),
};
