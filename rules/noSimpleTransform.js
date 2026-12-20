import { reportTo } from "./report.js";
import { and, callProp, eq, get, identity, isEmpty, isIn, or, pipe, switchCase, tap, when } from "riocuru";
import { calls, combinatorName } from "./bindings.js";

// [] or () => []: transform collects into an array.
const isEmptyArray = and(eq(get("type"), "ArrayExpression"), pipe(get("elements"), isEmpty));
const emptyArrayInitial = or(
  isEmptyArray,
  and(
    eq(get("type"), "ArrowFunctionExpression"),
    pipe(get("params"), isEmpty),
    pipe(get("body"), isEmptyArray),
  ),
);

// Transducer.map(f), Transducer.filter(p), Transducer.flatMap(f), or Transducer.passthrough alone.
const singleCall = isIn(["Transducer.map", "Transducer.filter", "Transducer.flatMap"]);
const kindOf = (context) => switchCase(
  and(eq(get("type"), "CallExpression"), eq(get("arguments.length"), 1), pipe(get("callee"), combinatorName(context), singleCall)),
  pipe(get("callee"), combinatorName(context), callProp("slice", "Transducer.".length)),
  pipe(combinatorName(context), eq(identity, "Transducer.passthrough")),
  "passthrough",
  undefined,
);

const matches = (context) => and(
  calls(context)("transform"),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.1"), emptyArrayInitial),
  pipe(get("arguments.0"), kindOf(context), Boolean),
);

const report = (context) => (node) => pipe(node,
  get("arguments.0"),
  (transducer) => ({
    node,
    messageId: kindOf(context)(transducer),
    data: { fn: pipe(transducer, get("arguments.0"), when(Boolean, (fn) => context.sourceCode.getText(fn))) },
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use map, filter, flatMap or flatten instead of a transform into an array with one transducer" },
    schema: [],
    messages: {
      map: "transform(Transducer.map({{fn}}), []) builds an array: on an array, use flatMap({{fn}}), or map({{fn}}) when it never returns an array.",
      filter: "transform(Transducer.filter({{fn}}), []) builds an array: on an array, use filter({{fn}}) when the items are not arrays.",
      flatMap: "transform(Transducer.flatMap({{fn}}), []) builds an array: on an array, use flatMap({{fn}}) when its arrays hold no arrays.",
      passthrough: "transform(Transducer.passthrough, []) copies the items into an array: use flatten on an array, or values then flatten on an object.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(matches(context), report(context)),
  }),
};
