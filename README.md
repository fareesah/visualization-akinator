# Which visualization technique are you thinking of?

An Akinator-style guesser for PSYC 304 (Brain and Behaviour, UBC). Think of a neuron visualization technique from class, answer yes / no / don’t know, and the app works out which one it is.

**Live site:** `https://USERNAME.github.io/visualization-akinator/`

Techniques covered: Golgi stain, dye filling neurons, immunohistochemistry, genetically encoded fluorescent proteins, expressing fluorescent proteins with viruses.

## How it works

Each technique is a row of facts (1 = yes, 0 = no, `null` = depends). The engine keeps a probability for every technique, updates it after each answer (Bayes’ rule, allowing for a small chance of a mistaken answer), and asks whichever question has the highest expected information gain. It stops once one technique passes 88% or no question is worth asking.

This replaces the first version (`akinator_v1.ipynb`), which used a hard-coded tree of questions and picked randomly between the last options.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/data/techniques.json` | All techniques, questions and facts. The only file you edit to grow the project. |
| `src/engine.ts` | Pure logic with no DOM: probabilities, question selection, data validation. |
| `src/main.ts` | UI rendering and input handling. |
| `tests/engine.test.ts` | Unit tests (Vitest). |
| `.github/workflows/deploy.yml` | CI: test, build, and deploy to GitHub Pages on every push to `main`. |

## Develop

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run typecheck  # TypeScript, strict mode
npm run build      # type-checks, then builds to dist/
```

## Add a technique

Add an object to `techniques` in `src/data/techniques.json` with a value for every question id:

```json
{
  "name": "Brainbow",
  "desc": "One-sentence explanation.",
  "a": { "dead": 0, "antibody": 0, "silver": 0, "sparse": null, "pipette": 0, "gene": 1, "virus": 0, "transgenic": 1 }
}
```

`npm test` fails if a value is missing or misspelled, and the test suite checks that every technique can be identified from its own truthful answers. To add a question, add an entry to `questions` and a matching value to every technique.

## Roadmap

- Techniques beyond those covered in class
- A “why did I guess this?” explanation
- Linting and formatting (ESLint, Prettier)
