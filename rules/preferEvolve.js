import { and, eq, every, first, get, join, lt, map, not, pipe, size, switchCase, tap, isNotEmpty } from "riocuru";
import { calls, isPipe, pipeStages } from "./bindings.js";
import { distinctKeys, keyName, plainField } from "./objectFields.js";
import { isSetUpdate } from "./preferSet.js";
import { reportTo } from "./report.js";

const fieldName = pipe(get("key"), keyName);

// pipe(get("name"), trim): the field name goes through other stages, without a default value
const pipesField = (context) => (name) => and(
  eq(get("type"), "CallExpression"),
  isPipe(context),
  pipe(pipeStages, size, lt(1)),
  pipe(pipeStages, first, and(
    eq(get("type"), "CallExpression"),
    calls(context)("get"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), name),
  )),
);

// ({ name }) => f(name): the function reads this field only, without a default value
const destructuresField = (name) => and(
  eq(get("type"), "ArrowFunctionExpression"),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "ObjectPattern"),
  eq(get("params.0.properties.length"), 1),
  pipe(get("params.0.properties.0"), and(
    plainField,
    eq(fieldName, name),
    eq(get("value.type"), "Identifier"),
  )),
);

const updatesItself = (context) => (property) => pipe(
  property,
  get("value"),
  switchCase(
    eq(get("type"), "ArrowFunctionExpression"),
    pipe(property, fieldName, destructuresField),
    pipe(property, fieldName, pipesField(context)),
  ),
);

const updatesOwnFields = (context) => and(
  calls(context)("assign"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  pipe(get("arguments.0.properties"), and(
    isNotEmpty,
    every(and(plainField, updatesItself(context))),
    distinctKeys,
  )),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru evolve when each field is computed from its own value" },
    schema: [],
    messages: {
      prefer:
        "Consider riocuru evolve({ ... }) for {{fields}}: each function receives the value of its field. Unlike assign, evolve skips a missing field: assert a required one first.",
    },
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(updatesOwnFields(context), not(isSetUpdate(context))),
      pipe(
        (node) => ({
          node,
          messageId: "prefer",
          data: { fields: pipe(node, get("arguments.0.properties"), map(fieldName), join(", ")) },
        }),
        reportTo(context),
      ),
    ),
  }),
};
