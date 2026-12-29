import { reportTo } from "./report.js";
import { and, eq, get, isIn, isString, not, pipe, tap } from "riocuru";
import { combinatorName, isDefinedLater } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";
import { keyName } from "./objectFields.js";

const validKey = and(isString, not(eq("__proto__")));

const isSingleObjOfParam = (paramName) =>
  and(
    eq(get("type"), "ObjectExpression"),
    eq(get("properties.length"), 1),
    pipe(
      get("properties.0"),
      and(
        eq(get("type"), "Property"),
        eq(get("kind"), "init"),
        not(get("computed")),
        not(get("method")),
        pipe(get("key"), keyName, validKey),
        eq(get("value.type"), "Identifier"),
        eq(get("value.name"), paramName),
      ),
    ),
  );

const isUnarySyncArrow = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
);

const isSingleObjOf = and(
  isUnarySyncArrow,
  (node) => pipe(node, get("body"), isSingleObjOfParam(node.params[0].name)),
);

const isCallWithObjOf = (context) =>
  and(
    isUnarySyncArrow,
    eq(get("body.type"), "CallExpression"),
    eq(get("body.callee.type"), "Identifier"),
    eq(get("body.arguments.length"), 1),
    not(isDefinedLater(context)("body.callee")),
    not(pipe(get("body.callee"), combinatorName(context), isIn(COMBINATORS))),
    (node) =>
      pipe(
        node,
        and(
          pipe(get("body.callee.name"), not(eq(node.params[0].name))),
          pipe(get("body.arguments.0"), isSingleObjOfParam(node.params[0].name)),
        ),
      ),
  );

const report = (context) => (node) => pipe(
  node,
  get("body.properties.0.key"),
  keyName,
  JSON.stringify,
  (key) => ({ node, messageId: "preferObjOf", data: { key } }),
  reportTo(context),
);

const reportCall = (context) => (node) => pipe(
  node,
  get("body.arguments.0.properties.0.key"),
  keyName,
  JSON.stringify,
  (key) => ({
    node,
    messageId: "preferPipeObjOf",
    data: { key, callee: node.body.callee.name },
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer objOf(key) over x => ({ [key]: x }) and x => fn({ [key]: x })" },
    schema: [],
    messages: {
      preferObjOf: "Use objOf({{key}}) from riocuru.",
      preferPipeObjOf: "Use pipe(objOf({{key}}), {{callee}}) instead of wrapping the argument in an object.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: pipe(
      tap.if(isSingleObjOf, report(context)),
      tap.if(isCallWithObjOf(context), reportCall(context)),
    ),
  }),
};
