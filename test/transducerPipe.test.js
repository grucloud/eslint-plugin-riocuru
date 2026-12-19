import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

const name = "no-transducer-pipe";
RuleTester.describe = describe;
RuleTester.it = it;

const errors = [{ messageId: "pipe" }];
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
tester.run(name, plugin.rules[name], {
  valid: [
    "compose(Transducer.map(inc), Transducer.filter(isOdd))",
    "transform(compose(Transducer.map(inc), Transducer.passthrough), [])",
    "pipe(map(inc), filter(isOdd))",
    "pipe(rows, get(\"items\"), transform(Transducer.map(inc), []))",
    "pipe(Other.map(inc), filter(isOdd))",
    "pipe(...stages)",
    'import { Transducer } from "other"; pipe(Transducer.map(inc), Transducer.filter(isOdd))',
    "other.pipe(Transducer.map(inc), Transducer.filter(isOdd))",
  ],
  invalid: [
    { code: "pipe(Transducer.map(inc), Transducer.filter(isOdd))", errors },
    { code: "transform(pipe(Transducer.filter(isOdd), square), [])", errors },
    { code: "pipe(Transducer.passthrough, Transducer.map(inc))", errors },
    { code: "pipe(Transducer.tryCatch(load, report), Transducer.forEach(log))", errors },
    {
      code: 'import { pipe as flow, Transducer as T } from "riocuru"; flow(T.map(inc), T.filter(isOdd))',
      errors,
    },
    { code: "riocuru.pipe(riocuru.Transducer.map(inc), riocuru.Transducer.filter(isOdd))", errors },
  ],
});
