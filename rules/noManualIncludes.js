import { reportTo } from "./report.js";
import { all, and, callProp, eq, filter, get, gt, identity, isEmpty, isString, not, or, pipe, some, switchCase, tap, isNotEmpty } from "riocuru";
import { calls, declaredValue, definition, isPipe, variableOf } from "./bindings.js";
import { identifier } from "./forwardedInput.js";
import { hasRefInRange } from "./stageReferences.js";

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

// (...) => list.includes(item)
const returnsIncludes = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "CallExpression"),
  eq(get("body.callee.type"), "MemberExpression"),
  not(get("body.callee.computed")),
  not(get("body.callee.optional")),
  eq(get("body.callee.property.name"), "includes"),
  eq(get("body.arguments.length"), 1),
);

const itemIsParameter = and(
  pipe(get("params.0"), identifier),
  pipe(get("body.arguments.0"), identifier),
  (node) => pipe(node, eq(get("body.arguments.0.name"), node.params[0].name)),
);

const stringValue = or(
  eq(get("type"), "TemplateLiteral"),
  and(eq(get("type"), "Literal"), pipe(get("value"), isString)),
);

const isWritten = pipe(
  get("references"),
  some(and(callProp("isWrite"), not(get("init")))),
);

// isIn(list) reads the list when the predicate is built: it has to be declared before, and never reassigned.
// A string is left alone: its includes looks for a substring.
const isStableList = (context) => (node) =>
  pipe(
    node,
    get("body.callee.object"),
    and(
      identifier,
      not(eq(get("name"), node.params[0].name)),
      not(pipe(declaredValue(context), stringValue)),
      not(pipe(variableOf(context), isWritten)),
      not(pipe(definition(context), gt(get("name.range.0"), node.range[0]))),
    ),
  );

// const isPartOf = (text) => (part) => text.includes(part): a name for the search of a substring
const isNamedHelper = and(
  eq(get("parent.type"), "ArrowFunctionExpression"),
  eq(get("parent.parent.type"), "VariableDeclarator"),
  (node) => pipe(node, eq(get("parent.params.0.name"), node.body.callee.object.name)),
);

// ({ list, item }) => list.includes(item): the list and the item come from the same parameter
const destructuresBoth = (context) =>
  and(
    eq(get("params.0.type"), "ObjectPattern"),
    pipe(get("body.callee.object"), identifier),
    (node) =>
      pipe(
        node,
        (arrow) => context.sourceCode.getDeclaredVariables(arrow),
        and(
          pipe(filter(eq(get("name"), node.body.callee.object.name)), and(
            isNotEmpty,
            not(hasRefInRange(node.body.arguments[0].range)),
          )),
          hasRefInRange(node.body.arguments[0].range),
        ),
      ),
  );

const report = (context, messageId) => (node) =>
  context.report({
    node,
    messageId,
    data: { param: node.params[0].name, list: node.body.callee.object.name },
  });

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Use isIn(list) or eq(...) instead of (x) => list.includes(x) or pipe([...], includes(x))",
    },
    schema: [],
    messages: {
      array: "Use isIn([...]) from riocuru instead of ({{param}}) => [...].includes({{param}}).",
      list: "Use isIn({{list}}) from riocuru instead of ({{param}}) => {{list}}.includes({{param}}), or a named helper when {{list}} is a string.",
      destructured: "Pipe the item into isIn({{list}}) from riocuru instead of calling {{list}}.includes(...), or pipe {{list}} into includes(...) when it is a string.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      returnsIncludes,
      switchCase(
        and(itemIsParameter, eq(get("body.callee.object.type"), "ArrayExpression")),
        report(context, "array"),
        and(itemIsParameter, not(isNamedHelper), isStableList(context)),
        report(context, "list"),
        destructuresBoth(context),
        report(context, "destructured"),
        undefined,
      ),
    ),
    CallExpression: tap.if(
      isPipedArrayIncludes(context),
      pipe(
        all({
          node: identity,
          message: pipe(
            get("arguments.0"),
            arraySource,
            switchCase(
              eq(get("elements.length"), 1),
              "Use eq(...) from riocuru instead of piping a single-element array into includes(...).",
              "Use isIn([...]) from riocuru instead of piping a literal array into includes(...).",
            ),
          ),
        }),
        reportTo(context),
      ),
    ),
  }),
};
