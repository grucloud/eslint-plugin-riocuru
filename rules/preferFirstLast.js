import rubico from "rubico";
import { calls } from "./bindings.js";

const { and, eq, get, not, or, pipe, switchCase, tap } = rubico;

const zero = eq(get("value"), 0);
const negativeOne = and([eq(get("operator"), "-"), eq(get("argument.value"), 1)]);
const edgeIndex = or([zero, negativeOne]);
const zeroKey = or([zero, eq(get("value"), "0")]);
const firstPath = or([
  zeroKey,
  and([eq(get("elements.length"), 1), pipe(get("elements.0"), zeroKey)]),
]);

// The method rules defer these calls so they never recommend callProp("at", -1).
export const edgeAt = and([
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  eq(get("callee.property.name"), "at"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), edgeIndex),
]);

// xs.filter(p).at(0) is reported by prefer-find, which suggests find(p).
const atAfterFilter = and([
  eq(get("callee.object.type"), "CallExpression"),
  eq(get("callee.object.callee.property.name"), "filter"),
  eq(get("arguments.0.value"), 0),
]);

const callPropAt = (context) => and([
  eq(get("arguments.length"), 2),
  eq(get("arguments.0.value"), "at"),
  pipe(get("arguments.1"), edgeIndex),
  calls(context)("callProp"),
]);

const firstGet = (context) => and([
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), firstPath),
  calls(context)("get"),
]);

// Match only unary selectors. Ordinary indexing can be a write or part of a larger expression.
const lastIndex = (node) => pipe(node,
  get("body.property"),
  and([
    eq(get("operator"), "-"),
    eq(get("right.value"), 1),
    eq(get("left.object.name"), node.params[0].name),
    not(get("left.computed")),
    eq(get("left.property.name"), "length"),
  ]),
);

const selector = and([
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "MemberExpression"),
  get("body.computed"),
  (node) => pipe(node, eq(get("body.object.name"), node.params[0].name)),
  or([pipe(get("body.property"), zeroKey), lastIndex]),
]);

const report = (context, helper) => (node) => context.report({
  node,
  messageId: "prefer",
  data: { helper },
});

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico first and last for first and last element selectors" },
    schema: [],
    messages: { prefer: "Use {{helper}} from rubico/x/{{helper}}.js to select the {{helper}} element." },
  },
  create: (context) => ({
    CallExpression: tap.if(
      or([firstGet(context), callPropAt(context), and([edgeAt, not(atAfterFilter)])]),
      switchCase([
        or([pipe(get("arguments.0"), negativeOne), pipe(get("arguments.1"), negativeOne)]),
        report(context, "last"),
        report(context, "first"),
      ]),
    ),
    ArrowFunctionExpression: tap.if(selector, switchCase([
      lastIndex, report(context, "last"),
      report(context, "first"),
    ])),
  }),
};
