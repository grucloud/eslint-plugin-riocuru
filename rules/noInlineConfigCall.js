import { and, eq, get, isIn, lt, not, pipe, tap } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";
import { isNestedCurriedCall } from "./noNestedCurriedCall.js";
import { reportTo } from "./report.js";

const isMultiline = lt(get("loc.start.line"), get("loc.end.line"));

const isLongObject = and(eq(get("type"), "ObjectExpression"), isMultiline);

// f({ a, b })(x), with the object over several lines: x is lost after it. An object on one line reads
// well, f({ a })(x). riocuru combinators are no-data-last-combinator's.
const isInlineConfigCall = (context) => and(
  eq(get("callee.type"), "CallExpression"),
  eq(get("callee.callee.type"), "Identifier"),
  eq(get("callee.arguments.length"), 1),
  pipe(get("callee.arguments.0"), isLongObject),
  // applyTo passes a single argument
  eq(get("arguments.length"), 1),
  not(eq(get("arguments.0.type"), "SpreadElement")),
  not(pipe(get("callee.callee"), combinatorName(context), isIn(COMBINATORS))),
  not(isNestedCurriedCall(context)),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow calling a function on data after an inline object over several lines, f({ … })(x)" },
    schema: [],
    messages: {
      inline: "Build the object first, pipe({ … }, {{name}}, applyTo(x)), or start from the data, pipe(x, {{name}}({ … })), instead of {{name}}({ … })(x).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isInlineConfigCall(context), pipe((node) => ({
        node,
        messageId: "inline",
        data: { name: node.callee.callee.name },
      }), reportTo(context)),
    ),
  }),
};
