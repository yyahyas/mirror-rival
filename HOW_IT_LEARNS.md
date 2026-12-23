# How the shadow learns

Your reflection wins by noticing your habits. It keeps a tally of what you usually
do next, uses that tally to guess your next move, and prepares an answer. If you
keep changing what you do, the tally tells it nothing.

## 1. It writes down your moves

The fight becomes a simple list built from five moves: **APPROACH, RETREAT, JUMP,
PUNCH, BLOCK**. Holding a walk or a block counts once. Every punch counts. Next to
each move it notes how far apart you were: near, mid or far.

## 2. It counts what comes next

After every move, the shadow asks: *"The last few times this happened, what did
the player do next?"* It asks this in several ways at once:

- What do you do most, overall?
- What do you do after your last **1** move?
- What do you do after your last **2** moves? (from round 2)
- What do you do after your last **3** moves, and at this **distance**? (round 3)

Longer patterns are more exact but rarer, so they need more sightings before they
are trusted. Old sightings slowly fade, so it can notice when you change style.

## 3. A worked example

It is round 2, and you have played these ten moves:

> approach, punch, retreat, approach, punch, block, approach, punch, retreat, **approach**

What comes next? The shadow starts with no opinion, 20% for each move, and then
improves the answer one step at a time.

**Fading.** You have punched after an approach three times. Each new sighting
shrinks the older ones by 5%, so the three count as 0.90 + 0.95 + 1 = **2.85**.

**Trust.** The more often something has been seen, the more it is trusted:
`trust = seen / (seen + half-trust number)`. The half-trust number is 2 for your
overall habits and for one-move patterns, and 4 for two-move patterns.

| Step | What it has seen | Trust | Chance of PUNCH afterwards |
|---|---|---|---|
| Start | Nothing | - | 20.0% |
| Overall habits | Punch is 29.1% of your moves | 80% | 0.80 x 29.1 + 0.20 x 20.0 = **27.3%** |
| After "approach" | Punch every time, seen 2.85 | 59% | 0.59 x 100 + 0.41 x 27.3 = **70.0%** |
| After "retreat, approach" | Punch, seen once | 20% | 0.20 x 100 + 0.80 x 70.0 = **76.0%** |

The full answer is PUNCH 76.0%, APPROACH 11.9%, RETREAT 6.7%, BLOCK 4.0%, JUMP 1.3%.
So the guess is **PUNCH**.

**Confidence.** Being sure is not the same as being right. Only 4 of its 10 guesses
so far were correct, so it averages the two: (76.0% + 40.0%) / 2 = **58.0%**.

**The decision.** Round 2 needs at least 50% confidence, so it may act. It then acts
on at most 60% of its chances, so that it does not become predictable itself.

**The counter.** The answer to PUNCH is to block, then hit you while you recover.
It also remembers how long you usually wait after an approach, so it raises its
guard just before the expected moment and holds it for 0.6 seconds.

- **You punch:** it blocks and hits back. The card shows *Read you!*
- **You do anything else:** it finishes its block, then hesitates for half a second.
  The card shows *Fooled!* That is your chance to attack.

## 4. The five answers

| It expects | It does |
|---|---|
| PUNCH | Blocks, then punishes. If its guard is nearly empty, it steps back instead |
| BLOCK | Steps in and punches to wear your guard down |
| JUMP | Steps back, then hits you as you land |
| APPROACH | Punches as you come into range |
| RETREAT | Follows you towards the wall |

When it is not confident, it uses simple, varied fighting with no prediction.

## 5. It gets smarter each round

| Round | Longest pattern | Confidence needed | Acts on at most |
|---|---|---|---|
| 1 | 1 move | 60% | 40% of chances |
| 2 | 2 moves | 50% | 60% of chances |
| 3 | 3 moves, plus distance | 40% | 75% of chances |

The tally is kept between rounds and wiped when a new match starts.

## 6. What the end screen tells you

"What your shadow learned" is plain counting of what you did in that match, such as
*"After a blocked punch you jumped, 7 of 9 times."* The code is in
`src/mind/matchLog.js` (writes down what happened) and `src/mind/matchReport.js`
(picks the facts).

A fact with too little behind it is left out. A habit needs at least 5 chances, and
must be clearly stronger than how you usually move. Even so, luck can look like a
habit: about 1 in 20 players who move completely at random would be told they have one.

The chart shows how often it guessed right in each round. The dashed line at 20% is
what pure luck would score with five moves to choose from.

## 7. Is this really AI?

It is a simple kind of machine learning: it improves from data instead of following
fixed rules about you. But it is a **pattern-counting model, not a neural network**.
Its technical name is a variable-order Markov model.

That suits this game. A round gives it only about 30 to 50 moves. A neural network
usually needs thousands of examples, and it is hard to say why it chose something.
Counting works from a handful of moves, runs instantly on a phone, and every
decision can be shown on screen with X-Ray.

It has limits. It only knows five moves, it cannot understand *why* you do
something, and it knows nothing about you when a match begins.

## 8. Does it work?

Accuracy of the predictor alone, with 28 moves a round (`npm test` checks these targets):

| Pretend player | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Repeats a 4-move pattern | 46.4% | 96.4% | 96.4% |
| 80% habit based on the last two moves and distance | 55.2% | 73.6% | 76.1% |
| 80% habit based on the last move only | 65.9% | 80.4% | 80.6% |
| Fully random | 19.9% | 20.1% | 19.8% |

Full matches won by the player, 600 each (`npm run simulate 600`):

| Pretend player | Learning off | Learning on |
|---|---|---|
| Varies their moves | 67% | 55% |
| Ordinary: usually walks in and punches | 70% | 34% |
| Always fights in the same order | 39% | 3% |
| Button-masher | 23% | 13% |

Turning learning on hurts predictable players far more than varied ones. That is the
whole idea of the game.

## 9. Questions you may be asked

**1. How do I know it isn't just reading my key presses?**
The mind has no connection to the controls. It gets only what is drawn on screen,
and each guess is sealed before your next move can begin. One test replays the same
fight and presses five different keys: the enemy behaves identically for the next
0.25 seconds. Open `tests/noCheating.test.js`, then `src/game/visible.js`.

**2. Where is the learning itself?**
In `src/mind/predictor.js`. `learn` adds to the tally and `predict` blends the
tallies into five chances. It is under 80 lines.

**3. Why does it sometimes do nothing with a good guess?**
Because it needs enough confidence, and even then acts only on a share of its
chances. Otherwise you could learn *its* habits. The limits are in
`src/config/balance.js` under `LEARNING`, and the decision is in
`src/mind/strategist.js`.

**4. Is the enemy stronger or faster than the player?**
No. Both fighters run the same code with the same numbers, in `src/game/fighter.js`.
When the same mind plays both sides, each side wins about half
(`tests/fairness.test.js`).

**5. Why not a neural network?**
There is too little data in one short match, and you could not see why it decided
something. Turn on X-Ray in the pause menu and you can watch every chance change
live. The panel is in `src/ui/xray.js`.
