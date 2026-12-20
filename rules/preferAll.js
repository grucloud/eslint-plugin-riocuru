import { and, eq, every, filterOut, get, gt, identity, pluck, not, or, pipe, size, some, switchCase, tap } from "riocuru";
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

const input = (names) => and(identifier, pipe(get("name"), (value) => names.includes(value)));

const selector = (names) => or(
  input(names),
  and(
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    eq(get("property.type"), "Identifier"),
    pipe(get("object"), (object) => selector(names)(object)),
  ),
);

const transform = (names) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  pipe(get("callee"), and(identifier, not(input(names)))),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), selector(names)),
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

const projection = (context) => ({ params: [param], body }) =>
  pipe(param, bindings, (names) =>
    pipe(body, get("properties"), matchesFields({
      context, param, derived: or(selector(names), transform(names)),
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
