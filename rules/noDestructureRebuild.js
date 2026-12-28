import {
  all,
  and,
  applyTo,
  eq,
  every,
  filter,
  filterOut,
  get,
  lt,
  map,
  not,
  or,
  pipe,
  size,
  some,
  switchCase,
  tap,
} from "riocuru";
import { distinctKeys, keyName, plainField } from "./objectFields.js";
import { reportTo } from "./report.js";

const bindingName = switchCase(
  eq(get("type"), "Identifier"),
  get("name"),
  and(eq(get("type"), "AssignmentPattern"), eq(get("left.type"), "Identifier")),
  get("left.name"),
  undefined,
);

const paramField = and(plainField, pipe(get("value"), bindingName, Boolean));

const destructuredFields = pipe(
  get("params.0.properties"),
  map(
    all({
      key: pipe(get("key"), keyName),
      local: pipe(get("value"), bindingName),
    }),
  ),
);

const destructuringFn = and(
  or(
    eq(get("type"), "ArrowFunctionExpression"),
    eq(get("type"), "FunctionExpression"),
  ),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "ObjectPattern"),
  pipe(get("params.0.properties"), size, lt(1)),
  pipe(get("params.0.properties"), every(paramField)),
);

const hasKey = (properties) => ({ key }) =>
  pipe(properties, some(pipe(get("key"), keyName, eq(key))));

const isPassthrough = ({ key, local }) =>
  and(
    pipe(get("key"), keyName, eq(key)),
    eq(get("value.type"), "Identifier"),
    eq(get("value.name"), local),
  );

const hasPassthrough = (properties) => (field) =>
  pipe(properties, some(isPassthrough(field)));

const hasUpdate = (properties) => (fields) =>
  pipe(
    properties,
    some((prop) => pipe(fields, every(pipe(isPassthrough, not(applyTo(prop)))))),
  );

const rebuildsParam = (properties) =>
  pipe(
    destructuredFields,
    and(
      pipe(size, eq(properties.length)),
      every(hasKey(properties)),
      pipe(filter(hasPassthrough(properties)), size, lt(1)),
      hasUpdate(properties),
    ),
  );

const candidate = and(
  pipe(get("properties"), size, lt(1)),
  pipe(get("properties"), every(plainField)),
  pipe(get("properties"), distinctKeys),
);

const matchesAncestor = (context) => (node) =>
  pipe(
    node,
    (target) => context.sourceCode.getAncestors(target),
    filterOut(eq(node.parent)),
    some(and(destructuringFn, rebuildsParam(node.properties))),
  );

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Keep a destructured parameter as a single object and update it with set/assign instead of rebuilding it",
    },
    schema: [],
    messages: {
      rebuild:
        "Keep the destructured parameter as a single object and update it with riocuru set/assign instead of rebuilding it.",
    },
  },
  create: (context) => ({
    ObjectExpression: tap.if(
      and(candidate, matchesAncestor(context)),
      pipe(
        (node) => ({ node, messageId: "rebuild" }),
        reportTo(context),
      ),
    ),
  }),
};
