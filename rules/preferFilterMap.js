import { and, eq, first, forEach, get, isIn, isString, last, not, or, pipe, tap, when } from "riocuru";
import { adjacentPairs, calls, combinatorName, definition, isPipe, pipeStages } from "./bindings.js";
import { method, oneArgument } from "./collectionPatterns.js";
import { reportTo } from "./report.js";

export const keepsTruthy = (context) => and(
  oneArgument,
  eq(get("arguments.0.type"), "Identifier"),
  eq(get("arguments.0.name"), "Boolean"),
  not(pipe(get("arguments.0"), definition(context))),
);

export const nativeFilterMap = (context) => and(
  method("filter"),
  keepsTruthy(context),
  pipe(get("callee.object"), and(method("map"), oneArgument)),
);

const stage = (context) => (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  oneArgument,
  calls(context)(name),
);

const isText = or(
  eq(get("type"), "TemplateLiteral"),
  and(eq(get("type"), "Literal"), pipe(get("value"), isString)),
);

// The mappers whose result is always a string: for a string, empty and falsy are the same.
const returnsString = (context) => or(
  pipe(combinatorName(context), isIn(["trim", "toLowerCase", "toUpperCase"])),
  and(eq(get("type"), "Identifier"), eq(get("name"), "String"), not(definition(context))),
  and(
    eq(get("type"), "CallExpression"),
    or(
      pipe(get("callee"), combinatorName(context), isIn(["join", "replace", "replaceAll"])),
      and(
        pipe(get("callee"), combinatorName(context), isIn(["append", "prepend"])),
        pipe(get("arguments.0"), isText),
      ),
    ),
  ),
);

// The stage that gives the result of a mapper: the last one of a pipe
const resultStage = (context) => when(
  and(eq(get("type"), "CallExpression"), isPipe(context)),
  pipe(pipeStages, last),
);

const removesEmpty = (context) => and(
  stage(context)("filterOut"),
  pipe(get("arguments.0"), combinatorName(context), eq("isEmpty")),
);

const report = (context) => pipe(
  (node) => ({
    node,
    messageId: "prefer",
    data: { mapper: context.sourceCode.getText(node.arguments[0]) },
  }),
  reportTo(context),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use filterMap to keep truthy mapped results" },
    schema: [],
    messages: { prefer: "Use filterMap({{mapper}}) from riocuru to keep truthy mapped results." },
  },
  create: (context) => ({
    CallExpression: tap.if(nativeFilterMap(context), pipe(get("callee.object"), report(context))),
    "CallExpression:exit": tap.if(isPipe(context), pipe(
      pipeStages,
      adjacentPairs,
      forEach(tap.if(
        and(
          pipe(first, stage(context)("map")),
          or(
            pipe(last, and(stage(context)("filter"), keepsTruthy(context))),
            and(
              pipe(first, get("arguments.0"), resultStage(context), returnsString(context)),
              pipe(last, removesEmpty(context)),
            ),
          ),
        ),
        pipe(first, report(context)),
      )),
    )),
  }),
};
