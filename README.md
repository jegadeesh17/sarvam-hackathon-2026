# Five minutes for yourself

Our entry for the Sarvam Year-End Hackathon, December 25 to 29, 2026, in the Hit the Gym track. Built by team Radiance: [Bharath Kumar](https://github.com/bharathbk8) and [Jegadeesh](https://github.com/jegadeesh17).

A voice coach that helps a mother look after her health in the small gaps of her day at home. It coaches gentle strength moves while the food cooks, and easy indoor steps after she eats. It speaks Tamil, and she can answer by voice or with big buttons.

**Try it:** https://five-minutes-coach-9z7y.onrender.com

**Watch it (92 seconds):** https://youtu.be/7bUPXMXgII8

The mother's and son's voices in the video are computer-made.

<p>
  <img src="pictures/welcome.png" width="190" alt="The first screen, with a big Start button in Tamil and English">
  <img src="pictures/moving.png" width="190" alt="A woman doing wall push-ups inside a ring of kolam that fills in as she moves">
  <img src="pictures/family.png" width="190" alt="The Family voice screen, with a greeting and a well done to record">
  <img src="pictures/ended.png" width="190" alt="A finished kolam on the ending screen, with five minutes done today">
</p>

**Status:** Tested with computer-made Tamil voices, not yet with a real person or in a real kitchen.

## Try it in two minutes

You do not need Tamil or a pressure cooker. Every screen also shows English, and every answer has a button.

1. Open the link on a phone and tap **Start**. The free server can take up to a minute to wake up. Allow the microphone.
2. Say "சமையல் நடக்கிறது" (samaiyal nadakkiradhu, "food is cooking"), or tap **Food is cooking**.
3. It asks if anything hurts. Tap **My knee**. The knee moves are left out, and the next screen says so.
4. Follow the first move. The coach speaks and counts.
5. When it asks how that was, tap **Done**. The ring of kolam around her fills in with each set.
6. After the next move, tap **It hurts**. The session ends at once, with no next move.

To see the whole kolam, finish a session. It takes about five minutes.

## What it does

| Her moment | What she says or taps | What she gets |
|---|---|---|
| Food is cooking | "I have five minutes" | About 5 minutes of standing strength moves |
| She has eaten | "I have eaten" | 10 minutes of steps on the spot, now or in 15 minutes |
| She is free | "I am free" | The same strength moves, plus one with a chair |

After she speaks, the screen shows the words it heard and what it took them to mean, so a mistake is easy to spot.

Each session draws a kolam, the pattern made with rice flour at the door of a Tamil home. Every set closes a part of the ring, and a finished session shows a whole kolam.

**With a pressure cooker, if she likes.** Turn on **Listen for the cooker whistle** on the screen where she picks a session. It is off at first, and the phone remembers her choice. The whistle can then start the strength session, and the next one pauses it and sends her to the stove. If the phone misses a whistle, the **It whistled** button does the same job. If it whistles while the coach is waiting for an answer, the same question is asked again after she says she is ready, before any move.

When a session is finished, stopped, or ended because she is tired, the screen shows how many minutes she has done today.

The ending also shows her week: a small kolam for each day she moved, and only the dots for the other days. Nothing is said about a day she missed. This stays on her phone.

After a finished session, **Send to family** makes a picture of her kolam with the minutes she did, and opens the phone's own share sheet. She picks who gets it, and nothing is sent before that. A browser that cannot share pictures saves it instead. We have not yet tried the share sheet on a real phone.

## A voice from home

A son or daughter can record a short greeting and a "well done" on her phone. Tap **Family voice** on the first screen. Each message can be up to 10 seconds long, and can be played, recorded again or deleted. A message that was deleted or replaced can be brought back with one button until she leaves that screen. A recording that sounds like the cooker's whistle is not saved, so it cannot set the phone off. If the page is hidden while recording, that recording is thrown away.

The greeting plays when a session starts, before the first question. The well done plays after the coach's closing line, when she finishes a session or ends it because she is tired. It never plays after pain, dizziness or any other stop. With no recording, the coach goes on as usual.

We have tested this with stand-ins for the microphone, not yet with a family member's voice on a real phone. The same is true of what happens when the page is hidden, when an iPhone is on silent, and when a screen reader is in use.

## How it hears the whistle

This is only used when cooker listening is on. The phone does it by itself, with no AI and no internet. It looks for a high sound that starts suddenly and stays on for more than a second. It compares each moment with the sound just before, so a steady fan is cancelled out.

We have tested it only with made-up sounds, and with Tamil, Hindi and English speech made by a computer, not yet with a real cooker. It heard 457 of 576 made-up whistles over a fan, frying and talking. Most of the ones it missed were quiet. A tap turned on close by, food that goes on sizzling in hot oil, or a phone ringing may fool it. To check your own recording, see [check-whistle.ts](web/tools/check-whistle.ts).

## Safety

- It asks about pain before every session. A sore knee or shoulder removes the moves that strain it.
- During a session, any pain or dizziness ends it.
- A whistle never skips a question. If it cuts one off, that question is asked again before any move.
- If the page is hidden during a set, the set does not count. The coach asks if she is ready when she comes back.
- For half a second after the screen changes, taps do nothing, so a double tap cannot press the next button. A Stop, pain or dizzy button that was already there is never held back.
- Moves come only from [our own list](shared/moves.json). The AI picks the order and cannot add a move.
- An unclear answer is asked once more. Then the question stays on screen with its buttons for five more minutes, and the session stops if nobody answers. No move starts without an answer.
- The daily limit is 15 minutes in the first week and 25 after that. This is our own choice, not medical advice.
- It is not a cooker alarm or a medical device. Anyone who takes insulin or diabetes tablets should ask their doctor first.

## How we use Sarvam

| Product | Its job |
|---|---|
| Saaras v4 | Turns her spoken answer into text |
| Prism | Decides what she meant. Going on needs a confident answer, stopping does not |
| Sarvam 105B | Picks the order of today's strength moves from the ones that are safe for her |
| Bulbul v4 Flash | Speaks every coach line. The lines are made once and saved |

If Sarvam or the internet is not available, the session goes on with the saved voice, the buttons and our own set of moves.

## Privacy

During a session the microphone stays on, for her answers and, if she has switched cooker listening on, for the cooker's whistle. Apart from her answers, its sound never leaves the phone. After a session, **Back to the start** turns the microphone off.

Her answer is recorded only for a few seconds after a question. It goes to our server and then to Sarvam. In strength sessions, what she said about pain and the names of her last moves also go to Sarvam, to choose the order of the moves. We do not save any of this. Her minutes, last moves and cooker choice are stored on her phone.

Family messages are kept only in that browser, on that phone. They are never sent to our server, to Sarvam or anywhere else. On the Family voice screen, the microphone is on only while a message is being recorded. A deleted or replaced message is held in memory until she leaves that screen, so that it can be brought back. Anyone using the same browser can play or delete them. Clearing the browser's data removes them, and some browsers clear it by themselves after a while, so do not keep the only copy of anything there.

## Set up

You need Python 3.10 or newer, Node 22.12 or newer, and a [Sarvam API key](https://docs.sarvam.ai).

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # Windows: copy .env.example .env
```

Open `.env` and add your key after `SARVAM_API_KEY=`. Git ignores this file, so the key stays on your computer.

```bash
cd web
npm install
npm run build
cd ..
uvicorn server.main:app
```

Open http://127.0.0.1:8000 and allow the microphone. On a phone, the microphone works only over HTTPS.

## Credits

Sarvam has no spending limit per key, so the server keeps its own count. It stops calling Sarvam after 25 credits in a day or 100 in total, and the app goes on with buttons. The live app stops at 75 in total, set in `render.yaml`. Change the limits with `CREDIT_LIMIT_DAILY` and `CREDIT_LIMIT_TOTAL`. The count is an estimate from Sarvam's prices, kept in `data/spend.json`.

## Put it online

[render.yaml](render.yaml) holds the settings for Render's free plan. In Render, choose **New > Blueprint**, pick this repo, and type in the Sarvam key when asked. The app visits its own address every 10 minutes, because the free plan sleeps after 15 quiet minutes. A restart sets the credit count back to zero, so also check the usage page in the Sarvam dashboard.

## Test it

```bash
python -m pytest
cd web && npm test
```

The tests use a stand-in for Sarvam, so they need no key and use no credits.

## Other tools

- `python -m tools.make_voice` makes the coach's voice lines again after a change in [lines.json](shared/lines.json). It uses credits only for changed lines.
- `python transcribe.py clip.m4a` turns any clip of up to 30 seconds into text.

## How this was built

We chose the idea and the design. AI coding tools helped write the code and the tests.
