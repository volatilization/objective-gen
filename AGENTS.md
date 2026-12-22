# AGENTS.md

Bun-based single-file library. Source is `src/js/adam.js`; unit tests in `test/unit/`.

## Commands

- `bun run test` — unit tests only (`bun test ./test/unit`)
- `bun run test:coverage` — tests with coverage; enforces `COVERAGE_MIN_PERCENT` (75, set in `.common.env`)
- `bun run lint` / `bun run fmt` — ESLint and Prettier (check mode); config lives in `.configs/`
- Single test: `bun test ./test/unit/adam.test.js` (or `-t <name>`)
- CI (`check.yml`): `bun install --frozen-lockfile` → `bun run lint` → `bun run test:coverage`

## Gotchas

- Package name is `objective-adam`, but the repo/npm package is published as `objective-gen`. Tests import from `'objective-adam'` (resolved via package.json `name`), not a relative path — keep that consistent when adding tests.
- Only `src/` is published (`files` field); entry is `src/js/adam.js` with a bare `.` export.
- `test:coverage` also runs `./test/e2e`, which does not exist yet — adding e2e tests there will make them coverage-gated.
- Formatting: single quotes, 4-space tabs (Prettier). `.scratches/`, `.configs/` are lint-ignored; use `.scratches/` for throwaway experiments.
- Releases are manual via GitHub Actions `workflow_dispatch` (`release.yml`), which runs `release:no-increment` — don't bump versions locally; `bun run release` is the local variant without npm publish.
- `adam.js` intentionally uses dynamic writes that `bun build --aot` flags as a slow path — accepted trade-off, don't "fix" it.
