import "@fontsource/baloo-thambi-2/tamil-500.css";
import "@fontsource/baloo-thambi-2/tamil-700.css";
import "@fontsource/baloo-thambi-2/latin-500.css";
import "@fontsource/baloo-thambi-2/latin-700.css";
import "./style.css";
import lines from "../../shared/lines.json";
import { getPlan, sendAnswer } from "./api";
import { MESSAGE_SECONDS, pause, Phone, playMessage } from "./audio";
import { Coach } from "./coach";
import { Diary } from "./diary";
import { FAMILY_LINES, WAIT_SECONDS, type FamilyLine, type Kind, type State } from "./engine";
import { Family, type Found } from "./family";
import { showMove } from "./figures";
import { day, floor, ring } from "./kolam";
import { kolamPicture, share } from "./share";
import { linked } from "./signals";
import { TapGuard } from "./taps";
import { FAMILY, forFamily, KINDS, LEFT_OUT, MESSAGES, MOVES, REPLIES, SHARE, todayMinutes, WEEKDAYS, WORDS, youSaid, type Words } from "./words";

const WAKE_PATIENCE = 2; // seconds
const GET_READY = 1; // seconds, for "speak now" to be read out before recording

const app = document.querySelector<HTMLElement>("#app")!;
// With storage blocked, even naming localStorage can throw, so it is only named inside the calls.
const diary = new Diary({
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});
const family = new Family();
let phone: Phone | null = null;
let stopFigure = () => {};
let thinking = false;
let lastLine = "ask_start";

const coach = new Coach(
  {
    say: (line, signal) => phone!.say(line, signal),
    move: (move, seconds, signal) => phone!.move(move, seconds, signal),
    wait: pause,
    listen: async (question, signal) => {
      const clip = await phone!.record(signal);
      if (!clip) return null;
      thinking = true;
      render();
      const heard = await sendAnswer(clip, question, signal);
      thinking = false;
      return heard;
    },
    plan: (kind, soreness, said) => getPlan(kind, soreness, said, diary.lastMoves()),
    minutesLeft: () => diary.minutesLeft(),
    finished: ({ kind, setsDone, sets }) => {
      const strength = kind !== "steps" ? sets.slice(0, setsDone).map((set) => set.move) : [];
      if (kind) diary.record(kind, setsDone, sets.length, strength);
    },
  },
  () => {
    thinking = false;
    render();
  },
);

type Child = Node | string | false | null | undefined;
function h(tag: string, attributes: Record<string, string | (() => void)> = {}, ...children: Child[]): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === "function") {
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        value();
      });
    } else element.setAttribute(name, value);
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

const both = ([tamil, english]: Words, tag = "span") =>
  h(tag, { class: "both" }, h("span", { lang: "ta" }, tamil), h("small", { lang: "en" }, english));
const button = (words: Words, action: () => void, look = "", extra: Record<string, string> = {}) =>
  h("button", { class: look, type: "button", "data-key": words[1], onclick: action, ...extra }, both(words));

// Screen readers hear changes from one hidden place. The coach's own words are not repeated there.
const news = h("div", { class: "unseen", role: "status" });
document.body.append(news);
let announcing = 0;
function hush(): void {
  clearTimeout(announcing);
  news.replaceChildren();
}
function announce(words: Words): void {
  hush();
  // Added a moment after clearing, so the same words are read a second time.
  announcing = window.setTimeout(() => news.append(both(words)), 100);
}

function caption(): Words {
  const { state, doing } = coach;
  if (doing.what === "saying") {
    // A family message has no written line, so the question that follows it is shown.
    if (doing.line in lines) lastLine = doing.line;
    else if (state.screen === "asking") lastLine = `ask_${state.question}`;
  }
  const line = lines[lastLine as keyof typeof lines];
  return [line["ta-IN"], line.en];
}
function statusWords(): Words | false {
  if (thinking || coach.state.screen === "planning") return WORDS.thinking;
  if (coach.doing.what === "listening") return WORDS.listening;
  return !coach.voiceWorks && WORDS.buttonsOnly;
}

function status(): HTMLElement {
  const words = statusWords();
  const look = words === WORDS.listening ? "status live" : "status";
  return h("div", { class: look }, words && both(words));
}

/** Shows her what was heard, so she can tell when it was heard wrongly. */
function heard(): HTMLElement | null {
  return coach.heard && h("p", { class: "heard" }, both(youSaid(coach.heard.text, coach.heard.meaning)));
}

