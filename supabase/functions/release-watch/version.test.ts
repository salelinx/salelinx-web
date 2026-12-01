import { assert, assertFalse } from "jsr:@std/assert";
import { newer } from "./version.ts";

Deno.test("newer compares versions numerically", () => {
  assert(newer("1.3.0", "1.2.9"));
  assert(newer("1.1.10", "1.1.9"));
  assertFalse(newer("1.3.0", "1.3.0"));
  assertFalse(newer("1.2.9", "1.3"));
});
