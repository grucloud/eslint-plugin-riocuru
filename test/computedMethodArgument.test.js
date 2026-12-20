import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "no-computed-method-argument";
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "(client) => client.deleteBlob(blobName)",
    '(client) => client.deleteBlob("a", 1, -1, offset + 1)',
    "(client) => client.send({ ...headers, id: request.id })",
    "(value) => value.replace(`efs://${config.region}.`, \"\")",
    '(path) => path.match(new RegExp(`^${prefix}$`, "ig"))',
    '(emitter) => emitter.on("close", () => release(emitter))',
    "({ containerClient, blobName }) => containerClient.deleteBlob(blobName)",
    "(client) => other.deleteBlob(getBlobName(name))",
    "(client) => client[method](build())",
    "(a, b) => a.send(build(b))",
    "(client) => send(client, build())",
    "(client) => { return client.deleteBlob(getBlobName(name)); }",
  ],
  invalid: [
    {
      code: "(containerClient) => containerClient.deleteBlob(getBlobName(name))",
      errors: [
        {
          message:
            "Compute this argument of deleteBlob in a pipeline stage, gathered with all(...) when the receiver is needed too, so it can be tapped.",
        },
      ],
    },
    { code: '(url) => url.replace(new URL(url).search, "")', errors: [{ messageId: "computed" }] },
    { code: "(mapById) => mapById.get(id.toLowerCase())", errors: [{ messageId: "computed" }] },
    { code: "(table) => table.push([{ content: colors.red(error) }])", errors: [{ messageId: "computed" }] },
    { code: "(zip) => zip.extractAllTo(path.resolve(dir, name), true)", errors: [{ messageId: "computed" }] },
    { code: "(value) => value.replace(`${format(a)}`, build())", errors: [{ messageId: "computed" }, { messageId: "computed" }] },
    { code: "async (client) => client.send(await build())", errors: [{ messageId: "computed" }] },
  ],
});
