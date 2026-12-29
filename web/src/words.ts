// The words on the screen: Tamil first, with English below.

import type { FamilyLine, Kind, Meaning, Question, Soreness } from "./engine";

export type Words = [tamil: string, english: string];

export const WORDS = {
  title: ["அஞ்சு நிமிஷம்", "Five minutes for yourself"],
  promise: [
    "சமைக்கும்போதும், சாப்பிட்ட பிறகும், உங்களுக்காகச் சில நிமிடங்கள்.",
    "Gentle moves while food cooks, easy steps after you eat.",
  ],
  start: ["தொடங்கு", "Start"],
  doctor: [
    "இன்சுலின் அல்லது சர்க்கரை மாத்திரை எடுத்தால், முதலில் மருத்துவரிடம் கேளுங்கள்.",
    "If you take insulin or diabetes tablets, ask your doctor first.",
  ],
  notAlarm: [
    "இது குக்கர் அலாரம் அல்ல. மருத்துவக் கருவியும் அல்ல.",
    "This is not a cooker alarm or a medical device.",
  ],
  microphone: [
    "கேள்விக்கு நீங்கள் சொல்லும் பதில், புரிந்துகொள்வதற்காக Sarvam நிறுவனத்துக்குப் போகும். வலிமைப் பயிற்சியில், கடைசியாகச் செய்த அசைவுகளின் பெயர்களும் போகும். நாங்கள் இவற்றைச் சேமிப்பதில்லை. பயிற்சியின்போது மைக் இயங்கிக்கொண்டே இருக்கும். குக்கர் விசில் கேட்பது ஆன் ஆக இருந்தால், விசிலையும் கேட்கும். உங்கள் பதில்களைத் தவிர, மற்ற சத்தம் உங்கள் போனிலேயே இருக்கும். முதல் பக்கத்துக்குத் திரும்பினால் மைக் அணைந்துவிடும். குடும்பத்தின் குரல் பதிவுகள் எங்கும் அனுப்பப்படாது.",
    "Your answer to a question goes to Sarvam, to be understood. In strength sessions, the names of your last moves go too. We do not save them. During a session the microphone stays on. If cooker listening is switched on, it also hears the whistle. Apart from your answers, its sound stays on your phone. The microphone turns off when you go back to the start. Family recordings are never sent.",
  ],
  listening: ["கேட்கிறேன், சொல்லுங்கள்", "Listening"],
  thinking: ["ஒரு நிமிடம்", "One moment"],
  buttonsOnly: ["இப்போது பட்டன்களை அழுத்துங்கள்", "Voice is not available now. Please use the buttons."],
  speak: ["பேசிச் சொல்ல", "Speak instead"],
  tapToStop: ["நிறுத்த, திரையைத் தொடுங்கள்", "Tap anywhere to stop"],
  waitingForWhistle: ["குக்கர் விசில் வந்தாலும் தொடங்கும்", "The cooker's whistle can start it too."],
  cooker: ["குக்கர் விசில் கேட்பது", "Listen for the cooker whistle"],
  on: ["ஆன்", "On"],
  off: ["ஆஃப்", "Off"],
  whistled: ["விசில் வந்தது", "It whistled"],
  stop: ["நிறுத்து", "Stop"],
  startNow: ["இப்போதே தொடங்கு", "Start now"],
  minutesLeft: ["நிமிடம் கழித்து நடக்கலாம்", "until your steps. Keep this page open."],
  rest: ["ஓய்வு எடுங்கள்", "Rest"],
  again: ["முதல் பக்கம்", "Back to the start"],
} satisfies Record<string, Words>;

export const todayMinutes = (minutes: number): Words => [
  `இன்று நீங்கள் செய்தது: ${minutes}\u00a0${minutes === 1 ? "நிமிடம்" : "நிமிடங்கள்"}`,
  `You have moved for ${minutes}\u00a0${minutes === 1 ? "minute" : "minutes"} today.`,
];

/** The line on the picture she sends. */
export const forFamily = (minutes: number): Words => [
  `இன்று எனக்காக ${minutes}\u00a0${minutes === 1 ? "நிமிடம்" : "நிமிடங்கள்"}`,
  `${minutes}\u00a0${minutes === 1 ? "minute" : "minutes"} for myself today`,
];

export const SHARE = {
  send: ["குடும்பத்துக்கு அனுப்பு", "Send to family"],
  saved: ["படம் சேமிக்கப்பட்டது", "The picture is saved on this device"],
  failed: ["படத்தை உருவாக்க முடியவில்லை", "The picture could not be made"],
} satisfies Record<string, Words>;

/** Sunday first. */
export const WEEKDAYS: Words[] = [
  ["ஞா", "Sun"],
  ["தி", "Mon"],
  ["செ", "Tue"],
  ["பு", "Wed"],
  ["வி", "Thu"],
  ["வெ", "Fri"],
  ["ச", "Sat"],
];