let lastStatus: Words | false = false;
function announceStatus(): void {
  let words: Words | false = false;
  if (phone) words = statusWords();
  // Nothing is read out while she records, or it would be recorded too.
  else if (voices?.recording && !voices.recording.since) words = WORDS.thinking;
  if (words === lastStatus) return;
  lastStatus = words;
  // "Listening" is left to the tick, for the same reason.
  if (words && words !== WORDS.listening) announce(words);
}

/** A chain kolam. Each loop goes around one set, and closes when it is done. */
function kolam(state: State): HTMLElement {
  const wide = 40;
  const count = state.sets.length;
  const wave = (side: number) =>
    "M0 30" + state.sets.map((_, i) => `Q${i * wide + wide / 2} ${30 + side * (i % 2 ? -44 : 44)} ${(i + 1) * wide} 30`).join("");
  const dots = state.sets.map((_, i) => `<circle cx="${i * wide + wide / 2}" cy="30" r="3.5"/>`).join("");
  const holder = h("div", { class: "kolam", role: "img", "aria-label": `${state.setsDone} / ${count}` });
  holder.innerHTML =
    `<svg viewBox="-4 2 ${count * wide + 8} 56">${dots}` +
    [1, -1].map((side) => `<path class="faint" d="${wave(side)}"/><path class="drawn" pathLength="1" d="${wave(side)}"/>`).join("") +
    "</svg>";
  return holder;
}

/** The move in the middle, and a ring of kolam that closes as the sets are done. */
function stage(state: State): HTMLElement {
  const holder = h("div", { class: "ring", role: "img", "aria-label": `${state.setsDone} / ${state.sets.length}` });
  holder.innerHTML = ring(state.sets.length);
  return h("div", { class: "stage" }, holder, h("div", { class: "figure" }));
}

function picture(look: string, svg: string): HTMLElement {
  const holder = h("span", { class: look, "aria-hidden": "true" });
  holder.innerHTML = svg;
  return holder;
}

// When this screen came up, so that drawing it again does not start its kolam from the beginning.
let placeSince = 0;
function bigFloor(): HTMLElement {
  const element = picture("floor", floor());
  element.style.setProperty("--since", `${((performance.now() - placeSince) / 1000).toFixed(2)}s`);
  return element;
}

const ICONS: Record<Kind | "family", string> = {
  cooking: '<path d="M9 21H39V32A7 7 0 0 1 32 39H16A7 7 0 0 1 9 32ZM5 21H43M18 14Q15 11 18 7M25 14Q22 11 25 7M32 14Q29 11 32 7"/>',
  steps: '<path d="M27 15L22 26L29 32L27 42M22 26L18 34L11 38M27 15L18 20L15 27M27 15L32 22L38 23"/><circle cx="29" cy="7.5" r="3.5"/>',
  free: '<circle cx="24" cy="24" r="7"/><path d="M24 6V11M24 37V42M6 24H11M37 24H42M11.3 11.3L14.8 14.8M33.2 33.2L36.7 36.7M11.3 36.7L14.8 33.2M33.2 14.8L36.7 11.3"/>',
  family: '<path d="M24 41L9.5 26.5A9 9 0 0 1 24 15.5A9 9 0 0 1 38.5 26.5Z"/>',
};
const icon = (name: Kind | "family") => picture(`icon ${name}`, `<svg viewBox="0 0 48 48">${ICONS[name]}</svg>`);

/** This week, one small kolam for each day she moved. A day she missed keeps its dots, and nothing is said about it. */
function week(): HTMLElement {
  const days = diary.week();
  const moved = days.filter((one) => one.moved).length;
  return h(
    "div",
    { class: "week", role: "img", "aria-label": `${moved} / ${days.length}` },
    ...days.map(({ weekday, moved }) => {
      const [tamil, english] = WEEKDAYS[weekday];
      return h("span", {}, picture("day", day(moved)), h("span", { lang: "ta" }, tamil), h("small", { lang: "en" }, english));
    }),
  );
}

let shareNote: Words | null = null;
let sharing = false;
async function sendToFamily(minutes: number): Promise<void> {
  if (sharing) return;
  sharing = true;
  shareNote = null;
  try {
    const [line] = forFamily(minutes);
    const outcome = await share(await kolamPicture(line, WORDS.title[0]), `${line}\n${WORDS.title[0]}: ${location.origin}`);
    if (outcome === "saved") shareNote = SHARE.saved;
  } catch (error) {
    console.error("Could not make the picture", error);
    shareNote = SHARE.failed;
  }
  sharing = false;
  if (coach.state.screen !== "ended") shareNote = null;
  if (shareNote) announce(shareNote);
  render();
}

