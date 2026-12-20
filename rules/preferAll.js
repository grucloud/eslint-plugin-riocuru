import { and, eq, every, filterOut, get, gt, identity, isIn, pluck, not, or, pipe, size, some, switchCase, tap } from "riocuru";
import { isEagerPipe, isPipe } from "./bindings.js";
import { hasRefInRange } from "./stageReferences.js";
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

const input = (names) => and(identifier, pipe(get("name"), isIn(names)));

const selector = (names) => or(
  input(names),
  and(
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    eq(get("property.type"), "Identifier"),
    pipe(get("object"), (object) => selector(names)(object)),
  ),
);

// A lazy resolver cannot close over bindings removed with the projection arrow.
const independentStages = ({ context, arrow }) => (call) =>
  pipe(arrow,
    (node) => context.sourceCode.getDeclaredVariables(node),
    not(hasRefInRange([call.arguments[1].range[0], call.range[1]])),
  );

const transform = ({ context, arrow, names }) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  pipe(get("arguments.0"), selector(names)),
  or(
    and(isEagerPipe(context), independentStages({ context, arrow })),
    and(
      eq(get("arguments.length"), 1),
      not(isPipe(context)),
      pipe(get("callee"), and(identifier, not(input(names)))),
    ),
  ),
);

// Leave unchanged selections and a selection plus one constant to no-manual-pick.
const matchesFields = ({ context, param, derived }) => and(
  every(pipe(get("value"), or(derived, fixedValue(context)))),
  some(and(not(get("shorthand")), pipe(get("value"), derived))),
  or(
    some(and(not(sameField(param)), pipe(get("value"), derived))),
    pipe(filterOut(sameField(param)), size, gt(identity, 1)),
  ),
);

const projection = (context) => (arrow) =>
  pipe(arrow, get("params.0"), bindings, (names) =>
    pipe(arrow, get("body.properties"), matchesFields({
      context, param: arrow.params[0],
      derived: or(selector(names), transform({ context, arrow, names })),
    })),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer all for independent fields derived from a shared input" },
    schema: [],
    messages: { preferAll: "Use all({...}) from riocuru to build these fields from the same input." },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(candidate, projection(context)),
      (node) => context.report({ node, messageId: "preferAll" }),
    ),
  }),
};
