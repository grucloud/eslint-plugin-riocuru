import { nativeCompact } from "./preferCompact.js";
import { nativeLines } from "./preferLines.js";
import { nativeCount } from "./filteredCounts.js";
import { nativeFilterMap } from "./preferFilterMap.js";
import { nativeLastSlice } from "./preferLastSlice.js";
import { sumsValues } from "./preferSum.js";
import { nativePairwise } from "./pairPatterns.js";
import { reportTo } from "./report.js";
import { edgeAt } from "./preferFirstLast.js";
import { and, eq, get, isIn, not, or, pipe, switchCase, tap } from "riocuru";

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

const isFold = isIn(["reduce", "reduceRight"]);

const isSearchOrMap = isIn(["map", "filter", "flatMap", "forEach", "find", "findIndex", "findLast", "findLastIndex", "some", "every"]);

// A query such as collection("users").find({ name }) is not a method of an array
const takesCallback = pipe(
  get("arguments.0.type", "None"),
  not(isIn(["None", "ObjectExpression", "ArrayExpression", "Literal", "TemplateLiteral", "SpreadElement"])),
);

// riocuru has no thisArg: only the initial value of a fold follows the callback
const isCollectionCall = and(
  eq(get("callee.object.type"), "CallExpression"),
  takesCallback,
  or(
    pipe(get("callee.property.name"), isFold),
    and(pipe(get("callee.property.name"), isSearchOrMap), eq(get("arguments.length"), 1)),
  ),
);

const isTransformCall = and(
  pipe(get("callee.property.name"), isTransformMethod),
  pipe(get("callee.object.type"), isChainedReceiver),
);

const messageOf = switchCase(isTransformCall, "transform", "collection");

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer pipe(..., callProp('method', ...)) over chained string/array transform methods, and riocuru collection functions over chained collection methods",
    },
    schema: [],
    messages: {
      transform: 'Use pipe(..., callProp("{{method}}", ...)) instead of chaining .{{method}}(...).',
      collection: "Use pipe(..., {{method}}(...)) with riocuru {{method}} instead of chaining .{{method}}(...).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        not(edgeAt),
        eq(get("callee.type"), "MemberExpression"),
        not(get("callee.computed")),
        eq(get("callee.property.type"), "Identifier"),
        or(isTransformCall, isCollectionCall),
        not(nativePairwise(context)),
        not(nativeCompact(context)),
        not(nativeLines),
        not(nativeCount),
        not(nativeLastSlice),
        not(and(eq(get("callee.property.name"), "reduce"), sumsValues)),
        not(nativeFilterMap(context)),
        not(and(eq(get("callee.property.name"), "map"), pipe(get("parent.parent"), nativeFilterMap(context)))),
      ),
      pipe((node) => ({
          node,
          messageId: messageOf(node),
          data: { method: node.callee.property.name },
        }), reportTo(context)),
    ),
  }),
};
