import { and, eq, get, pipe, tap } from "riocuru";
import { calls } from "./bindings.js";
import { reportWith } from "./report.js";

// An argument, such as "hex" or 16, has no equivalent in String.
const isPlainToString = (context) => and(
  calls(context)("callProp"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.value"), "toString"),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: 'Prefer String over callProp("toString"), after an explicit check of a value that can be missing' },
    schema: [],
    messages: {
      prefer: 'Use String instead of callProp("toString"). If the value can be missing, assert it first: String(undefined) is "undefined".',
    },
  },
  create: (context) => ({
    CallExpression: tap.if(isPlainToString(context), pipe({ messageId: "prefer" }, reportWith(context))),
  }),
};
