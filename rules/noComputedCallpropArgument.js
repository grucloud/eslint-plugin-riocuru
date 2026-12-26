import { reportTo } from "./report.js";
import { and, eq, forEach, get, isIn, not, or, pipe, some, switchCase, tap } from "riocuru";
import { calls } from "./bindings.js";

// A callback is a value. Its body runs later, so never descend into it.
const isValue = isIn([
  "Identifier",
  "Literal",
  "ThisExpression",
  "Super",
  "ArrowFunctionExpression",
  "FunctionExpression",
]);

export const isComputedArgument = (node) =>
  pipe(node,
    switchCase(
      not(Boolean),
      false, // Array holes.
      pipe(get("type"), isValue),
      false,
      // A template or a RegExp built from values: computed only when a part holds a call.
      eq(get("type"), "TemplateLiteral"),
      pipe(get("expressions"), some(isComputedArgument)),
      and(eq(get("type"), "NewExpression"), eq(get("callee.type"), "Identifier"), eq(get("callee.name"), "RegExp")),
      pipe(get("arguments"), some(isComputedArgument)),
      and(eq(get("type"), "UnaryExpression"), pipe(get("operator"), isIn(["+", "-"]))),
      pipe(get("argument"), isComputedArgument),
      and(
        eq(get("type"), "BinaryExpression"),
        pipe(get("operator"), isIn(["+", "-", "*", "/", "%", "**"])),
      ),
      or(pipe(get("left"), isComputedArgument), pipe(get("right"), isComputedArgument)),
      eq(get("type"), "ObjectExpression"),
      pipe(get("properties"), some(isComputedArgument)),
      eq(get("type"), "ArrayExpression"),
      pipe(get("elements"), some(isComputedArgument)),
      eq(get("type"), "Property"),
      or(
        and(get("computed"), pipe(get("key"), isComputedArgument)),
        pipe(get("value"), isComputedArgument),
      ),
      eq(get("type"), "SpreadElement"),
      pipe(get("argument"), isComputedArgument),
      eq(get("type"), "ChainExpression"),
      pipe(get("expression"), isComputedArgument),
      eq(get("type"), "MemberExpression"),
      or(
        pipe(get("object"), isComputedArgument),
        and(get("computed"), pipe(get("property"), isComputedArgument)),
      ),
      true,
    ),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Resolve computed callProp arguments in preceding pipeline stages" },
    schema: [],
    messages: {
      computed: "Resolve this argument in a pipeline stage before passing it to callProp.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      calls(context)("callProp"),
      pipe(
        get("arguments"),
        forEach(
          tap.if(isComputedArgument, pipe((node) => ({ node, messageId: "computed" }), reportTo(context))),
        ),
      ),
    ),
  }),
};
