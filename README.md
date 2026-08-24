# SmartTeach — the learning program

An adaptive learning program for children with learning disabilities. Colours,
numbers, words and AAC communication, with the teaching method built in rather
than bolted on: guided starts, help that fades, a weekly review that rewrites
the following week, and a starting-point check you can repeat a month later.

## Three ways to open it

| | What it is | Use it for |
|---|---|---|
| **`SmartTeach-Program.html`** | The whole program packed into **one file** | Double-click it. Email it. Put it on a USB stick. Nothing else needs to sit next to it. |
| **`index.html`** | The same program as separate files | Editing it — this is the version to change |
| **The shared link** | A private web page | Sending to a tester so they can try it on a tablet without downloading anything |

Nothing to install, and everything stays on that device.

**SmartTeach needs an internet connection to be used.** If the connection
drops, a friendly screen with a sad face covers everything and nothing can
be played until it comes back. A session in progress is not thrown away —
the screen simply covers it, and the child carries on from the same question
when the wifi returns.

**One difference with the shared link:** the page is sandboxed, so on some
devices it cannot save progress between visits and it has to ask permission
before handing over an exported file. It tells you on screen if saving is
switched off. For real use with a real child, use the downloaded file.

---

## What a child sees

**The map** — every module shown as a card with a small picture of the actual
game inside it, so a child who cannot read the name still recognises what they
did yesterday. Under each card, one notch per level, filled up to where they
have got.

**A session** has a shape. Ten identical questions in a row is not a lesson, so
each session runs an arc:

| Part | What it is | Counts towards levelling up? |
|---|---|---|
| Warm-up | One level easier — opens with success | No |
| Teaching | The working level, with help fading from most to least *within* the session | **Yes** |
| Stretch | One level harder | No — trying something hard can never cost them anything |

**Two kinds of game.** The still ones ask a question and wait. The **catching**
ones put the same content in motion — numbers, letters or colours drift down
the screen and have to be caught before they land. That adds visual tracking,
sustained attention and motor timing, which a static grid cannot touch.

The catching games are built so that time never becomes a punishment. The first
level gives eleven seconds to cross the screen with one thing on it, a missed
item lands softly and is simply sent again, a wrong tap does nothing but wobble,
and there is no score to lose and no countdown on screen. Speed and the number
of items rise level by level, up to "catch two matching ones before either
lands".

**Every level asks for a real choice.** The first level puts two very different
options on screen and highlights the right one, so the child succeeds — but
there is still a decision to make. Then the highlight waits a moment, then
becomes a nudge, then disappears, then the choices go from two to three to four
to six and the wrong answers start looking like the right one.

**The end of a session says what happens next.** Not just "play again" — it
tells you whether that was enough for today (three short sessions by default,
changeable in Settings), names the next thing on this week's plan, and when the
daily target is met it says so and suggests coming back tomorrow. Stopping while
it is still going well is what keeps a child willing to start again.

**Nothing punishes.** No timer, no lives, no streak you can lose, no buzzer. A
wrong answer quietly removes a wrong option and asks again. There is an "I need
a break" button on every screen, and asking for a break is recorded as the good
thing it is.

---

## What a grown-up gets

Tap **Grown-ups** in the top right (behind a code — see below). A bar then
opens across the top with every destination labelled and a line saying what it
is:

| | |
|---|---|
| **Games** | Back to the learner |
| **This week** | What happened and what is next |
| **Stats** | Every goal, how it is going, and the full session record |
| **Modules** | All 16 games, their levels, and a button to play any of them |
| **Check** | The Starting Point Check |
| **Plan** | Subscription — nothing is priced or charged yet |
| **Settings** | Voice, session length, parent code, access options, backup |

The bar stays put while you move around, so Settings is always one tap away.

### Starting Point Check
A structured check across five areas — **talking, understanding what I hear,
matching and thinking, early reading, early maths.** It steps up through the
levels until the child stops succeeding, and reports the highest step they held.

- No prompts, no hints, no rewards during a check. A score collected under
  prompting describes the prompt, not the child.
- About 15 minutes, and you can stop after any activity and resume later.
- Run it again in a month: the two sit side by side and the change is shown per
  area and per skill.
- One tap sets every practice level from the result, so the child starts where
  they actually are instead of at level 1 across the board.

**Read this part carefully.** It is a criterion-referenced check — it describes
what this child did on these tasks, on these days. It is **not** a standardised
test. It gives no age equivalents, no percentiles and no standard scores. It
cannot diagnose anything and it cannot establish eligibility for services or
placement. It is one piece of evidence to bring to an evaluation, never a
substitute for one. That wording appears on the report itself as well as here,
and it should stay there.

### Weekly report and next week's plan
Once a week the program reads every answer the child gave and writes a report:
what went well, what needs attention, and a skill-by-skill table showing level
movement, how often they met the level, how often they were fully independent,
and **which specific items the errors are concentrated on** — "consistent errors
on the letter B, the letter D", not "practise letters".

