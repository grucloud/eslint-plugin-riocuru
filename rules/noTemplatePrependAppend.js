import rubico from "rubico";
import identity from "rubico/x/identity.js";

const { and, eq, get, gt, pipe, switchCase, tap } = rubico;

const reportWith = (context) => (message) => (node) =>
  context.report({
    node,
    message,
    data: { param: node.params[0].name },
  });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer prepend(...) and append(...) from rubico/x over prefix/suffix template literal arrows",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "TemplateLiteral"),
        eq(get("body.expressions.length"), 1),
        eq(get("body.expressions.0.type"), "Identifier"),
        (node) => pipe(node, [eq(get("body.expressions.0.name"), node.params[0].name)]),
        eq(get("body.quasis.length"), 2),
      ]),
      switchCase([
        and([
          gt(get("body.quasis.0.value.raw.length"), 0),
          eq(get("body.quasis.1.value.raw.length"), 0),
        ]),
        reportWith(context)(
          "Use prepend(...) from rubico/x/prepend.js instead of ({{param}}) => `...${{{param}}}`.",
        ),
        and([
          eq(get("body.quasis.0.value.raw.length"), 0),
          gt(get("body.quasis.1.value.raw.length"), 0),
        ]),
        reportWith(context)(
          "Use append(...) from rubico/x/append.js instead of ({{param}}) => `${{{param}}}...`.",
        ),
        identity,
      ]),
    ),
  }),
};
