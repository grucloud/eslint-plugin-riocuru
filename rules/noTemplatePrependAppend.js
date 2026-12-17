import rubico from "rubico";
import first from "rubico/x/first.js";
import identity from "rubico/x/identity.js";
import last from "rubico/x/last.js";

const { and, eq, get, gt, or, pipe, switchCase, tap } = rubico;

// Whether the expression at an edge of the template, first or last, is the parameter
const isParamAt = (edge) => (node) =>
  pipe(node, get("body.expressions"), edge, and([eq(get("type"), "Identifier"), eq(get("name"), node.params[0].name)]));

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
        gt(get("body.quasis.length"), 1),
        // The parameter is in the template once: other values are captured ones, such as `${x}/${prefix}`
        pipe(
          (node) => context.sourceCode.getDeclaredVariables(node),
          first,
          get("references.length"),
          eq(identity, 1),
        ),
      ]),
      switchCase([
        and([
          isParamAt(last),
          pipe(get("body.quasis"), last, eq(get("value.raw"), "")),
          or([gt(get("body.quasis.length"), 2), gt(get("body.quasis.0.value.raw.length"), 0)]),
        ]),
        reportWith(context)(
          "Use prepend(...) from rubico/x/prepend.js instead of ({{param}}) => `...${{{param}}}`.",
        ),
        and([
          isParamAt(first),
          eq(get("body.quasis.0.value.raw"), ""),
          or([gt(get("body.quasis.length"), 2), gt(get("body.quasis.1.value.raw.length"), 0)]),
        ]),
        reportWith(context)(
          "Use append(...) from rubico/x/append.js instead of ({{param}}) => `${{{param}}}...`.",
        ),
        identity,
      ]),
    ),
  }),
};
