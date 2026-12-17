import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import last from "rubico/x/last.js";
import { calls, combinatorName, stageArray } from "./bindings.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, eq, get, gt, or, pipe, some, switchCase, tap } = rubico;

// A value that is never a function: compose runs on it, or calls it.
const isData = pipe(get("type"), isIn(["Literal", "TemplateLiteral", "ObjectExpression", "ArrayExpression", "NewExpression"]));

const isRubicoStage = (context) =>
  and([eq(get("type"), "CallExpression"), pipe(get("callee"), combinatorName(context), isIn(RUBICO_COMBINATORS))]);

// compose(x, f, g) and compose(x, [f, g]) run now, on x.
const runsOnData = and([
  gt(get("arguments.length"), 1),
  or([pipe(get("arguments.0"), isData), stageArray]),
]);

// compose(f, g, x) takes x for a function: it returns a function and never runs on x.
const endsWithData = and([gt(get("arguments.length"), 1), pipe(get("arguments"), last, isData)]);

// compose(map(f), filter(p)) or compose([map(f), filter(p)]): a data pipeline read backwards.
const composesStages = (context) =>
  pipe(
    switchCase([stageArray, pipe(stageArray, get("elements")), get("arguments")]),
    some(isRubicoStage(context)),
  );

const messageIdOf = (context) =>
  switchCase([
    runsOnData,
    () => "data",
    endsWithData,
    () => "dataLast",
    composesStages(context),
    () => "stages",
    () => undefined,
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Keep compose for stacking wrappers; pass data and data stages through pipe" },
    schema: [],
    messages: {
      data: "Only pipe takes data: use pipe(data, ...) with the functions in the order they run, the reverse of compose.",
      dataLast: "compose takes a last argument for a function, so it never runs on it: use pipe(data, ...) with the functions in the order they run.",
      stages: "Chain data stages with pipe, in the order they run: compose(f, g) is pipe(g, f). Keep compose for stacking wrappers such as compose(admin, withBody).",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(calls(context)("compose"), (node) =>
      pipe(node, messageIdOf(context), tap.if(Boolean, (messageId) => context.report({ node, messageId })))),
  }),
};
