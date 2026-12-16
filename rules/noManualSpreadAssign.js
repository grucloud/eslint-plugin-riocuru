import rubico from "rubico";
import find from "rubico/x/find.js";

const { and, eq, get, pipe, some, tap } = rubico;

const findRestParam = pipe([
  get("params.0.properties"),
  find(eq(get("type"), "RestElement")),
]);

const hasMatchingSpread = (restName) =>
  some(
    and([
      eq(get("type"), "SpreadElement"),
      eq(get("argument.type"), "Identifier"),
      eq(get("argument.name"), restName),
    ]),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow destructuring ...rest and spreading it back into a returned object; use Rubico assign({ ... })",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("body.type"), "ObjectExpression"),
        findRestParam,
        (node) =>
          pipe(node, [
            get("body.properties"),
            hasMatchingSpread(findRestParam(node).argument.name),
          ]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Use Rubico assign({ ... }) instead of destructuring ...{{rest}} and spreading it back into a new object.",
          data: { rest: findRestParam(node).argument.name },
        }),
    ),
  }),
};
