import { and, eq, filter, first, flatMap, get, gt, identity, isIn, last, not, or, pipe, some, switchCase, tap, unless } from "riocuru";

const evaluatedAtCall = isIn(["CallExpression", "NewExpression", "AwaitExpression", "TaggedTemplateExpression"]);

// The child nodes of a node, from the parser's visitor keys
const childNodes = (visitorKeys) => (node) =>
  pipe(visitorKeys,
    get([node.type], []),
    flatMap((key) => pipe(node, get([key]), unless(Array.isArray, (child) => [child]))),
    filter(get("type")),
  );

// Whether a node holds an expression computed at each call: prepend(...) would compute it once, when the stage is built.
const hasCall = (visitorKeys) =>
  or(
    pipe(get("type"), evaluatedAtCall),
    pipe(childNodes(visitorKeys), some((child) => hasCall(visitorKeys)(child))),
  );

// Whether the expression at an edge of the template, first or last, is the parameter
const isParamAt = (edge) => (node) =>
  pipe(node, get("body.expressions"), edge, and(eq(get("type"), "Identifier"), eq(get("name"), node.params[0].name)));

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
        "Prefer prepend(...) and append(...) over prefix/suffix template literal arrows",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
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
        not(pipe(get("body.expressions"), some(hasCall(context.sourceCode.visitorKeys)))),
      ),
      switchCase(
        and(
          isParamAt(last),
          pipe(get("body.quasis"), last, eq(get("value.raw"), "")),
          or(gt(get("body.quasis.length"), 2), gt(get("body.quasis.0.value.raw.length"), 0)),
        ),
        reportWith(context)(
          "Use prepend(...) from riocuru instead of ({{param}}) => `...${{{param}}}`.",
        ),
        and(
          isParamAt(first),
          eq(get("body.quasis.0.value.raw"), ""),
          or(gt(get("body.quasis.length"), 2), gt(get("body.quasis.1.value.raw.length"), 0)),
        ),
        reportWith(context)(
          "Use append(...) from riocuru instead of ({{param}}) => `${{{param}}}...`.",
        ),
        identity,
      ),
    ),
  }),
};
