import { and, eq, get, not, or, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";
import { reportTo } from "./report.js";
import { method } from "./collectionPatterns.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use min or max for numeric collections" },
    schema: [],
    messages: { prefer: "Use {{name}} from riocuru for numeric values without spreading them into a function call." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and(
        eq(get("arguments.0.type"), "SpreadElement"),
        eq(get("callee.object.name"), "Math"),
        pipe(get("callee.object"), not(definition(context))),
        or(method("min"), method("max")),
      ),
      pipe(
        (node) => ({ node, messageId: "prefer", data: { name: node.callee.property.name } }),
        reportTo(context),
      ),
    ),
  }),
};
