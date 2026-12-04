# Which visualization technique are you thinking of?

An Akinator-style guesser for PSYC 304 (Brain and Behaviour, UBC). Think of a neuron visualization technique from class, answer yes / no / don’t know, and the app works out which one it is.

**Live site:** `https://USERNAME.github.io/visualization-akinator/`

Covers 31 techniques in six groups:

- **Stains and histology:** Golgi, Nissl, myelin stain, immunohistochemistry, c-Fos mapping, in situ hybridization, dye filling, electron microscopy
- **Tract tracing:** anterograde and retrograde tracers, DiI, rabies virus tracing, 2-deoxyglucose autoradiography
- **Genetic labeling:** genetically encoded fluorescent proteins, viral expression, Brainbow, GCaMP calcium imaging
- **Light microscopy:** confocal, two-photon, light-sheet, super-resolution, expansion microscopy, tissue clearing
- **Human structural imaging:** CT, structural MRI, diffusion tensor imaging
- **Human functional imaging:** fMRI, PET, EEG, MEG, fNIRS

Not included: methods that manipulate rather than visualize (optogenetics, TMS) and pure recording methods (patch clamp, single-unit recording).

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

Add an object to `techniques` in `src/data/techniques.json`. Copy an existing entry and edit it, because `a` needs a value (1, 0 or `null`) for every question id:

```json
{ "name": "Technique name", "desc": "One-sentence explanation.", "a": { "dead": 1, "antibody": 0, "...": null } }
```

`npm test` fails if a value is missing or misspelled, and checks that every technique can be identified from its own truthful answers with at least 80% confidence. If two techniques have identical answers, the test will show which pair needs a question to tell them apart. To add a question, add an entry to `questions` and a matching value to every technique.

## Roadmap

- Techniques beyond those covered in class
- A “why did I guess this?” explanation
- Linting and formatting (ESLint, Prettier)
