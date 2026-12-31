import { and, eq, get, gt, isIn, map, not, or, pipe, reduce, switchCase, tap } from "riocuru";
import { combinatorName, isPipe, pipeStages } from "./bindings.js";
import { reportTo } from "./report.js";
import { asyncCallback, isCall, resolve, lazyValue, readsCollection, stageOf, terminal, transformation, unary } from "./lazyStages.js";

const unsafeCallback = (context) =>
  pipe(
    get("arguments.0"),
    or(
      asyncCallback(context),
      pipe(get("callee"), combinatorName(context), eq("tap")),
      pipe(
        resolve(context),
        or(
          gt(get("params.length"), 2),
          pipe(get("body.type"), isIn(["AssignmentExpression", "UpdateExpression"])),
        ),
      ),
    ),
  );

const alreadyLazy = or(
  eq(get("name"), "lazy"),
  and(pipe(get("name"), isIn(["take", "drop", "tap", "tap.if", "identity"])), get("state.blocked")),
);

const unsuitable = (context) =>
  or(
    not(pipe(get("node"), isCall)),
    not(
      switchCase(eq(get("name"), "map.call"), eq(get("node.arguments.length"), 2), pipe(get("node"), unary)),
    ),
    pipe(get("node.arguments.0.type"), eq("SpreadElement")),
    pipe(get("node"), unsafeCallback(context)),
  );

const blocked = { blocked: true };
const reset = () => ({});
const unsuitableSource = (context) =>
  pipe(
    get("node"),
    or(
      pipe(
        resolve(context),
        get("type"),
        isIn(["ObjectExpression", "Literal", "TemplateLiteral", "NewExpression"]),
      ),
      lazyValue(context),
    ),
  );

// Keep the first stage of each contiguous run. Once an unsafe stage is
// encountered, never recommend making just the suffix of that run lazy.
const scan = (context) =>
  pipe(
    (...[state, stage]) => ({ state, ...stage }),
    switchCase(
      or(alreadyLazy, unsuitableSource(context)),
      () => blocked,
      transformation,
      switchCase(
        or(get("state.blocked"), unsuitable(context)),
        () => blocked,
        ({ state, node, name }) => ({ start: state.start ?? node, previous: name }),
      ),
      and(
        terminal,
        get("state.start"),
        not(and(eq(get("state.previous"), "filter"), eq(get("name"), "first"))),
        not(readsCollection(context)(2)),
      ),
      pipe(
        tap(
          pipe(
            ({ state, name }) => ({ node: state.start, messageId: "prefer", data: { terminal: name } }),
            reportTo(context),
          ),
        ),
        reset,
      ),
      reset,
    ),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer lazy before transformations consumed by a short-circuiting search" },
    schema: [],
    messages: {
      prefer:
        "Consider lazy before this stage so {{terminal}} can stop early. Use it only for synchronous, side-effect-free transformations on iterable data.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      isPipe(context),
      pipe(pipeStages, map(stageOf(context)), reduce(scan(context), {})),
    ),
  }),
};
