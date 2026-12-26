import { reportTo } from "./report.js";
import { calls } from "./bindings.js";
import { and, eq, get, isEmpty, isIn, not, pipe, tap } from "riocuru";

// The riocuru combinator passes the same arguments as the native method, and flatMap flattens one level the same way.
const sameCallback = pipe(get("arguments.0.value"), isIn(["map", "filter", "forEach", "reduce", "reduceRight", "some", "every", "flatMap"]));

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer riocuru collection combinators (map, filter, every, some, forEach, flatMap, reduce, reduceRight) over callProp(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        calls(context)("callProp"),
        pipe(get("arguments"), not(isEmpty)),
        eq(get("arguments.0.type"), "Literal"),
        sameCallback,
      ),
      pipe((node) => ({
          node,
          message: 'Use riocuru {{method}}(...) instead of callProp("{{method}}", ...).',
          data: { method: node.arguments[0].value },
        }), reportTo(context)),
    ),
  }),
};
