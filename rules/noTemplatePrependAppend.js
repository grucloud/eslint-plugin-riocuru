import { and, eq, filter, first, flatMap, get, gt, identity, isEmpty, isIn, isString, last, not, or, pipe, some, switchCase, tap, unless } from "riocuru";

import { declaredValue } from "./bindings.js";

const evaluatedAtCall = isIn(["CallExpression", "NewExpression", "AwaitExpression", "TaggedTemplateExpression", "UpdateExpression", "AssignmentExpression"]);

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

export const plus = and(eq(get("type"), "BinaryExpression"), eq(get("operator"), "+"));

const stringLiteral = or(
  and(eq(get("type"), "Literal"), pipe(get("value"), isString), not(eq(get("value"), ""))),
  and(eq(get("type"), "TemplateLiteral"), not(eq(get("quasis.0.value.raw"), ""))),
  and(eq(get("type"), "TemplateLiteral"), pipe(get("expressions"), not(isEmpty))),
);

export const stringPart = (context) =>
  or(
    stringLiteral,
    and(eq(get("type"), "Identifier"), pipe(declaredValue(context), stringLiteral)),
    and(plus, or(
      pipe(get("left"), (left) => stringPart(context)(left)),
      pipe(get("right"), (right) => stringPart(context)(right)),
    )),
  );

const parameter = (name) => and(eq(get("type"), "Identifier"), eq(get("name"), name));

// + associates left to right. In x + 1 + "px" the first addition may be numeric.
const startsWithParameter = ({ context, name }) =>
  and(plus, or(
    and(pipe(get("left"), parameter(name)), pipe(get("right"), stringPart(context))),
    pipe(get("left"), (left) => startsWithParameter({ context, name })(left)),
  ));

const isPrefix = (context) => (node) =>
  pipe(node, and(pipe(get("body.right"), parameter(node.params[0].name)), pipe(get("body.left"), stringPart(context))));

const isSuffix = (context) => (node) =>
  pipe(node, get("body"), startsWithParameter({ context, name: node.params[0].name }));

const checkAddition = (context) => switchCase(
  isPrefix(context),
  reportWith(context)("Use prepend(...) from riocuru for the string prefix before {{param}}."),
  isSuffix(context),
  reportWith(context)("Use append(...) from riocuru for the string suffix after {{param}}."),
  identity,
);

// (x) => ..., whose body reads x once
export const readsParamOnce = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  pipe(
    (node) => context.sourceCode.getDeclaredVariables(node),
    first,
    get("references.length"),
    eq(1),
  ),
);

const isFixedText = (context) => and(
  readsParamOnce(context),
  not(pipe(get("body"), hasCall(context.sourceCode.visitorKeys))),
);

// Whether an arrow only adds a string before or after its parameter with +: this rule reports it.
export const isPrefixOrSuffix = (context) => and(
  isFixedText(context),
  pipe(get("body"), plus),
  or(isPrefix(context), isSuffix(context)),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer prepend(...) and append(...) for string prefixes and suffixes in template literals and concatenations",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        isFixedText(context),
        or(pipe(get("body"), plus), and(
          eq(get("body.type"), "TemplateLiteral"),
          gt(get("body.quasis.length"), 1),
        )),
      ),
      switchCase(
        pipe(get("body"), plus),
        checkAddition(context),
        and(
          isParamAt(last),
          pipe(get("body.quasis"), last, eq(get("value.raw"), "")),
          or(gt(get("body.quasis.length"), 2), pipe(get("body.quasis.0.value.raw"), not(isEmpty))),
        ),
        reportWith(context)(
          "Use prepend(...) from riocuru instead of ({{param}}) => `...${{{param}}}`.",
        ),
        and(
          isParamAt(first),
          eq(get("body.quasis.0.value.raw"), ""),
          or(gt(get("body.quasis.length"), 2), pipe(get("body.quasis.1.value.raw"), not(isEmpty))),
        ),
        reportWith(context)(
          "Use append(...) from riocuru instead of ({{param}}) => `${{{param}}}...`.",
        ),
        identity,
      ),
    ),
  }),
};
