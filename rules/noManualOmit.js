import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import last from "rubico/x/last.js";

const { and, eq, every, get, gt, map, not, or, pipe, switchCase, tap } = rubico;

const properties = get("params.0.properties");
const excluded = pipe(properties, callProp("slice", 0, -1));
const rest = pipe(properties, last);
const restName = pipe(rest, get("argument.name"));

// Rubico interprets dots and brackets in strings as paths.
const simpleKey = and([
  eq(get("type"), "Property"),
  not(get("computed")),
  eq(get("value.type"), "Identifier"),
  or([
    eq(get("key.type"), "Identifier"),
    and([
      eq(get("key.type"), "Literal"),
      pipe(get("key.value"), (key) => /^[\w$-]+$/.test(key)),
    ]),
  ]),
]);

const quotedKey = pipe(
  get("key"),
  switchCase([eq(get("type"), "Identifier"), get("name"), get("value")]),
  String,
  JSON.stringify,
);
const keys = pipe(excluded, map(quotedKey), callProp("join", ", "));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru omit when an arrow returns the remaining object properties" },
    schema: [],
    messages: { manualOmit: "Use omit([{{keys}}]) to remove these properties." },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        not(get("async")),
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        gt(get("params.0.properties.length"), 1),
        eq(get("body.type"), "Identifier"),
        pipe(rest, eq(get("type"), "RestElement")),
        (node) => pipe(node, eq(restName, node.body.name)),
        pipe(excluded, every(simpleKey)),
      ]),
      (node) => context.report({ node, messageId: "manualOmit", data: { keys: keys(node) } }),
    ),
  }),
};
