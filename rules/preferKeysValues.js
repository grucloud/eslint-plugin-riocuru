import { reportTo } from "./report.js";
import { get, not, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";

// Object.keys and Object.values, called or passed as a stage, while Object is the global.
const globalObject = (context) => pipe(get("object"), not(definition(context)));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer riocuru keys and values to Object.keys and Object.values" },
    schema: [],
    messages: {
      member: "Use {{name}} from riocuru instead of Object.{{name}}.",
    },
  },
  create: (context) => ({
    "MemberExpression[computed=false][object.type='Identifier'][object.name='Object'][property.name=/^(keys|values)$/]": tap.if(
      globalObject(context),
      pipe((node) => ({ node, messageId: "member", data: { name: node.property.name } }), reportTo(context)),
    ),
  }),
};