interface Recording {
  line: FamilyLine;
  since?: number;
  done: AbortController;
  discard: AbortController;
}

// The Family voice screen. Null while it is closed.
let voices: {
  /** Left out until it is known whether a message is saved. */
  saved: Partial<Record<FamilyLine, "saved" | "none" | "unreadable">>;
  /** What was deleted or replaced, held in memory until she leaves the screen. */
  old: Partial<Record<FamilyLine, Blob>>;
  recording?: Recording;
  playing?: FamilyLine;
  notes: Partial<Record<FamilyLine, Words>>;
  /** Aborted on leaving, so nothing on this screen goes on behind the welcome screen. */
  left: AbortController;
} | null = null;
let playing = new AbortController();

const kept = (found: Found) => (found instanceof Blob ? "saved" : found);

/** `view` is the screen that was open when the work began. She may have left it since. */
function showNote(view: NonNullable<typeof voices>, line: FamilyLine, words: Words): void {
  view.notes[line] = words;
  if (voices === view) announce(words);
}

async function openFamily(): Promise<void> {
  const view: NonNullable<typeof voices> = { saved: {}, old: {}, notes: {}, left: new AbortController() };
  voices = view;
  render();
  for (const line of FAMILY_LINES) {
    const found = await family.find(line);
    if (voices !== view) return;
    view.saved[line] = kept(found);
    if (found === "unreadable") showNote(view, line, FAMILY.notPlayed);
    render();
  }
}

function closeFamily(): void {
  voices?.left.abort();
  voices = null;
  hush();
  render();
}

function stopPlaying(): void {
  playing.abort();
  if (voices) voices.playing = undefined;
}

/** Throws away a recording that is under way, and turns the microphone off. */
function discardRecording(): void {
  if (!voices?.recording) return;
  voices.recording.discard.abort();
  voices.recording = undefined;
  render();
}

async function record(line: FamilyLine): Promise<void> {
  const view = voices!;
  if (view.recording) return;
  stopPlaying();
  const mine: Recording = { line, done: new AbortController(), discard: new AbortController() };
  delete view.notes[line];
  view.recording = mine;
  render();
  try {
    const clip = await new Phone().recordMessage(
      mine.done.signal,
      linked([view.left.signal, mine.discard.signal]),
      () => {
        mine.since = Date.now();
        render();
      },
      async () => {
        announce(FAMILY.speak);
        await pause(GET_READY, mine.discard.signal);
      },
    );
    if (clip === "refused" || clip === "silent" || clip === "whistle") showNote(view, line, FAMILY[clip]);
    else if (clip) {
      const before = await family.find(line);
      await family.save(line, clip);
      if (before instanceof Blob) view.old[line] = before;
      view.saved[line] = "saved";
      announce(FAMILY.saved);
    }
  } catch (error) {
    console.error("Could not keep a family message", error);
    showNote(view, line, FAMILY.notSaved);
  }
  if (view.recording === mine) view.recording = undefined;
  render();
}

async function play(line: FamilyLine): Promise<void> {
  const view = voices!;
  const wasPlaying = view.playing === line;
  stopPlaying();
  if (wasPlaying) return render();
  const mine = (playing = new AbortController());
  view.playing = line;
  delete view.notes[line];
  render();
  try {
    await playMessage(line, linked([mine.signal, view.left.signal]));
    if (!mine.signal.aborted) view.saved[line] = "saved";
  } catch (error) {
    console.error("Could not play a family message", error);
    if (!mine.signal.aborted) showNote(view, line, FAMILY.notPlayed);
  }
  if (playing === mine) view.playing = undefined;
  render();
}

async function remove(line: FamilyLine): Promise<void> {
  const view = voices!;
  stopPlaying();
  delete view.notes[line];
  try {
    const before = await family.find(line);
    await family.delete(line);
    if (before instanceof Blob) view.old[line] = before;
    view.saved[line] = "none";
    announce(FAMILY.deleted);
  } catch (error) {
    console.error("Could not delete a family message", error);
    showNote(view, line, FAMILY.notDeleted);
  }
  render();
}

