import { reportTo } from "./report.js";
import { all, and, callProp, eq, every, filter, filterOut, first, forEach, get, identity, isEmpty, map, not, or, pipe, pluck, some, switchCase, tap } from "riocuru";
import { keyName, plainKey, plainField, distinctKeys, uniqueNames } from "./objectFields.js";
import { hasRefInRange } from "./stageReferences.js";
import { calls, isFunctionArg, isPipe, pipeStages } from "./bindings.js";

const isIdentProp = and(
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("key.type"), "Identifier"),
  eq(get("value.type"), "Identifier"),
);

const matchesSamePairs = (node) =>
  pipe(node,
    get("body.properties"),
    every((bodyProp) =>
      pipe(node,
        get("params.0.properties"),
        some(
          and(
            eq(get("key.name"), bodyProp.key.name),
            eq(get("value.name"), bodyProp.value.name),
          ),
        ),
      ),
    ),
  );

const keyedProperty = and(plainField, not(get("shorthand")));
const keysOf = pipe(map(pipe(get("key"), keyName, JSON.stringify)), callProp("join", ", "));

// (x) => ({ a: x.a }): the value reads its own key from the parameter
const readsOwnKey = (name) => and(
  keyedProperty,
  (property) => pipe(property, get("value"), and(
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    not(get("optional")),
    eq(get("object.type"), "Identifier"),
    eq(get("object.name"), name),
    eq(get("property.name"), keyName(property.key)),
  )),
);
const memberObject = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "ObjectExpression"),
  pipe(get("body.properties"), not(isEmpty)),
  (node) => pipe(node, get("body.properties"), every(readsOwnKey(node.params[0].name))),
);

