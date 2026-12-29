import { expect, test, vi } from "vitest";
import { Coach, type Tools } from "../src/coach";
import type { Meaning, MoveSet, Question } from "../src/engine";

function setup(overrides: Partial<Tools> = {}) {
  const spoken: string[] = [];
  const tools: Tools = {
    say: vi.fn(async (line: string) => void spoken.push(line)),
    move: vi.fn(async () => {}),
    wait: vi.fn(() => new Promise<void>(() => {})),
    listen: vi.fn(() => new Promise<never>(() => {})),
    plan: vi.fn(async () => [{ move: "heel_drops", seconds: 30 }]),
    minutesLeft: () => 15,
    finished: vi.fn(),
    ...overrides,
  };
  const coach = new Coach(tools, () => {});
  return { coach, tools, spoken };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

test("runs a short session from the first tap to the end", async () => {
  const { coach, tools, spoken } = setup({ listen: vi.fn(async () => ({ meaning: "fine" as const, text: "" })) });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();

  expect(spoken).toEqual(["family_hello", "ask_hurts", "lets_go", "move_heel_drops", "end_finished", "family_well_done"]);
  expect(coach.state.end).toBe("finished");
  expect(tools.finished).toHaveBeenCalledTimes(1);
});

test("stopping cancels the sound, so nothing old is said afterwards", async () => {
  let finishSpeaking = () => {};
  let signal: AbortSignal | undefined;
  const { coach, tools } = setup({
    say: vi.fn((line: string, given: AbortSignal) => {
      if (line !== "family_hello") return Promise.resolve();
      signal = given;
      return new Promise<void>((resolve) => (finishSpeaking = resolve));
    }),
  });
  coach.send({ type: "choose", kind: "cooking" });
  coach.send({ type: "stop" });
  finishSpeaking();
  await settle();

  expect(signal?.aborted).toBe(true);
  expect(tools.listen).not.toHaveBeenCalled();
});

test("a late answer from an old question is ignored", async () => {
  let reply = (_: { meaning: "fine"; text: string }) => {};
  const { coach } = setup({ listen: vi.fn(() => new Promise<{ meaning: "fine"; text: string }>((r) => (reply = r))) });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  coach.send({ type: "whistle" });
  reply({ meaning: "fine", text: "" });
  await settle();

  expect(coach.state.screen).toBe("paused");
});

test("when listening fails, the buttons stay and nothing moves on", async () => {
  const { coach } = setup({ listen: vi.fn(async () => null) });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();

  expect(coach.state.question).toBe("hurts");
  expect(coach.voiceWorks).toBe(false);
});

test("a sound that fails to play does not freeze the session", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { coach, tools } = setup({ say: vi.fn(async () => Promise.reject(new Error("no sound"))) });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();

  expect(tools.listen).toHaveBeenCalled();
});

test("the session is recorded once, however it ends", async () => {
  const { coach, tools } = setup();
  coach.send({ type: "choose", kind: "cooking" });
  coach.send({ type: "stop" });
  coach.send({ type: "stop" });
  await settle();

  expect(tools.finished).toHaveBeenCalledTimes(1);
});

test("an error while listening leaves the buttons working", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { coach } = setup({ listen: vi.fn(async () => Promise.reject(new Error("microphone lost"))) });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  expect(coach.voiceWorks).toBe(false);
  expect(coach.doing.what).toBe("nothing");

  coach.send({ type: "heard", question: "hurts", meaning: "fine", text: "" });
  await settle();
  expect(coach.state.screen).not.toBe("asking");
});

type Answer = { meaning: Meaning; text: string };

/** A session where answers arrive only when the test gives them. */
function inHand(overrides: Partial<Tools> = {}) {
  const asked: { question: Question; reply: (meaning: Meaning) => Promise<unknown>; signal: AbortSignal }[] = [];
  const session = setup({
    listen: vi.fn(
      (question: Question, signal: AbortSignal) =>
        new Promise<Answer>((resolve) => {
          asked.push({ question, signal, reply: (meaning) => (resolve({ meaning, text: "" }), settle()) });
        }),
    ),
    // The stove check passes at once. The long waits do not.
    wait: vi.fn((seconds: number) => (seconds <= 20 ? Promise.resolve() : new Promise<void>(() => {}))),
    plan: vi.fn(async () => [
      { move: "heel_drops", seconds: 30 },
      { move: "wall_push_ups", seconds: 30 },
    ]),
    ...overrides,
  });
  return { ...session, asked };
}

test("a pain answer cut off by the whistle is asked for again, and no exercise follows it", async () => {
  const { coach, tools, spoken, asked } = inHand();
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  await asked[0].reply("fine");
  expect(asked[1].question).toBe("set_end");

  // Her answer is still being understood when the cooker whistles, twice.
  coach.send({ type: "whistle" });
  coach.send({ type: "whistle" });
  await settle();
  expect(asked[1].signal.aborted).toBe(true);
  await asked[1].reply("pain");
  expect(coach.state.screen).toBe("paused");

  spoken.length = 0;
  await asked.at(-1)!.reply("ready");
  expect(spoken).toEqual(["ask_set_end"]);
  expect(tools.move).toHaveBeenCalledTimes(1);

  await asked.at(-1)!.reply("pain");
  expect(coach.state.end).toBe("pain");
  expect(tools.move).toHaveBeenCalledTimes(1);
});