/** Puts the old message back. What it replaces is held in turn, so nothing is lost by a wrong tap. */
async function restore(line: FamilyLine): Promise<void> {
  const view = voices!;
  const clip = view.old[line];
  if (!clip) return;
  stopPlaying();
  delete view.notes[line];
  try {
    const current = await family.find(line);
    await family.save(line, clip);
    if (current instanceof Blob) view.old[line] = current;
    else delete view.old[line];
    view.saved[line] = "saved";
    announce(FAMILY.restored);
  } catch (error) {
    console.error("Could not bring back a family message", error);
    showNote(view, line, FAMILY.notSaved);
  }
  render();
}

function message(view: NonNullable<typeof voices>, line: FamilyLine): HTMLElement {
  const id = `${line}-title`;
  const action = (name: string, words: Words, act: () => void, look = "") =>
    button(words, act, look, { "data-key": `${line}-${name}`, "aria-describedby": id });
  const title = both(MESSAGES[line], "h3");
  title.id = id;
  const saved = view.saved[line];
  const note = view.notes[line];
  const isPlaying = view.playing === line;
  return h(
    "div",
    { class: "message", role: "group", "aria-labelledby": id },
    title,
    saved === undefined
      ? h("div", { class: "status wait" }, both(WORDS.thinking))
      : saved === "none"
        ? action("record", FAMILY.record, () => record(line), "main")
        : h(
            "div",
            { class: "row" },
            action("play", isPlaying ? WORDS.stop : FAMILY.play, () => play(line), isPlaying ? "stop" : "main"),
            action("record", FAMILY.redo, () => record(line)),
            action("delete", FAMILY.delete, () => remove(line), "warn"),
          ),
    note && h("p", { class: "note" }, both(note)),
    view.old[line] && action("undo", FAMILY.undo, () => restore(line), "quiet undo"),
  );
}

function familyScreen(view: NonNullable<typeof voices>): Child[] {
  const back = (look: string) => button(WORDS.again, closeFamily, look);
  const { recording } = view;
  if (recording) {
    const started = Boolean(recording.since);
    return [
      both(MESSAGES[recording.line], "h2"),
      h("div", { class: started ? "status live" : "status" }, both(started ? FAMILY.speak : WORDS.thinking)),
      h("div", { class: "clock" }),
      // Until the microphone is on there is nothing to stop.
      button(WORDS.stop, () => recording.done.abort(), "stop huge", started ? {} : { disabled: "" }),
      back("quiet far"),
    ];
  }
  return [
    both(FAMILY.title, "h2"),
    both(FAMILY.private, "p"),
    ...FAMILY_LINES.map((line) => message(view, line)),
    back("quiet"),
  ];
}

function welcome(): HTMLElement[] {
  return [
    h("header", {}, bigFloor(), both(WORDS.title, "h1"), both(WORDS.promise, "p")),
    h("button", { class: "main huge", type: "button", onclick: open }, both(WORDS.start)),
    h("button", { class: "quiet with-icon", type: "button", "data-key": FAMILY.title[1], onclick: openFamily }, icon("family"), both(FAMILY.title)),
    h("footer", {}, both(WORDS.doctor, "p"), both(WORDS.microphone, "p"), both(WORDS.notAlarm, "p")),
  ];
}

// Only the phone is told. The coach carries on with whatever it is saying or hearing.
function switchCooker(): void {
  diary.cookerOn = !diary.cookerOn;
  if (phone) phone.listensForCooker = diary.cookerOn;
  render();
}

function cookerSwitch(): HTMLElement {
  const on = diary.cookerOn;
  return h(
    "button",
    { class: "switch", type: "button", role: "switch", "aria-checked": String(on), "data-key": "cooker", onclick: switchCooker },
    both(WORDS.cooker),
    // A screen reader has this from aria-checked, so it is not read twice.
    h("span", { class: "state", "aria-hidden": "true" }, h("span", { class: "knob" }), both(on ? WORDS.on : WORDS.off)),
  );
}

