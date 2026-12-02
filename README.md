# Game of Life — Rust/WASM + Svelte

Conway's Game of Life on an **infinite board**: simulation in Rust compiled to WebAssembly, UI in Svelte 5 + TypeScript (Vite).

## Requirements
- Rust + `wasm32-unknown-unknown` target (`rustup target add wasm32-unknown-unknown`)
- [wasm-pack](https://rustwasm.github.io/wasm-pack/) (`cargo install wasm-pack`)
- Node.js 20+

## Run
```sh
npm install
npm run dev      # builds wasm, then starts Vite
npm run build    # production build into dist/
npm test         # JS/TS tests (Vitest), needs wasm/pkg built
npm run test:watch
npm run test:all # rebuild wasm + Vitest + cargo test
npm run check    # type-check app, config and tests
```

## Tests
Test files sit next to the code they test (`*.test.ts`):
- `render/*.test.ts`: image placement, grid lines, color packing
- `view/camera.test.ts`: pan, zoom-at-cursor, visible cells, fit, reset
- `game/game.svelte.test.ts`: `Game` logic with wasm mocked and `requestAnimationFrame` stubbed
- `wasm/universe.test.ts`: integration test against the real compiled `.wasm`
- `wasm/src/{chunk,world}.rs`: Rust unit tests (`cargo test`), covering rules, chunk borders, negative coordinates, rendering and bounds

After editing Rust code, run `npm run wasm` (Vite reloads automatically).

## How it works

**Infinite board (Rust, `wasm/src/`).** The world is sparse: only 64×64 *chunks* that contain
live cells are stored, in a hash map keyed by chunk coordinates. Each chunk row is one `u64`,
and a whole row of 64 cells is advanced at once with bitwise adders (`chunk.rs`). Each tick only
visits live chunks plus the neighbours their *border* cells can reach, and chunks that die
are freed. Cost grows with the number of live cells, not with the size of the world.

**Virtualized rendering.** The camera (`view/camera.svelte.ts`) works out which cells are on
screen. Wasm writes exactly those cells, one RGBA pixel each, into a buffer that JS reads
zero-copy. The renderer uploads that small image and the GPU scales it up with
nearest-neighbour filtering. Grid lines are drawn only when zoomed in. Drawing cost depends on
the viewport, not the world size.

Measured with wasm in Node (`npm run wasm` release build):

| Scenario | Time |
|---|---|
| tick, 2048×2048 random seed (~450k live, 1152 chunks) | ~0.9 ms |
| tick, 1024×1024 random seed (~114k live) | ~0.25 ms |
| render a 1920×1080-cell viewport | ~2 ms |
| tick, two gliders 1,000,000 cells apart | ~1.4 µs |

Controls: drag to pan, scroll or pinch to zoom, click to toggle a cell. **Random** fills the
visible area, **Fit** zooms to all live cells, and **Reset view** returns to the origin.

## Project structure
```
src/
├── main.ts                     # entry: mounts App, loads global CSS
├── App/                        # root: creates Game + Camera, wires them to components
│   ├── App.svelte
│   └── App.scss
├── styles/
│   ├── global.scss             # base styles only
│   └── _tokens.scss            # SCSS variables (colors, radii): `@use 'tokens' as *;`
└── lib/                        # import as `$lib/...`
    ├── config.ts               # colors, zoom limits, fps, seed: all constants
    ├── geometry.ts             # shared Point / CellRect types
    ├── wasm/universe.ts        # the only importer of wasm/pkg (`$wasm/...`)
    ├── game/game.svelte.ts     # Game: state, actions, loop (no DOM, no camera)
    ├── view/camera.svelte.ts   # Camera: pan/zoom, screen↔world, visible cells
    ├── render/
    │   ├── grid-renderer.ts    # draws a viewport frame onto a canvas
    │   └── color.ts            # #rrggbb → RGBA u32 for wasm
    ├── input/pan-zoom.ts       # pointer/wheel/pinch → pan, zoom, tap callbacks
    └── components/             # one folder per component: Name/Name.svelte + Name/Name.scss
        ├── AppHeader/
        ├── GameCanvas/         # glues camera + renderer + input to the game
        ├── ControlPanel/       # Play/Step/Random/Clear, Fit/Reset view, speed
        ├── StatsBar/           # generation, population, chunks, tick ms, zoom
        └── ui/                 # generic, app-agnostic building blocks
            ├── Button/
            └── RangeSlider/

wasm/src/
├── lib.rs                      # #[wasm_bindgen] facade only
├── world.rs                    # sparse World: set/get, tick, bounds, viewport render
├── chunk.rs                    # 64×64 bitboard chunk + bit-parallel step
├── chunk_map.rs                # ChunkKey + fast hasher
└── rng.rs                      # xorshift for randomize
```

Each component's styles live in its `.scss` file and are pulled into the component with
`<style lang="scss">@use './Name.scss';</style>`, so they stay scoped to that component.
Shared variables come from `src/styles/_tokens.scss` (on the Sass load path via `vite.config.ts`).
Styles use plain class names, not bare element selectors. Each component has one root class
named after it (`.stats-bar`), and its parts get short, descriptive names nested inside it in the
SCSS (`.label`, `.value`). States are extra classes, e.g. `.badge.running`. Svelte scopes styles
per component, so the same short name can be reused in different components.

### Dependency rules
`components → game / view → wasm`, with `config`, `geometry` and `render` usable from anywhere.
- **wasm/**: wraps wasm-bindgen; nothing else imports `wasm/pkg`.
- **game/**: simulation state only; no DOM, canvas or camera.
- **view/**: camera math only; it doesn't know about the game.
- **render/, input/**: plain TS; no Svelte, no wasm.
- **components/**: UI. Feature components take props and call callbacks; `ui/` components know nothing about the game.
- **App.svelte**: composition only.
- **Rust**: `world`/`chunk` are pure Rust and tested natively, and `lib.rs` only adapts types for JS.
