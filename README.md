# Robotics Explained

An interactive, first-principles guide to robotics for software engineers new to physical hardware. Inspired by [Learn AI Layer by Layer](https://github.com/robennals/ai-explained), built as a lean fresh scaffold around real-time physical simulations.

## Curriculum & Architecture

See [docs/curriculum-outline.md](docs/curriculum-outline.md) for the full 10-chapter roadmap, terminology contract, and phased engineering plan.

- **Pure simulation engines** live in `src/lib/sim/` and are unit-tested with Vitest.
- **Interactive playgrounds** live in `src/components/widgets/{chapter}/` and render via `next/dynamic` (`ssr: false`) inside `<WidgetContainer>`.
- **Chapter prose** lives in `src/app/(tutorial)/{slug}/content.mdx` with KaTeX math support.
- **Curriculum metadata** lives in `src/lib/curriculum.ts` (chapters appear live when `ready: true`).

## Development

```bash
npm install
npm run dev      # Dev server at http://localhost:3000
npm test         # Run Vitest simulation unit tests
npm run lint     # ESLint checks
npm run build    # Production Next.js build
```
