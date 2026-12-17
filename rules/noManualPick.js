import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import isString from "rubico/x/isString.js";
import { calls } from "./bindings.js";

const { and, eq, every, get, gt, map, not, pipe, some, switchCase, tap } = rubico;

const isIdentProp = and([
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("key.type"), "Identifier"),
  eq(get("value.type"), "Identifier"),
]);

const matchesSamePairs = (node) =>
  pipe(node,
    get("body.properties"),
    every((bodyProp) =>
      pipe(node,
        get("params.0.properties"),
        some(
          and([
            eq(get("key.name"), bodyProp.key.name),
            eq(get("value.name"), bodyProp.value.name),
          ]),
        ),
      ),
    ),
  );

const keyName = switchCase([
  eq(get("type"), "Identifier"), get("name"),
  pipe(get("value"), isString), get("value"),
  () => undefined,
]);
// pick reads a key holding . or [ as a nested path.
const plainKey = and([isString, not(callProp("includes", ".")), not(callProp("includes", "["))]);
const keyedProperty = and([
  eq(get("type"), "Property"),
  eq(get("kind"), "init"),
  not(get("computed")),
  not(get("method")),
  not(get("shorthand")),
  pipe(get("key"), keyName, plainKey),
]);
const keysOf = pipe(map(pipe(get("key"), keyName, JSON.stringify)), callProp("join", ", "));

// (x) => ({ a: x.a }): the value reads its own key from the parameter
const readsOwnKey = (name) => and([
  keyedProperty,
  (property) => pipe(property, get("value"), and([
    eq(get("type"), "MemberExpression"),
    not(get("computed")),
    not(get("optional")),
    eq(get("object.type"), "Identifier"),
    eq(get("object.name"), name),
    eq(get("property.name"), keyName(property.key)),
  ])),
]);
const memberObject = and([
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("body.type"), "ObjectExpression"),
  gt(get("body.properties.length"), 0),
  (node) => pipe(node, get("body.properties"), every(readsOwnKey(node.params[0].name))),
]);

// all({ a: get("a") }): the value gets its own key, without a default
const getsOwnKey = (context) => and([
  keyedProperty,
  (property) => pipe(property, get("value"), and([
    eq(get("type"), "CallExpression"),
    calls(context)("get"),
    eq(get("arguments.length"), 1),
    eq(get("arguments.0.value"), keyName(property.key)),
  ])),
]);
const allOfGets = (context) => and([
  calls(context)("all"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "ObjectExpression"),
  gt(get("arguments.0.properties.length"), 0),
  pipe(get("arguments.0.properties"), every(getsOwnKey(context))),
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow manually destructuring and rebuilding identical object keys; use Rubico pick([...])",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        gt(get("params.0.properties.length"), 0),
        eq(get("body.type"), "ObjectExpression"),
        (node) => pipe(node, eq(get("body.properties.length"), node.params[0].properties.length)),
        pipe(get("params.0.properties"), every(isIdentProp)),
        pipe(get("body.properties"), every(isIdentProp)),
        matchesSamePairs,
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Use Rubico pick([{{keys}}]) instead of manually destructuring and rebuilding the same keys.",
          data: {
            keys: pipe(node,
              get("params.0.properties"),
              map((p) => `"${p.key.name}"`),
              callProp("join", ", "),
            ),
          },
        }),
    ),
    "ArrowFunctionExpression[params.0.type='Identifier']": tap.if(memberObject, (node) =>
      context.report({
        node,
        message: "Use Rubico pick([{{keys}}]) instead of rebuilding an object from the same keys.",
        data: { keys: pipe(node, get("body.properties"), keysOf) },
      }),
    ),
    CallExpression: tap.if(allOfGets(context), (node) =>
      context.report({
        node,
        message: "Use Rubico pick([{{keys}}]) instead of all({ key: get(key) }).",
        data: { keys: pipe(node, get("arguments.0.properties"), keysOf) },
      }),
    ),
  }),
};