export const FAMILY = {
  title: ["குடும்பத்தின் குரல்", "Family voice"],
  private: [
    "பதிவுகள் இந்த போனில் மட்டுமே இருக்கும். எங்கும் அனுப்பப்படாது. இந்தப் பக்கத்தில், பதிவு செய்யும்போது மட்டுமே மைக் இயங்கும்.",
    "Recordings stay only in this browser, on this phone. They are never sent anywhere. On this screen, the microphone is on only while you record.",
  ],
  record: ["பதிவு செய்", "Record"],
  play: ["கேட்க", "Play"],
  redo: ["மறுபடி", "Record again"],
  delete: ["நீக்கு", "Delete"],
  speak: ["இப்போது பேசுங்கள்", "Speak now"],
  refused: [
    "மைக் கிடைக்கவில்லை. மைக்கை அனுமதித்து, மறுபடி முயலுங்கள்.",
    "The microphone is not available. Allow it in the browser settings, then try again.",
  ],
  silent: ["குரல் கேட்கவில்லை. அதனால் சேமிக்கவில்லை.", "No voice was heard, so nothing was saved."],
  notSaved: ["சேமிக்க முடியவில்லை.", "This browser could not save the recording."],
  notDeleted: ["நீக்க முடியவில்லை.", "Could not delete it."],
  notPlayed: ["இயக்க முடியவில்லை. மறுபடி பதிவு செய்யுங்கள்.", "It would not play. Please record it again."],
  whistle: [
    "விசில் போன்ற சத்தம் கேட்டது. அதனால் சேமிக்கவில்லை. அமைதியான இடத்தில் மறுபடி பதிவு செய்யுங்கள்.",
    "It sounded like a whistle, so nothing was saved. Please record it again somewhere quieter.",
  ],
  undo: ["முந்தையதைக் கொண்டுவா", "Bring back the previous one"],
  saved: ["சேமிக்கப்பட்டது", "Saved"],
  deleted: ["நீக்கப்பட்டது", "Deleted"],
  restored: ["முந்தைய பதிவு திரும்ப வந்தது", "The previous recording is back"],
} satisfies Record<string, Words>;

export const MESSAGES: Record<FamilyLine, Words> = {
  family_hello: ["வரவேற்பு", "Greeting, before a session"],
  family_well_done: ["பாராட்டு", "Well done, after a session"],
};

export const KINDS: Record<Kind, Words> = {
  cooking: ["சமையல் நடக்கிறது", "Food is cooking · 5 min"],
  steps: ["சாப்பிட்டுவிட்டேன்", "I have eaten · 10 min"],
  free: ["இப்போது ஓய்வு", "I am free · 5 min"],
};

/** What the coach took her answer to mean. */
const UNDERSTOOD: Record<Meaning, string> = {
  five_minutes: "Food is cooking",
  eaten: "I have eaten",
  free: "I am free",
  fine: "Nothing hurts",
  sore_knee: "My knee hurts",
  sore_shoulder: "My shoulder or arm hurts",
  now: "Start now",
  later: "Later",
  ready: "Ready",
  done: "Done",
  tired: "I am tired",
  pain: "It hurts",
  dizzy: "I feel dizzy",
  stop: "Stop",
  unclear: "Not clear",
};

const LONGEST_SHOWN = 60;
export function youSaid(text: string, meaning: Meaning): Words {
  const letters = [...text.replace(/[.\s]+$/, "")];
  const shown = letters.length > LONGEST_SHOWN ? `${letters.slice(0, LONGEST_SHOWN).join("")}…` : letters.join("");
  return [`“${shown}”`, `You said: ${UNDERSTOOD[meaning]}`];
}

export const MOVES: Record<string, Words> = {
  wall_push_ups: ["சுவர் தள்ளுதல்", "Wall push-ups"],
  heel_drops: ["குதிகால் இறக்குதல்", "Slow heel drops"],
  small_knee_bends: ["சிறு முழங்கால் மடக்கல்", "Small knee bends"],
  chair_stands: ["நாற்காலியில் உட்கார்ந்து எழுதல்", "Sit and stand"],
  easy_steps: ["நின்ற இடத்தில் நடை", "Steps on the spot"],
  side_steps: ["பக்கவாட்டு அடிகள்", "Side steps"],
  slow_steps: ["மெதுவான நடை", "Slow steps"],
};

export const LEFT_OUT: Record<Soreness, Words> = {
  sore_knee: ["இன்று முழங்கால் அசைவுகள் இல்லை", "Knee moves left out today"],
  sore_shoulder: ["இன்று தோள் அசைவுகள் இல்லை", "Shoulder moves left out today"],
};

type Reply = [meaning: Meaning, words: Words, tone?: "main" | "warn"];

export const REPLIES: Record<Exclude<Question, "start">, Reply[]> = {
  hurts: [
    ["fine", ["வலி இல்லை", "Nothing hurts"], "main"],
    ["sore_knee", ["முழங்கால்", "My knee"]],
    ["sore_shoulder", ["தோள் அல்லது கை", "Shoulder or arm"]],
    ["pain", ["வேறு இடத்தில் வலி", "Somewhere else"], "warn"],
    ["dizzy", ["தலை சுற்றுகிறது", "I feel dizzy"], "warn"],
  ],
  steps_when: [
    ["later", ["15 நிமிடம் கழித்து", "In 15 minutes"], "main"],
    ["now", ["இப்போதே", "Start now"]],
  ],
  set_end: [
    ["done", ["முடிந்தது", "Done"], "main"],
    ["tired", ["சோர்வாக இருக்கிறது", "Tired"]],
    ["pain", ["வலிக்கிறது", "It hurts"], "warn"],
    ["dizzy", ["தலை சுற்றுகிறது", "I feel dizzy"], "warn"],
  ],
  ready: [["ready", ["தயார்", "Ready"], "main"]],
};
