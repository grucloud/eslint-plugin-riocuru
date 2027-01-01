import { reportTo } from "./report.js";
import { and, eq, every, filterOut, forEach, get, gt, isEmpty, lt, not, or, pipe, pluck, size, some, switchCase, tap, isNotEmpty } from "riocuru";
import { isFunctionArg, isPipe, pipeStages } from "./bindings.js";
import { selector, transform } from "./derivedInput.js";
import { sameField, fixedValue } from "./noManualPick.js";
import { distinctKeys, plainField } from "./objectFields.js";

const identifier = eq(get("type"), "Identifier");

const bindings = switchCase(
  identifier, (param) => [param.name],
  pipe(get("properties"), pluck("value.name")),
);

const candidate = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "ObjectExpression"),
  gt(get("body.properties.length"), 1),
  pipe(get("body.properties"), every(plainField)),
  pipe(get("body.properties"), distinctKeys),
  or(
    pipe(get("params.0"), identifier),
    and(
      eq(get("params.0.type"), "ObjectPattern"),
      pipe(get("params.0.properties"), every(and(plainField, pipe(get("value"), identifier)))),
    ),
  ),
);

// Leave unchanged selections and a selection plus one constant to no-manual-pick.
const matchesFields = ({ context, param, derived }) => and(
  every(pipe(get("value"), or(derived, fixedValue(context)))),
  some(and(not(get("shorthand")), pipe(get("value"), derived))),
  or(
    some(and(not(sameField(param)), pipe(get("value"), derived))),
    pipe(filterOut(sameField(param)), size, lt(1)),
  ),
);

const projection = (context) => (arrow) =>
  pipe(arrow, get("params.0"), bindings, (names) =>
    pipe(arrow, get("body.properties"), matchesFields({
      context, param: arrow.params[0],
      derived: or(selector(names), transform({ context, arrow, names })),
    })),
  );

const computedField = (context) => and(
  plainField,
  eq(get("value.type"), "CallExpression"),
  not(pipe(get("value"), isFunctionArg(context))),
);

const zeroParamComputedObject = (context) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  pipe(get("params"), isEmpty),
  eq(get("body.type"), "ObjectExpression"),
  pipe(get("body.properties"), isNotEmpty),
  pipe(get("body.properties"), every(plainField)),
  pipe(get("body.properties"), distinctKeys),
  pipe(get("body.properties"), some(computedField(context))),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer all for independent fields derived from a shared input or computed in a zero-arg pipe object" },
    schema: [],
    messages: { preferAll: "Use all({...}) from riocuru to build these fields from the same input." },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(candidate, projection(context)),
      pipe((node) => ({ node, messageId: "preferAll" }), reportTo(context)),
    ),
    CallExpression: tap.if(
      isPipe(context),
      pipe(
        pipeStages,
        forEach(tap.if(
          zeroParamComputedObject(context),
          pipe((node) => ({ node, messageId: "preferAll" }), reportTo(context)),
        )),
      ),
    ),
  }),
};
