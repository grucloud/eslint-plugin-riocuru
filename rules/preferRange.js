import { and, eq, get, not, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";
import { method } from "./collectionPatterns.js";
import { reportWith } from "./report.js";

const lengthOnly = and(
  eq(get("type"), "ObjectExpression"),
  eq(get("properties.length"), 1),
  eq(get("properties.0.computed"), false),
  eq(get("properties.0.kind"), "init"),
  eq(get("properties.0.key.name"), "length"),
);

const returnsIndex = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 2),
  eq(get("params.0.type"), "Identifier"),
  eq(get("params.1.type"), "Identifier"),
  eq(get("body.type"), "Identifier"),
  eq(get("body.name"), get("params.1.name")),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Generate consecutive integer indices with range" },
    schema: [],
    messages: { prefer: "For an integer length, use range(0, length) or pipe(length, range(0)) from riocuru." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=2]": tap.if(and(
      method("from"),
      eq(get("callee.object.name"), "Array"),
      pipe(get("callee.object"), not(definition(context))),
      pipe(get("arguments.0"), lengthOnly),
      pipe(get("arguments.1"), returnsIndex),
    ), reportWith(context)({ messageId: "prefer" })),
  }),
};
