import rubico from "rubico";
import identity from "rubico/x/identity.js";
import isString from "rubico/x/isString.js";
import when from "rubico/x/when.js";
import { calls, combinatorName } from "./bindings.js";
import { comparesZero, countSelector, lengthComparison, lengthGet, lengthNegation } from "./countSelectors.js";

const { and, eq, get, or, pipe, switchCase, tap } = rubico;

const count = (context) => or([
  pipe(combinatorName(context), eq(identity, "size")),
  lengthGet(context),
  and([eq(get("type"), "ArrowFunctionExpression"), countSelector]),
]);

const reportKind = ({ context, kindOf }) => (node) =>
  pipe(node, kindOf, when(isString, (messageId) => context.report({ node, messageId })));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer isEmpty and not(isEmpty) for comparisons of collection counts with zero" },
    schema: [],
    messages: {
      empty: "Use isEmpty from rubico/x/isEmpty.js to check for an empty collection.",
      nonempty: "Use not(isEmpty) with isEmpty from rubico/x/isEmpty.js to check for a nonempty collection.",
    },
  },
  create: (context) => ({
    "CallExpression[arguments.length=2]": tap.if(
      and([comparesZero(context), pipe(get("arguments.0"), count(context))]),
      switchCase([
        calls(context)("eq"),
        (node) => context.report({ node, messageId: "empty" }),
        (node) => context.report({ node, messageId: "nonempty" }),
      ]),
    ),
    BinaryExpression: reportKind({ context, kindOf: lengthComparison }),
    'UnaryExpression[operator="!"]': reportKind({ context, kindOf: lengthNegation }),
  }),
};
