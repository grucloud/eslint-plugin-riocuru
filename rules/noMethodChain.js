import { reportTo } from "./report.js";
import { edgeAt } from "./preferFirstLast.js";
import { and, eq, get, isIn, not, pipe, tap } from "riocuru";

const isTransformMethod = isIn([
  "split",
  "join",
  "slice",
  "trim",
  "toLowerCase",
  "toUpperCase",
  "replace",
  "replaceAll",
  "startsWith",
  "endsWith",
  "at",
  "reverse",
  "sort",
]);

const isChainedReceiver = isIn(["CallExpression", "ArrayExpression"]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer pipe(..., callProp('method', ...)) over chained string/array transform methods",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        not(edgeAt),
        eq(get("callee.type"), "MemberExpression"),
        not(get("callee.computed")),
        eq(get("callee.property.type"), "Identifier"),
        pipe(get("callee.property.name"), isTransformMethod),
        pipe(get("callee.object.type"), isChainedReceiver),
      ),
      pipe((node) => ({
          node,
          message: 'Use pipe(..., callProp("{{method}}", ...)) instead of chaining .{{method}}(...).',
          data: { method: node.callee.property.name },
        }), reportTo(context)),
    ),
  }),
};
