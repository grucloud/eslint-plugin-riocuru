import rubico from "rubico";
import callProp from "rubico/x/callProp.js";

const { and, eq, get, not, pipe, switchCase, tap } = rubico;

const extractTailPath = (bindingName) => (arg) =>
  pipe(arg, [
    switchCase([
      and([eq(get("type"), "Identifier"), eq(get("name"), bindingName)]),
      () => [],
      and([
        eq(get("type"), "MemberExpression"),
        not(get("computed")),
        eq(get("property.type"), "Identifier"),
      ]),
      (member) =>
        pipe(member, [
          get("object"),
          extractTailPath(bindingName),
          switchCase([Boolean, (tail) => [...tail, member.property.name], () => undefined]),
        ]),
      () => undefined,
    ]),
  ]);

const getDestructuredCallPath = (node) =>
  pipe(node, [
    get("body.arguments.0"),
    extractTailPath(node.params[0].properties[0].value.name),
    switchCase([
      Boolean,
      pipe([(tail) => [node.params[0].properties[0].key.name, ...tail], callProp("join", ".")]),
      () => undefined,
    ]),
  ]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow ({ x }) => fn(x) and ({ x }) => fn(x.y) in favor of pipe([get('x'), fn])",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and([
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "ObjectPattern"),
        eq(get("params.0.properties.length"), 1),
        eq(get("params.0.properties.0.type"), "Property"),
        not(get("params.0.properties.0.computed")),
        eq(get("params.0.properties.0.key.type"), "Identifier"),
        eq(get("params.0.properties.0.value.type"), "Identifier"),
        eq(get("body.type"), "CallExpression"),
        eq(get("body.callee.type"), "Identifier"),
        eq(get("body.arguments.length"), 1),
        getDestructuredCallPath,
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Replace ({ {{prop}} }) => {{fn}}(...) with pipe([get('{{path}}'), {{fn}}]).",
          data: {
            prop: node.params[0].properties[0].key.name,
            fn: node.body.callee.name,
            path: getDestructuredCallPath(node),
          },
        }),
    ),
  }),
};
