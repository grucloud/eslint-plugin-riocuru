import rubico from "rubico";
import { isFunctionArg, isPipe } from "./bindings.js";

const { and, eq, get, pipe, tap } = rubico;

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
        isPipe(context),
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
