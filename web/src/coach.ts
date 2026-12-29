// Carries out what the engine decides: speaks, listens, counts and waits.
// Each new decision cancels the one before it, so nothing old is ever said.

import { begin, next, type Effect, type Event, type Kind, type Meaning, type MoveSet, type Question, type Soreness, type State } from "./engine";

export interface Heard {
  meaning: Meaning;
  text: string;
}

export interface Tools {
  say(line: string, signal: AbortSignal): Promise<unknown>;
  move(move: string, seconds: number, signal: AbortSignal): Promise<void>;
  wait(seconds: number, signal: AbortSignal): Promise<void>;
  /** Gives null when listening is not possible, so only the buttons are left. */
  listen(question: Question, signal: AbortSignal): Promise<Heard | null>;
  plan(kind: Kind, soreness: Soreness | null, said: string): Promise<MoveSet[]>;
  minutesLeft(): number;
  finished(state: State): void;
}

export type Doing =
  | { what: "nothing" }
  | { what: "saying"; line: string }
  | { what: "listening" }
  | { what: "moving"; seconds: number; since: number }
  | { what: "waiting"; seconds: number; since: number };

export class Coach {
  state: State = begin();
  doing: Doing = { what: "nothing" };
  voiceWorks = true;
  /** Her latest spoken answer, until something else happens. A button gives no text. */
  heard: Heard | null = null;
  private current = new AbortController();

  constructor(
    private tools: Tools,
    private changed: () => void,
  ) {}

  send(event: Event): void {
    const { state, effects } = next(this.state, event, this.tools.minutesLeft());
    if (!effects) {
      this.state = state;
      return;
    }
    const justEnded = state.screen === "ended" && this.state.screen !== "ended";
    this.current.abort();
    this.current = new AbortController();
    this.state = state;
    this.heard = event.type === "heard" && event.text ? { meaning: event.meaning, text: event.text } : null;
    if (justEnded) this.tools.finished(state);
    this.show({ what: "nothing" });
    void this.run(effects, this.current.signal);
  }

  /** Drops the session and returns to how the page opened. */
  leave(): void {
    this.current.abort();
    this.state = begin();
    this.voiceWorks = true;
    this.heard = null;
    this.show({ what: "nothing" });
  }

  private async run(effects: Effect[], signal: AbortSignal): Promise<void> {
    for (const effect of effects) {
      const event = await this.carryOut(effect, signal);
      if (signal.aborted) return;
      if (event) return this.send(event);
    }
    this.show({ what: "nothing" });
  }

  private async carryOut(effect: Effect, signal: AbortSignal): Promise<Event | null> {
    switch (effect.do) {
      case "say":
        for (const line of effect.lines) {
          this.show({ what: "saying", line });
          await this.tools.say(line, signal).catch((error) => console.error("Could not play a line", error));
          if (signal.aborted) return null;
        }
        return null;
      case "move":
        this.show({ what: "moving", seconds: effect.seconds, since: Date.now() });
        await this.tools.move(effect.move, effect.seconds, signal);
        return { type: "timer", name: "set" };
      case "timer":
        this.show({ what: "waiting", seconds: effect.seconds, since: Date.now() });
        await this.tools.wait(effect.seconds, signal);
        return { type: "timer", name: effect.name };
      case "plan":
        return { type: "planned", sets: await this.tools.plan(effect.kind, effect.soreness, effect.said) };
      case "listen": {
        this.show({ what: "listening" });
        const heard = await this.tools.listen(effect.question, signal).catch((error) => {
          console.error("Could not listen", error);
          return null;
        });
        if (signal.aborted) return null;
        this.voiceWorks = heard !== null;
        return heard && { type: "heard", question: effect.question, ...heard };
      }
    }
  }

  private show(doing: Doing): void {
    this.doing = doing;
    this.changed();
  }
}
