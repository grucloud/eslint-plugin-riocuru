import { and, eq, filter, forEach, get, isIn, not, or, pipe, tap } from "riocuru";
import { combinatorName } from "./bindings.js";
import { lookup } from "./lookup.js";

const METHODS = ["map", "flatMap", "forEach", "filter", "some", "every", "find", "findIndex"];

// These pass the item, the index and the collection to their callback.
const isIndexedCombinator = isIn([...METHODS, "filterOut", "map.series", "map.pool", "forEach.series"]);

const isNativeMethod = and(
  eq(get("type"), "MemberExpression"),
  not(get("computed")),
  pipe(get("property.name"), isIn(METHODS)),
);

const passesIndex = (context) => pipe(
  get("callee"),
  or(isNativeMethod, pipe(combinatorName(context), isIndexedCombinator)),
);

// Host functions that read a second argument. parseInt takes the index as its radix; the others throw.
const MESSAGES = new Map([
  ["parseInt", "radix"],
  ["Number.parseInt", "radix"],
  ["fetch", "options"],
  ["structuredClone", "options"],
]);

const messageOf = (context) => pipe(combinatorName(context), lookup(MESSAGES));

const reportCallback = (context) => (node) => context.report({
  node,
  messageId: messageOf(context)(node),
  data: { fn: context.sourceCode.getText(node) },
});

export default {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow parseInt, fetch and structuredClone as the callback of map, filter and the other functions that also pass the index",
    },
    schema: [],
    messages: {
      radix: "The callback also receives the index, which {{fn}} reads as its radix. Use Number, or (x) => {{fn}}(x, 10).",
      options: "The callback also receives the index, which {{fn}} rejects as its options. Use (x) => {{fn}}(x).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      passesIndex(context),
      pipe(get("arguments"), filter(messageOf(context)), forEach(reportCallback(context))),
    ),
  }),
};
