import { expect, test } from "vitest";
import { youSaid } from "../src/words";

test("shows her words and what the coach took them to mean", () => {
  expect(youSaid("முழங்கால் வலிக்கிறது.", "sore_knee")).toEqual([
    "“முழங்கால் வலிக்கிறது”",
    "You said: My knee hurts",
  ]);
});

test("a long answer is cut short", () => {
  const [tamil] = youSaid("a".repeat(300), "unclear");
  expect(tamil).toContain(`${"a".repeat(60)}…`);
  expect(tamil.length).toBeLessThan(90);
});
