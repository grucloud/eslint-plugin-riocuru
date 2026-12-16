import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { and, eq, get, not, or, pipe, some, switchCase, tap } = rubico;

const isFuncExprType = isIn(["ArrowFunctionExpression", "FunctionExpression"]);

const findVariable = (name) => (scope) =>
  pipe(scope, [
    switchCase([
      not(Boolean),
      () => null,
      (s) => s.set.get(name),
      (s) => s.set.get(name),
      pipe([get("upper"), findVariable(name)]),
    ]),
  ]);

const isFunctionDef = and([
  Boolean,
  pipe([
    get("defs"),
    some(
      or([
        eq(get("type"), "FunctionName"),
        and([eq(get("type"), "Variable"), pipe([get("node.init.type"), isFuncExprType])]),
      ]),
    ),
  ]),
]);

const isFunctionArg = (context) =>
  or([
    pipe([get("type"), isFuncExprType]),
    and([
      eq(get("type"), "Identifier"),
      (node) =>
        pipe(node, [
          (n) => context.sourceCode.getScope(n),
          findVariable(node.name),
          isFunctionDef,
        ]),
    ]),
  ]);

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow eager pipe(fn, [...]) where the first argument is a function (it composes instead of running)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "Identifier"),
        eq(get("callee.name"), "pipe"),
        eq(get("arguments.length"), 2),
        eq(get("arguments.1.type"), "ArrayExpression"),
        pipe([get("arguments.0"), isFunctionArg(context)]),
      ]),
      (node) =>
        context.report({
          node: node.arguments[0],
          message:
            "Eager pipe(fn, [...]) composes instead of running when the first argument is a function; use pipe([fn, ...])() or name the pipeline and call it.",
        }),
    ),
  }),
};