test("a whistle while the pain answer is being understood asks about pain again", async () => {
  const { coach, tools, asked } = inHand();
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  coach.send({ type: "whistle" });
  await asked[0].reply("fine");
  await asked.at(-1)!.reply("ready");

  expect(asked.at(-1)!.question).toBe("hurts");
  expect(tools.plan).not.toHaveBeenCalled();
  expect(tools.move).not.toHaveBeenCalled();
});

test("Stop works while the plan is being made, and a late plan is ignored", async () => {
  let arrive = () => {};
  const { coach, tools } = setup({
    plan: vi.fn(() => new Promise<MoveSet[]>((resolve) => (arrive = () => resolve([{ move: "heel_drops", seconds: 30 }])))),
  });
  coach.send({ type: "choose", kind: "cooking" });
  coach.send({ type: "heard", question: "hurts", meaning: "fine", text: "" });
  await settle();
  expect(coach.state.screen).toBe("planning");
  coach.send({ type: "stop" });
  arrive();
  await settle();

  expect(coach.state.end).toBe("stopped");
  expect(tools.move).not.toHaveBeenCalled();
});

test("hiding the page during a set stops the count, and she is asked on return", async () => {
  let counting: AbortSignal | undefined;
  const { coach, tools, spoken, asked } = inHand({
    move: vi.fn((_: string, __: number, signal: AbortSignal) => {
      counting = signal;
      return new Promise<void>(() => {});
    }),
  });
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  await asked[0].reply("fine");
  spoken.length = 0;

  coach.send({ type: "hidden" });
  await settle();
  expect(counting?.aborted).toBe(true);
  expect(spoken).toEqual([]);
  expect(coach.state.setsDone).toBe(0);

  coach.send({ type: "shown" });
  await settle();
  expect(spoken).toEqual(["ask_ready"]);
  await asked.at(-1)!.reply("ready");
  expect(tools.move).toHaveBeenCalledTimes(2);
});

test("hiding the page during a question leaves the question running", async () => {
  const { coach, asked } = inHand();
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  coach.send({ type: "hidden" });

  expect(asked[0].signal.aborted).toBe(false);
  expect(coach.state.away).toBe(true);
});

test("leaving cancels everything, and a new session can start, again and again", async () => {
  const { coach, asked } = inHand();
  for (let round = 0; round < 3; round++) {
    coach.send({ type: "choose", kind: "cooking" });
    await settle();
    const question = asked.at(-1)!;
    coach.leave();
    expect(question.signal.aborted).toBe(true);
    expect(coach.state.screen).toBe("home");
    expect(coach.state.kind).toBeUndefined();
    expect(coach.doing.what).toBe("nothing");
  }
});

/** Answers are never clear, and each wait ends only when the test says so. */
function unheard() {
  const waits: { seconds: number; signal: AbortSignal; over: () => Promise<unknown> }[] = [];
  const session = setup({
    listen: vi.fn(async () => ({ meaning: "unclear" as const, text: "" })),
    wait: vi.fn((seconds: number, signal: AbortSignal) => new Promise<void>((resolve) => {
      waits.push({ seconds, signal, over: () => (resolve(), settle()) });
    })),
  });
  return { ...session, waits };
}

test("two unclear answers about pain leave the question there, and after five minutes the session ends", async () => {
  const { coach, tools, spoken, waits } = unheard();
  coach.send({ type: "choose", kind: "cooking" });
  await settle();

  expect(coach.state).toMatchObject({ screen: "asking", question: "hurts" });
  expect(spoken).not.toContain("end_unclear");
  expect(waits.map((wait) => wait.seconds)).toEqual([300]);

  await waits[0].over();
  expect(coach.state.end).toBe("unclear");
  expect(spoken.at(-1)).toBe("end_unclear");
  expect(tools.move).not.toHaveBeenCalled();
  expect(tools.finished).toHaveBeenCalledTimes(1);
});

test("a button answer while the question is held cancels the five minutes", async () => {
  const { coach, tools, waits } = unheard();
  coach.send({ type: "choose", kind: "cooking" });
  await settle();
  coach.send({ type: "heard", question: "hurts", meaning: "fine", text: "" });
  await settle();

  expect(waits[0].signal.aborted).toBe(true);
  await waits[0].over();
  expect(coach.state.end).not.toBe("unclear");
  expect(tools.move).toHaveBeenCalledTimes(1);
});

test("what she said is kept until something else happens, and a button leaves nothing", async () => {
  const { coach } = setup();
  coach.send({ type: "choose", kind: "cooking" });
  coach.send({ type: "heard", question: "hurts", meaning: "pain", text: "நெஞ்சு வலிக்கிறது" });
  expect(coach.state.end).toBe("pain");
  expect(coach.heard).toEqual({ meaning: "pain", text: "நெஞ்சு வலிக்கிறது" });

  coach.leave();
  expect(coach.heard).toBeNull();
  coach.send({ type: "choose", kind: "cooking" });
  coach.send({ type: "heard", question: "hurts", meaning: "unclear", text: "டிவி" });
  expect(coach.heard?.text).toBe("டிவி");
  coach.send({ type: "heard", question: "hurts", meaning: "fine", text: "" });
  expect(coach.heard).toBeNull();
});