function screen(state: State): Child[] {
  const reply = (question: keyof typeof REPLIES) =>
    REPLIES[question].map(([meaning, words, tone]) =>
      button(
        words,
        () => coach.send({ type: "heard", question, meaning, text: "" }),
        tone,
        meaning === "pain" || meaning === "dizzy" ? { "data-urgent": meaning } : {},
      ),
    );
  const stop = button(WORDS.stop, () => coach.send({ type: "stop" }), "stop", { "data-urgent": "stop" });
  const whistled = diary.cookerOn && state.kind !== "steps" && button(WORDS.whistled, () => coach.send({ type: "whistle" }), "quiet");
  const spoken = both(caption(), "h2");

  switch (state.screen) {
    case "home": {
      const kinds = (["cooking", "steps", "free"] as Kind[]).map((kind) =>
        h(
          "button",
          { class: `kind with-icon ${kind}`, type: "button", "data-key": KINDS[kind][1], onclick: () => coach.send({ type: "choose", kind }) },
          icon(kind),
          both(KINDS[kind]),
        ),
      );
      const speak = coach.doing.what === "nothing" && button(WORDS.speak, () => coach.send({ type: "open" }), "quiet");
      // With no microphone there is nothing to switch.
      const cooker = phone?.hears && cookerSwitch();
      const line = cooker && diary.cookerOn && both(WORDS.waitingForWhistle, "p");
      return [both(caption(), "h2"), h("div", { class: "choices" }, ...kinds), cooker, line, status(), speak];
    }
    case "asking":
      return [
        state.sets.length > 0 && kolam(state),
        spoken,
        // It takes the place of the status, so nothing below it moves.
        statusWords() ? status() : (heard() ?? status()),
        h("div", { class: "choices" }, ...reply(state.question as keyof typeof REPLIES)),
        h("div", { class: "row" }, whistled, stop),
      ];
    case "planning":
      return [heard(), spoken, status(), stop];
    case "waiting":
      return [
        h("div", { class: "clock" }),
        both(WORDS.minutesLeft, "h2"),
        button(WORDS.startNow, () => coach.send({ type: "heard", question: "steps_when", meaning: "now", text: "" }), "main"),
        stop,
      ];
    case "moving": {
      const { move } = state.sets[state.setsDone];
      return [
        stage(state),
        both(MOVES[move], "h2"),
        // What the voice says, for someone in the house who reads English.
        h("p", { class: "how", lang: "en" }, lines[`move_${move}` as keyof typeof lines].en),
        state.leftOut && h("p", { class: "left-out" }, both(LEFT_OUT[state.leftOut])),
        h("div", { class: "clock" }),
        // A tap anywhere stops a set, and the button does the same from a keyboard. It is not marked
        // urgent: it is new here, and a double tap on the screen before must not press it.
        h("div", { class: "row" }, whistled, button(WORDS.tapToStop, () => coach.send({ type: "stop" }), "quiet")),
      ];
    }
    case "resting":
      return [kolam(state), both(WORDS.rest, "h2"), h("div", { class: "clock" }), stop];
    case "paused":
      return [heard(), spoken, status(), ...reply("ready"), stop];
    case "ended": {
      const minutes = diary.minutesToShow(state.end);
      const today = minutes > 0 && h("p", { class: "today" }, both(todayMinutes(minutes)));
      // The whole kolam is only for a session done to the end.
      const drawing = state.end === "finished" ? bigFloor() : state.sets.length > 0 && kolam(state);
      const send = state.end === "finished" && minutes > 0;
      return [
        drawing,
        heard(),
        spoken,
        today,
        minutes > 0 && week(),
        send && button(SHARE.send, () => void sendToFamily(minutes), "main"),
        shareNote && h("p", { class: "share-note" }, both(shareNote)),
        button(WORDS.again, leaveSession, send ? "quiet" : "main"),
      ];
    }
  }
}

