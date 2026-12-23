import { and, eq, every, get, isEmpty, isIn, not, or, pipe, switchCase, tap } from "riocuru";
import { calls } from "./bindings.js";
import { hasRefInRange } from "./stageReferences.js";

const isThunk = and(eq(get("type"), "ArrowFunctionExpression"), pipe(get("params"), isEmpty));

// The parameter is read inside the cases, so the thunks close over it.
const casesReadParam = (context) => (node) => pipe(
  node,
  (arrow) => context.sourceCode.getDeclaredVariables(arrow),
  hasRefInRange(node.body.callee.range),
);

// (x) => switchCase(() => p(x), () => f(x), () => g(x))()
const runsThunks = (context) => and(
  not(get("async")),
  eq(get("params.length"), 1),
  pipe(get("params.0.type"), isIn(["Identifier", "ObjectPattern"])),
  eq(get("body.type"), "CallExpression"),
  pipe(get("body.arguments"), isEmpty),
  eq(get("body.callee.type"), "CallExpression"),
  pipe(get("body.callee"), calls(context)("switchCase")),
  pipe(get("body.callee.arguments"), every(or(isThunk, eq(get("type"), "Literal")))),
  casesReadParam(context),
);

// ({ x }) => ..., or ({ x: y }) => ...: one field, without a default
const readsOneField = and(
  eq(get("type"), "ObjectPattern"),
  eq(get("properties.length"), 1),
  eq(get("properties.0.type"), "Property"),
  not(get("properties.0.computed")),
  eq(get("properties.0.key.type"), "Identifier"),
  eq(get("properties.0.value.type"), "Identifier"),
);

const messageIdOf = pipe(
  get("params.0"),
  switchCase(eq(get("type"), "Identifier"), "input", readsOneField, "field", "fields"),
);

const report = (context) => (node) => context.report({
  node,
  messageId: messageIdOf(node),
  data: { field: pipe(node, get("params.0.properties.0.key.name")) },
});

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Pass the input to switchCase instead of closing over it with () => ... cases and calling the result with ()",
    },
    schema: [],
    messages: {
      input: "Let switchCase receive the input: switchCase(predicate, onTrue, fallback), without () => ... cases and the final ().",
      field: 'Let switchCase receive the field: pipe(get("{{field}}"), switchCase(predicate, onTrue, fallback)), without () => ... cases and the final ().',
      fields: "Let switchCase receive the input: each case reads its own fields, as in pipe(get(\"a\"), predicate), without () => ... cases and the final ().",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(runsThunks(context), report(context)),
  }),
};
