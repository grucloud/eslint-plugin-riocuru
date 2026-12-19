import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "no-simple-transform";
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "transform(compose(Transducer.filter(isOdd), Transducer.map(square)), [])",
    "transform(Transducer.map(square), new Set())",
    'transform(Transducer.map(square), "")',
    "transform(Transducer.map(square), [0])",
    "transform(Transducer.map(square), (xs) => [])",
    "transform(Transducer.map(square), () => [0])",
    "transform(Transducer.forEach(log), [])",
    "transform(Transducer.tryCatch(Transducer.map(load), report), [])",
    "transform(Transducer.map(square, extra), [])",
    "transform(Transducer.map(square))",
    "transform(squares, [])",
    "transform(Transducer.other, [])",
    "transform(Transducer, [])",
    "transform(map(square), [])",
    "transform(...args)",
    'import { transform } from "other"; transform(Transducer.map(square), [])',
    "other.transform(Transducer.map(square), [])",
  ],
  invalid: [
    {
      code: "transform(Transducer.map(square), [])",
      errors: [{
        message: "transform(Transducer.map(square), []) builds an array: on an array, use flatMap(square), or map(square) when it never returns an array.",
      }],
    },
    {
      code: "transform(Transducer.map(({ name }) => name), () => [])",
      errors: [{ messageId: "map", data: { fn: "({ name }) => name" } }],
    },
    {
      code: "transform(Transducer.filter(isOdd), [])",
      errors: [{
        message: "transform(Transducer.filter(isOdd), []) builds an array: on an array, use filter(isOdd) when the items are not arrays.",
      }],
    },
    {
      code: "transform(Transducer.flatMap(powers), [])",
      errors: [{
        message: "transform(Transducer.flatMap(powers), []) builds an array: on an array, use flatMap(powers) when its arrays hold no arrays.",
      }],
    },
    {
      code: "transform(Transducer.passthrough, [])",
      errors: [{
        message: "transform(Transducer.passthrough, []) copies the items into an array: use flatten on an array, or values then flatten on an object.",
      }],
    },
    {
      code: 'import { transform as fold, Transducer as T } from "riocuru"; fold(T.map(square), [])',
      errors: [{ messageId: "map" }],
    },
    {
      code: "riocuru.transform(riocuru.Transducer.filter(isOdd), [])",
      errors: [{ messageId: "filter" }],
    },
  ],
});
