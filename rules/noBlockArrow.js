import { reportTo } from "./report.js";
import { isThrowOnly } from "./throwOnly.js";
import { and, eq, every, get, not, or, pipe, tap, isNotEmpty } from "riocuru";

// A block of statements run for their effects, such as asserts and logs, has nothing to compose.
const isEffectsOnly = pipe(get("body.body"), and(isNotEmpty, every(eq(get("type"), "ExpressionStatement"))));

const isAllowed = or(isEffectsOnly, pipe(get("body"), isThrowOnly));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow block-bodied arrow functions, except a block of expression statements or a single throw",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="BlockStatement"]': tap.if(not(isAllowed), pipe((node) => ({
        node,
        message: "Use an expression body or extract stages instead of a block arrow function.",
      }), reportTo(context)),
    ),
  }),
};
