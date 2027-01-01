import { and, eq, get, not, pipe, tap } from "riocuru";
import { calls } from "./bindings.js";
import { oneArgument } from "./collectionPatterns.js";
import { reportTo } from "./report.js";

// Only forward a named transform of the key. The second element must be the original value.
const renamesKey = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "ArrayPattern"),
  eq(get("params.0.elements.length"), 2),
  eq(get("params.0.elements.0.type"), "Identifier"),
  eq(get("params.0.elements.1.type"), "Identifier"),
  eq(get("body.type"), "ArrayExpression"),
  eq(get("body.elements.length"), 2),
  eq(get("body.elements.1.name"), get("params.0.elements.1.name")),
  eq(get("body.elements.0.type"), "CallExpression"),
  not(get("body.elements.0.optional")),
  eq(get("body.elements.0.callee.type"), "Identifier"),
  not(eq(get("body.elements.0.callee.name"), get("params.0.elements.0.name"))),
  not(eq(get("body.elements.0.callee.name"), get("params.0.elements.1.name"))),
  pipe(get("body.elements.0"), oneArgument),
  eq(get("body.elements.0.arguments.0.name"), get("params.0.elements.0.name")),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Consider mapKeys when only the entry key changes" },
    schema: [],
    messages: { prefer: "Consider mapKeys({{transform}}) from riocuru for objects or Maps. It passes the key, value and source and awaits new keys." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and(not(get("optional")), pipe(get("arguments.0"), renamesKey), calls(context)("map.entries")),
      pipe(
        (node) => ({
          node,
          messageId: "prefer",
          data: { transform: node.arguments[0].body.elements[0].callee.name },
        }),
        reportTo(context),
      ),
    ),
  }),
};
