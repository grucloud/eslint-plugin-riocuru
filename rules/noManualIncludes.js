import { and, eq, get, identity, isEmpty, not, pipe, switchCase, tap } from "riocuru";
import { calls, isPipe } from "./bindings.js";

const arraySource = switchCase(
  eq(get("type"), "ArrayExpression"),
  identity,
  and(
    eq(get("type"), "ArrowFunctionExpression"),
    pipe(get("params"), isEmpty),
    eq(get("body.type"), "ArrayExpression"),
  ),
  get("body"),
  undefined,
);

const isPipedArrayIncludes = (context) =>
  and(
    isPipe(context),
    eq(get("arguments.length"), 2),
    pipe(get("arguments.0"), arraySource, Boolean),
    pipe(
      get("arguments.1"),
      and(
        eq(get("type"), "CallExpression"),
        calls(context)("includes"),
        eq(get("arguments.length"), 1),
      ),
    ),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Use isIn([...]) or eq(...) instead of (x) => [...].includes(x) or pipe([...], includes(x))",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "MemberExpression"),
        not(get("body.callee.computed")),
        eq(get("body.callee.object.type"), "ArrayExpression"),
        eq(get("body.callee.property.type"), "Identifier"),
        eq(get("body.callee.property.name"), "includes"),
        eq(get("body.arguments.length"), 1),
        eq(get("body.arguments.0.type"), "Identifier"),
        (node) => pipe(node, eq(get("body.arguments.0.name"), node.params[0].name)),
      ),
      (node) =>
        context.report({
          node,
          message:
            "Use isIn([...]) from riocuru instead of ({{param}}) => [...].includes({{param}}).",
          data: { param: node.params[0].name },
        }),
    ),
    CallExpression: tap.if(isPipedArrayIncludes(context), (node) =>
      context.report({
        node,
        message: pipe(
          node,
          get("arguments.0"),
          arraySource,
          switchCase(
            eq(get("elements.length"), 1),
            "Use eq(...) from riocuru instead of piping a single-element array into includes(...).",
            "Use isIn([...]) from riocuru instead of piping a literal array into includes(...).",
          ),
        ),
      }),
    ),
  }),
};
