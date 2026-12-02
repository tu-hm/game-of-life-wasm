# Game of Life

Conway's Game of Life on an infinite board. The simulation is written in Rust and compiled to
WebAssembly; the UI is Svelte 5 + TypeScript + SCSS, built with Vite.

## Requirements

- Node.js 20+
- Rust with the wasm target: `rustup target add wasm32-unknown-unknown`
- wasm-pack: `cargo install wasm-pack`

## Getting started

```sh
npm install
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Build the wasm, then start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run wasm` | Rebuild the wasm only (run after editing Rust) |
| `npm test` | Run the TypeScript tests |
| `npm run test:all` | Rebuild wasm, run TypeScript and Rust tests |
| `npm run check` | Type-check everything |

## Controls

- **Drag** to pan, **scroll or pinch** to zoom, **click** to toggle a cell
- **Play / Step / Clear**: run, advance one generation, or empty the board
- **Random**: fill the visible area
- **Fit**: zoom to all live cells. **Reset view**: back to the origin

## Project layout

```
src/
├── App/                  # root component
├── styles/               # global.scss and _tokens.scss (shared SCSS variables)
└── lib/
    ├── components/       # one folder per component: Name.svelte + Name.scss
    ├── game/             # simulation state and loop
    ├── view/             # camera: pan and zoom
    ├── render/           # draws the board on a canvas
    ├── input/            # mouse and touch handling
    └── wasm/             # wrapper around the Rust module
wasm/src/                 # Rust simulation
```

## How it works

Only 64×64 chunks that contain live cells are stored, so the board can be as big as you like.
Each tick only visits those chunks, and only the cells on screen are drawn.
