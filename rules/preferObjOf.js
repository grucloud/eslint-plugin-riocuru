import { reportTo } from "./report.js";
import { and, eq, get, identity, isString, not, pipe, tap } from "riocuru";
import { keyName } from "./objectFields.js";

const validKey = and(isString, not(eq(identity, "__proto__")));

const isSingleObjOf = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "ObjectExpression"),
  eq(get("body.properties.length"), 1),
  (node) => pipe(
    node,
    get("body.properties.0"),
    and(
      eq(get("type"), "Property"),
      eq(get("kind"), "init"),
      not(get("computed")),
      not(get("method")),
      pipe(get("key"), keyName, validKey),
      eq(get("value.type"), "Identifier"),
      eq(get("value.name"), node.params[0].name),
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

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer objOf(key) over x => ({ [key]: x })" },
    schema: [],
    messages: {
      preferObjOf: "Use objOf({{key}}) from riocuru.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(isSingleObjOf, report(context)),
  }),
};
