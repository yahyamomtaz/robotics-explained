# Learn Robotics Layer by Layer

An interactive tutorial site for software engineers new to physical robotics. Adjust sliders, turn on floor disturbances, and push browser simulations until they fail to see how control loops, kinematics, estimation, and contact physics work.

Live Site: [Robotics Explained](https://robotics-explained.vercel.app/)
Inspired by [Learn AI Layer by Layer](https://github.com/robennals/ai-explained).

## What's here

The site walks through core robotics topics across 10 chapters and 24 interactive browser simulations: open-loop drift, PID control, coordinate frames, forward and inverse kinematics, noisy sensors, Kalman and particle filters, occupancy grids and SLAM, C-space path planning, contact dynamics, and sim-to-real reinforcement learning. Each chapter pairs short explanations and KaTeX equations with inline playgrounds and a quick quiz, plus a searchable robotics glossary.

See [src/lib/curriculum.ts](src/lib/curriculum.ts) for the full chapter list and [docs/curriculum-outline.md](docs/curriculum-outline.md) for the curriculum roadmap and terminology notes.

## Develop

```bash
npm install
npm run dev      # Dev server at http://localhost:3000
npm test         # Run Vitest simulation unit tests
npm run lint     # ESLint checks
npm run build    # Production Next.js build
```

## Project structure

- `src/app/(tutorial)/{slug}/`: chapter pages (`page.tsx`, `content.mdx`, and `widgets.tsx`)
- `src/components/widgets/{chapter}/`: interactive React widgets, one folder per chapter
- `src/components/mdx/`: custom MDX components (`<Callout>`, `<KeyInsight>`, `<TryIt>`, `<SimBoundary>`)
- `src/lib/sim/`: TypeScript simulation engines and Vitest unit tests
- `src/lib/curriculum.ts`: chapter metadata (titles, slugs, prerequisites, and live flags)
- `src/lib/glossary.ts` and `src/lib/quizzes.ts`: glossary definitions and chapter quizzes
- `docs/curriculum-outline.md`: 10-chapter roadmap and terminology contract

## Found an issue?

Please [open an issue](https://github.com/yahyamomtaz/robotics-explained/issues) if you spot a bug, physics error, or unclear explanation.