// all({ a: get("a") }): the value gets its own key, without a default
const getsOwnKey = (context) => and(
  keyedProperty,
  (property) => pipe(property, get("value"), and(
    eq(get("type"), "CallExpression"),
    calls(context)("get"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), keyName(property.key)),
  )),
);
const allOfGets = (context) => and(
  calls(context)("all"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  pipe(get("arguments.0.properties"), not(isEmpty)),
  pipe(get("arguments.0.properties"), every(getsOwnKey(context))),
);

// Split an output into unchanged source fields and one independent addition.
export const sameField = (param) => switchCase(
  eq(param.type, "Identifier"), readsOwnKey(param.name),
  (property) => pipe(param, get("properties"), some(and(
    eq(get("key.name"), property.key.name),
    eq(get("value.name"), property.value.name),
  ))),
);

export const fixedValue = (context) => or(
  and(eq(get("type"), "Literal"), not(get("regex"))),
  and(eq(get("type"), "Identifier"), not(isFunctionArg(context))),
);

const independent = ({ context, node }) => and(
  fixedValue(context),
  (value) => pipe(node,
    (arrow) => context.sourceCode.getDeclaredVariables(arrow),
    not(hasRefInRange(value.range)),
  ),
);

const projection = (matches) => all({
  kept: filter(matches),
  added: filterOut(matches),
});

const fieldName = switchCase(
  (key) => /^[a-zA-Z_$][\w$]*$/.test(key), identity,
  JSON.stringify,
);

const getterText = (key) => `${fieldName(key)}: get(${JSON.stringify(key)})`;
const additionText = ({ key, value }) => pipe(value, switchCase(
  eq(key), () => key,
  () => `${fieldName(key)}: ${value}`,
));

const reportAll = (context) => ({ node, keys, key, value }) =>
  context.report({
    node,
    messageId: "useAll",
    data: {
      getters: pipe(keys, map(getterText), callProp("join", ", ")),
      addition: additionText({ key, value: context.sourceCode.getText(value) }),
    },
  });

const checkProjection = (context) => (node) => pipe(node,
  get("body.properties"),
  projection(sameField(node.params[0])),
  tap.if(
    and(
      eq(get("added.length"), 1),
      pipe(get("added"), first, get("value"), independent({ context, node })),
    ),
    pipe(
      all({
        node,
        keys: pipe(get("kept"), map(pipe(get("key"), keyName))),
        key: pipe(get("added.0.key"), keyName),
        value: get("added.0.value"),
      }),
      reportAll(context),
    ),
  ),
);

const projectionCandidate = and(
  not(get("async")),
  eq(get("params.length"), 1),
  or(
    eq(get("params.0.type"), "Identifier"),
    and(
      eq(get("params.0.type"), "ObjectPattern"),
      pipe(get("params.0.properties"), every(isIdentProp)),
      (node) => pipe(node, eq(get("body.properties.length"), node.params[0].properties.length + 1)),
    ),
  ),
  pipe(get("body.properties"), every(plainField)),
  pipe(get("body.properties"), distinctKeys),
);

// A resolver may depend on the projected record. Only combine a fixed
// addition to a disjoint set of top-level keys.
const pathKey = and(
  eq(get("type"), "Literal"),
  pipe(get("value"), plainKey),
  not(eq(get("value"), "__proto__")),
);

const selectsKeys = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("pick"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ArrayExpression"),
  pipe(get("arguments.0.elements"), not(isEmpty)),
  pipe(get("arguments.0.elements"), every(pathKey)),
  pipe(get("arguments.0.elements"), pluck("value"), uniqueNames),
);

const addsKey = (context) => and(
  eq(get("type"), "CallExpression"),
  calls(context)("set"),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.0"), pathKey),
  pipe(get("arguments.1"), fixedValue(context)),
);

const checkPair = (context) => ({ stage, index, stages }) => pipe(stage,
  tap.if(selectsKeys(context), pipe(
    get("arguments.0.elements"),
    pluck("value"),
    (keys) => pipe(stages, get([index + 1]), tap.if(
      and(addsKey(context), not((update) => keys.includes(update.arguments[0].value))),
      pipe(all({ node: identity, keys, key: get("arguments.0.value"), value: get("arguments.1") }), reportAll(context)),
    )),
  )),
);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Prefer pick for unchanged fields and all for a projection with one additional value",
    },
    schema: [],
    messages: {
      useAll: "Use all({ {{getters}}, {{addition}} }) to select fields and add one value in a single stage.",
    },
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="ObjectExpression"][body.properties.length>1]':
      tap.if(projectionCandidate, checkProjection(context)),
    ArrowFunctionExpression: tap.if(
      and(
        not(get("async")),
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        pipe(get("params.0.properties"), not(isEmpty)),
        eq(get("body.type"), "ObjectExpression"),
        (node) => pipe(node, eq(get("body.properties.length"), node.params[0].properties.length)),
        pipe(get("params.0.properties"), every(isIdentProp)),
        pipe(get("body.properties"), every(isIdentProp)),
        matchesSamePairs,
      ),
      pipe((node) => ({
          node,
          message:
            "Use riocuru pick([{{keys}}]) instead of manually destructuring and rebuilding the same keys.",
          data: {
            keys: pipe(node,
              get("params.0.properties"),
              map((p) => `"${p.key.name}"`),
              callProp("join", ", "),
            ),
          },
        }), reportTo(context)),
    ),
    "ArrowFunctionExpression[params.0.type='Identifier']": tap.if(memberObject, pipe((node) => ({
        node,
        message: "Use riocuru pick([{{keys}}]) instead of rebuilding an object from the same keys.",
        data: { keys: pipe(node, get("body.properties"), keysOf) },
      }), reportTo(context)),
    ),
    'CallExpression[arguments.length>0]': tap.if(
      isPipe(context),
      pipe(pipeStages, forEach((stage, index, stages) => checkPair(context)({ stage, index, stages }))),
    ),
    CallExpression: tap.if(allOfGets(context), pipe((node) => ({
        node,
        message: "Use riocuru pick([{{keys}}]) instead of all({ key: get(key) }).",
        data: { keys: pipe(node, get("arguments.0.properties"), keysOf) },
      }), reportTo(context)),
    ),
  }),
};
