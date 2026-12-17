import rubico from "rubico";
import { definition } from "./bindings.js";

const { get, not, pipe, tap } = rubico;

// Object.keys and Object.values, called or passed as a stage, while Object is the global.
const globalObject = (context) => pipe(get("object"), not(definition(context)));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico keys and values to Object.keys and Object.values" },
    schema: [],
    messages: {
      member: "Use {{name}} from rubico/x/{{name}}.js instead of Object.{{name}}.",
    },
  },
  create: (context) => ({
    "MemberExpression[computed=false][object.type='Identifier'][object.name='Object'][property.name=/^(keys|values)$/]": tap.if(
      globalObject(context),
      (node) => context.report({ node, messageId: "member", data: { name: node.property.name } }),
    ),
  }),
};