/** Puts the new screen in place, keeping a keyboard or screen reader where it was. */
function draw(children: Node[]): void {
  const redraw = app.childNodes.length > 0;
  const focused = app.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  const heading = (node: ParentNode) => node.querySelector<HTMLElement>("h1, h2");
  for (const child of children) {
    const element = child as HTMLElement;
    (element.matches("h1, h2") ? element : heading(element))?.setAttribute("tabindex", "-1");
  }
  // An unchanged heading that has focus stays in place, or it would be read out again.
  const same = focused?.parentElement === app ? children.findIndex((child) => child.isEqualNode(focused)) : -1;
  if (same >= 0) {
    for (const child of [...app.childNodes]) if (child !== focused) child.remove();
    focused!.before(...children.slice(0, same));
    focused!.after(...children.slice(same + 1));
    return;
  }
  app.replaceChildren(...children);
  if (!redraw) return;
  const key = focused?.dataset.key;
  const match = key ? app.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]:not(:disabled)`) : null;
  (match ?? heading(app))?.focus({ preventScroll: true });
}

const taps = new TapGuard();
let place = "";
let shown = "";
function render(): void {
  const { state, doing } = coach;
  document.body.dataset.screen = phone ? state.screen : voices ? "family" : "welcome";
  const live = voices ? Boolean(voices.recording?.since) : doing.what === "listening" && !thinking;
  document.body.classList.toggle("live", live);
  announceStatus();
  const now = JSON.stringify([!phone, phone?.hears, diary.cookerOn, state, doing, thinking, coach.voiceWorks, coach.heard, voices, shareNote]);
  if (now === shown) return;
  shown = now;

  // What the buttons do changes with the screen, the question and what is saved.
  const where = phone
    ? `${state.screen} ${state.screen === "asking" ? state.question : ""}`
    : voices
      ? `family ${voices.recording?.line ?? ""}`
      : "welcome";
  if (where !== place) placeSince = performance.now();

  stopFigure();
  stopFigure = () => {};
  const children = phone ? screen(state) : voices ? familyScreen(voices) : welcome();
  draw(children.filter((child): child is Node => child instanceof Node));
  const figure = app.querySelector(".figure");
  if (figure) stopFigure = showMove(figure, state.sets[state.setsDone].move);

  const urgent = [...app.querySelectorAll<HTMLElement>("[data-urgent]")].map((element) => element.dataset.urgent!);
  // A tap anywhere stops a set, so that screen offers Stop too.
  if (phone && state.screen === "moving") urgent.push("stop");
  taps.show(voices && !voices.recording ? `${where} ${JSON.stringify(voices.saved)}` : where, urgent, performance.now());
  if (where !== place) window.scrollTo(0, 0);
  place = where;
  tick();
}

function tick(): void {
  const { state, doing } = coach;
  const running = doing.what === "moving" || doing.what === "waiting" ? doing : null;
  const passed = running ? Math.min(running.seconds, (Date.now() - running.since) / 1000) : 0;
  const clock = app.querySelector(".clock");
  if (voices) {
    const since = voices.recording?.since;
    if (clock) clock.textContent = since ? String(Math.max(0, Math.ceil(MESSAGE_SECONDS - (Date.now() - since) / 1000))) : "";
    return;
  }
  if (clock) {
    const planned = state.screen === "waiting" ? WAIT_SECONDS : 0;
    const left = Math.ceil(running ? running.seconds - passed : planned);
    clock.textContent = left > 99 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : left ? String(left) : "";
  }
  const share = doing.what === "moving" && running ? passed / running.seconds : 0;
  const progress = state.sets.length ? Math.min(1, (state.setsDone + share) / state.sets.length) : 0;
  for (const line of app.querySelectorAll<SVGPathElement>(".drawn")) line.style.strokeDashoffset = String(1 - progress);
}
setInterval(tick, 250);

async function open(): Promise<void> {
  if (phone) return;
  const opened = new Phone(() => {
    if (coach.state.kind !== "steps" || coach.state.screen === "home") coach.send({ type: "whistle" });
  });
  opened.listensForCooker = diary.cookerOn;
  phone = opened;
  render();
  await opened.open();
  // While the phone was asking, she may have left, or already started or finished a session.
  if (phone !== opened) return;
  void keepScreenOn();
  if (coach.state.screen !== "home") return;
  coach.send({ type: "open" });
}

/** Back to the welcome screen, with the microphone off. */
function leaveSession(): void {
  phone?.close();
  phone = null;
  lastLine = "ask_start";
  shareNote = null;
  hush();
  void awake?.release().catch((error) => console.warn("Could not let the screen sleep", error));
  awake = null;
  coach.leave();
}

let awake: WakeLockSentinel | null = null;
async function keepScreenOn(): Promise<void> {
  try {
    awake = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    // Some phones refuse, for example when the battery is low.
  }
}

document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "hidden") {
    discardRecording();
    if (phone) coach.send({ type: "hidden" });
    return;
  }
  const seen = phone;
  if (!seen) return;
  void keepScreenOn();
  await Promise.race([seen.wake(), pause(WAKE_PATIENCE, linked([]))]);
  if (phone === seen && document.visibilityState === "visible") coach.send({ type: "shown" });
});
// One guard for every tap, before any button or the background hears it.
window.addEventListener(
  "click",
  (event) => {
    const button = (event.target as Element).closest("button");
    if (!taps.blocks(button?.dataset.urgent, performance.now())) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  },
  true,
);
document.body.addEventListener("click", () => {
  if (coach.state.screen === "moving") coach.send({ type: "stop" });
});

render();
