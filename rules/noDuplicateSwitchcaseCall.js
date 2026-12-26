import { reportTo } from "./report.js";
import { and, eq, every, get, isEmpty, isIn, not, or, pipe, tap } from "riocuru";
import { calls, combinatorName, comparisons, isFunctionArg } from "./bindings.js";

const isNullaryArrow = and(
  eq(get("type"), "ArrowFunctionExpression"),
  pipe(get("params"), isEmpty),
);

const isValueComparison = (context) =>
  and(
    eq(get("type"), "CallExpression"),
    pipe(get("callee"), combinatorName(context), comparisons),
    eq(get("arguments.length"), 2),
    not(pipe(get("arguments.0"), isFunctionArg(context))),
    not(pipe(get("arguments.1"), isFunctionArg(context))),
  );

const isLogicalCombinator = (context) =>
  and(
    eq(get("type"), "CallExpression"),
    pipe(get("callee"), combinatorName(context), isIn(["and", "or", "not"])),
    pipe(get("arguments"), every((arg) => isInputIndependent(context)(arg))),
  );

const isInputIndependent = (context) =>
  or(isNullaryArrow, isValueComparison(context), isLogicalCombinator(context));

const isSingleArgCall = and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 1),
  eq(get("callee.type"), "Identifier"),
);

const sameBranchCallee = (node) =>
  pipe(node, eq(get("arguments.1.callee.name"), node.arguments[2].callee.name));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Factor out a shared curried function call when switchCase branches on an input-independent condition",
    },
    schema: [],
    messages: {
      duplicate:
        "Compute the argument before calling {{name}} once instead of switchCase(cond, {{name}}(a), {{name}}(b)).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        calls(context)("switchCase"),
        eq(get("arguments.length"), 3),
        pipe(get("arguments.0"), isInputIndependent(context)),
        pipe(get("arguments.1"), isSingleArgCall),
        pipe(get("arguments.2"), isSingleArgCall),
        sameBranchCallee,
      ),
      pipe((node) => ({
          node,
          messageId: "duplicate",
          data: { name: node.arguments[1].callee.name },
        }), reportTo(context)),
    ),
  }),
};
