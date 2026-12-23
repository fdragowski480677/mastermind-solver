# Mastermind solver

A terminal solver for Mastermind with 5 positions, 8 colours plus blank, and 12 rounds. It always plays the guess expected to reveal the most information, the approach 3Blue1Brown used for Wordle.

It solves all 59,049 possible codes in 8 guesses or fewer, 5.81 on average.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing else to install.

```
node mastermind.js
```

That opens a menu. You can also go straight to a mode:

| Command | What it does |
| --- | --- |
| `node mastermind.js help` | Suggests guesses for a game you are playing |
| `node mastermind.js watch 52057` | Shows it solving that code (random if you leave the code out) |
| `node mastermind.js play` | Hides a code for you to crack, with hints |
| `node mastermind.js bench` | Solves every possible code and prints the results, in about a minute |

To run it from anywhere as `mastermind`, run `npm install -g .` in this folder.

## Codes and answers

A code is 5 digits. `0` is blank and the colours are:

`1` red, `2` orange, `3` yellow, `4` green, `5` blue, `6` purple, `7` white, `8` black

If your set has other colours, decide which digit stands for which one. The solver only sees the digits.

An answer is two numbers: how many pegs are the right colour in the right place, then how many are the right colour in the wrong place. For 1 right and 2 wrong place, type `1 2`.

In `help` mode you can also type:

| Input | Effect |
| --- | --- |
| `11234` | Use this guess in place of the suggestion |
| `t` | Top guesses |
| `d` | Possible answers to this guess and how likely each is |
| `l` | Codes that still fit, once there are 60 or fewer |
| `u` | Undo |
| `n` | New game |
| `q` | Quit |

## Rules it assumes

Colours can repeat. Blank counts as a ninth colour: it can repeat and it earns answer pegs like any other.

## How it works

1. Keep every code that fits the answers so far. At the start that is 9^5 = 59,049 codes, or 15.85 bits of uncertainty.
2. For each possible guess, count how many remaining codes would give each answer. The expected information is E = Σ p · log2(1/p).
3. Play the guess with the highest E. On a tie, prefer one that could be the code.

Colours not yet played are interchangeable, so only one version of each equivalent guess is scored. Lookup tables make each comparison fast.

The opening is fixed at one pair plus three other colours (`11234`). Five different colours give more bits on the first guess (3.17 against 3.14) but a slightly worse average over all codes (5.810 against 5.806).

| Guesses needed | Codes |
| --- | --- |
| 1 | 1 |
| 2 | 9 |
| 3 | 108 |
| 4 | 1,347 |
| 5 | 15,583 |
| 6 | 34,849 |
| 7 | 7,109 |
| 8 | 43 |

## Files

- `solver.js`: the engine, usable on its own with `require('./solver')`
- `mastermind.js`: the terminal program
- `solver.test.js`: tests, run with `npm test`

## License

[MIT](LICENSE)