It then writes next week's plan, and **the plan actually runs the app**: the
levels, the session lengths and about two thirds of the questions are set from
it. It also suggests changes to how the app behaves ("wait longer before
prompting", "shorten each session", "thin the reward schedule") with the reason
for each, and an Apply button.

### Goals and progress
Every skill states the IEP-style goal it serves and the Common Core code it maps
to (K.CC.B.5, RF.K.3.C, K.MD.B.3 and so on), with progress through the levels.

### Session record and Data
Every session listed. Export the whole trial-by-trial record as CSV for a
report or a colleague, or a full JSON backup to move to another device.

---

## The parent code

By default the grown-up area is behind a multiplication question. Better: set a
**four-digit parent code** in Settings. Then the code is needed to open the
reports *or* to switch learner — a child cannot wander into another child's
record.

**Child lock** (Settings, needs a code first) hides the learner button and the
grown-up button completely. To get back in, **press and hold the SmartTeach logo
for about three seconds**, then enter the code. Long enough that random tapping
never finds it.

Be clear-eyed about this: it is a child-deterrent, not security. The code sits
on the device in plain text and a determined older child will get past it. On a
tablet, use it alongside **Guided Access** (iPad: Settings → Accessibility) or
**app pinning** (Android), which lock the device itself.

---

## Settings worth changing on day one

| Setting | Why |
|---|---|
| **Questions per session** | Default 10. Many children do better at 6. Short and often beats long. |
| **Seconds before a prompt** | Default 4. Prompting too early teaches a child to wait for help instead of trying. |
| **Stars needed for a reward** | Start at 3 and raise it as independence grows. |
| **What are we working for** | Let the child pick. Choosing a reward is itself a communication skill. |
| **Voice** | See below. |
| **Bigger targets** | Caps every level at three larger choices — for motor difficulty or low vision. |
| **Switch access** | Highlights each choice in turn; space, enter or a connected switch selects. |
| **Reduce movement** | Removes the celebration and the small idle animations. |

### Getting a good voice
The program picks the warmest, most natural voice your device has, and prefers
the neural ones. If it sounds robotic, the device has not downloaded a natural
voice yet:

- **Windows:** Settings → Time & language → Speech → Manage voices → add an
  English voice marked *Natural* (Aria, Jenny, Sonia or Libby).
- **iPad:** Settings → Accessibility → Spoken Content → Voices → English →
  download a *Premium* or *Enhanced* voice.

SmartTeach picks it up automatically. You can also choose a specific voice in
Settings and press **Hear this voice** to compare. Voices marked ✨ are the good
ones.

---

## What's in the folder

| File | What it does |
|---|---|
| `index.html` | The app. Double-click this. |
| `assets/css/app.css` | All the styling |
| `assets/js/art.js` | Every picture in the app, drawn as SVG. No emoji anywhere. |
| `assets/js/curriculum.js` | **The 16 activities, their levels, goals and Common Core codes** |
| `assets/js/engine.js` | Builds each question; decides who moves up or down |
| `assets/js/play.js` | The activity itself — session arc, prompting, error correction |
| `assets/js/planner.js` | The weekly review and next week's plan |
| `assets/js/assess.js` | The Starting Point Check |
| `assets/js/store.js` | Saving, the parent code, export/import |
| `assets/js/grownup.js` | Reports, goals, settings, data |
| `assets/js/app.js` | Screens, the map, the module previews, the adult gate |
| `assets/js/audio.js` | Voice and sounds |
| `assets/js/confetti.js` | The celebration |

### Changing the teaching content
Almost everything worth editing is in **`curriculum.js`**:

- the words in the sight-word list
- which pictures go with which words
- the goal text and Common Core codes on each skill
- `MASTERY` near the bottom — the 80% across 2 sessions rule

The pictures themselves live in `art.js`, one function per object.

---

## The sixteen activities

**Colours** — match the colour · find the colour · finish the pattern · **catch the colour**
**Numbers** — how many · find the number · how many is that · put them in order · adding together · **catch the number**
**Words** — find the letter · what sound starts it · read the word · which picture · **catch the letter**
**Communication** — ask for what you want

The three in bold are the moving ones.

---

## How the teaching decisions are made

These are the rules, in one place, so a therapist can agree or disagree with
them rather than guess:

- A level moves up only after **80% of teaching questions met at that level,
  across two consecutive sessions** — written the way an IEP goal is written,
  not off one good run.
- A level steps back automatically below **40% accuracy twice running**, because
  practising errors builds errors.
- **"Met the level"** means correct, first attempt, needing no more help than
  that point in the session was scheduled to give. **"Fully independent"** means
  no prompt at all. Both are reported; the first drives levelling, the second is
  the clinically meaningful one.
- Warm-up and stretch questions are excluded from the score.
- Targeted items come from the child's own error pattern over their last 150
  answers in that skill, not from a generic scope and sequence.

---

## Honest limits

- **Local only.** No accounts, no sync, no cloud. One device, one set of
  records. Export to move them. If a tablet is wiped, the data goes with it.
- **A connection is required to use it,** by design. The records themselves
  are local, so nothing is lost while offline — it just cannot be played.
- **Not a diagnostic tool.** See the Starting Point Check section above.
- **The reward pictures are stand-ins.** The art is original and consistent, but
  a commercial release would want a professional illustrator over the same
  style guide, and an AAC product would want a licensed symbol set
  (PCS, SymbolStix or ARASAAC) rather than bespoke drawings.
- **Speech quality depends on the device.** The app cannot install voices for
  you.
- **No printing of board sheets yet** — the reports print, the activities don't.
- **Nothing is priced or charged.** The Plan page describes the shape of a
  subscription so it can be agreed before any money moves. No card details are
  collected anywhere in this app, and no page in it can take a payment.
- **The Starting Point Check covers the 13 still activities, not the moving
  ones.** A timed task measures how fast a child is as much as what they know,
  which is not what a baseline is for.
