import { and, eq, get, gt, isIn, not, or, pipe, switchCase, tap, when } from "riocuru";
import { calls } from "./bindings.js";
import { isCall, lazyValue, readsCollection, resolve, terminal, visitLazy } from "./lazyStages.js";
import { reportTo, reportWith } from "./report.js";

const direct = and(eq(get("state.count"), 0), not(get("state.keep")));
const materializes = and(eq(get("name"), "Array.from"), not(pipe(get("node"), isCall)));

// Lazy reads the items of a generator one by one, without keeping them all
const isGenerator = (context) =>
  pipe(
    resolve(context),
    when(isCall, pipe(get("callee"), resolve(context))),
    get("generator"),
  );

const typedSource = isIn(["ObjectExpression", "Literal", "TemplateLiteral", "NewExpression"]);

const readsEverything = (context) =>
  or(materializes, and(eq(get("name"), "reduce"), not(readsCollection(context)(3))));

// Eager stages give the same items, and are faster when all of them are read
const transformsEverything = (context) =>
  and(
    gt(get("state.count"), 0),
    not(get("state.keep")),
    not(get("state.unsafe")),
    readsEverything(context),
    pipe(
      get("state.source"),
      not(or(isGenerator(context), pipe(resolve(context), get("type"), typedSource))),
    ),
  );

const inspect = (context) =>
  switchCase(
    eq(get("name"), "lazy"),
    pipe(get("node"), reportWith(context)({ messageId: "duplicate" })),
    and(
      direct,
      terminal,
      not(readsCollection(context)(2)),
      pipe(get("state.source"), resolve(context), eq(get("type"), "ArrayExpression")),
    ),
    pipe(
      ({ state, name }) => ({ node: state.origin, messageId: "search", data: { name } }),
      reportTo(context),
    ),
    and(get("state.explicit"), or(and(direct, materializes), transformsEverything(context))),
    pipe(get("state.origin"), reportWith(context)({ messageId: "unnecessary" })),
    undefined,
  );

export default {
  meta: {
    type: "suggestion",
    schema: [],
    docs: { description: "Avoid lazy when it is repeated, when every item is read, or directly before a search in an array" },
    messages: {
      search: "{{name}} already stops early on an array, so lazy only adds a cost. Consider removing it.",
      duplicate: "This iterator is already lazy. Remove the repeated lazy stage.",
      unnecessary:
        "Every item is read, so lazy only adds a cost. Consider removing it if the eager operation preserves the same result and callback behavior.",
    },
  },
  create: (context) => ({
    CallExpression: pipe(
      visitLazy({ context, inspect }),
      tap.if(
        pipe(get("arguments.0"), lazyValue(context)),
        switchCase(
          calls(context)("lazy"),
          reportWith(context)({ messageId: "duplicate" }),
          and(calls(context)("Array.from"), eq(get("arguments.length"), 1), pipe(get("arguments.0"), calls(context)("lazy"))),
          pipe(get("arguments.0"), reportWith(context)({ messageId: "unnecessary" })),
          undefined,
        ),
      ),
    ),
  }),
};
