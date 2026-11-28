mod chunk;
mod chunk_map;
mod rng;
mod world;

use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Universe {
    world: world::World,
    rng: rng::Rng,
    pixels: Vec<u32>,
    alive_color: u32,
    dead_color: u32,
}

#[wasm_bindgen]
impl Universe {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Universe {
        let seed = (js_sys::Math::random() * u64::MAX as f64) as u64;
        Universe {
            world: world::World::new(),
            rng: rng::Rng::new(seed),
            pixels: Vec::new(),
            alive_color: 0xFFFF_FFFF,
            dead_color: 0xFF00_0000,
        }
    }

    pub fn set_colors(&mut self, alive: u32, dead: u32) {
        self.alive_color = alive;
        self.dead_color = dead;
    }

    pub fn is_alive(&self, x: i32, y: i32) -> bool {
        self.world.get(x, y)
    }

    pub fn set_alive(&mut self, x: i32, y: i32, alive: bool) {
        self.world.set(x, y, alive);
    }

    pub fn toggle(&mut self, x: i32, y: i32) {
        self.world.toggle(x, y);
    }

    pub fn clear(&mut self) {
        self.world.clear();
    }

    pub fn randomize(&mut self, x: i32, y: i32, w: u32, h: u32, density: f64) {
        self.world.randomize(x, y, w, h, density, &mut self.rng);
    }

    pub fn tick(&mut self) {
        self.world.tick();
    }

    pub fn population(&self) -> f64 {
        self.world.population() as f64
    }

    pub fn chunk_count(&self) -> u32 {
        self.world.chunk_count() as u32
    }

    pub fn bounds(&self) -> Option<Vec<i32>> {
        self.world.bounds().map(|b| vec![b.min_x, b.min_y, b.max_x, b.max_y])
    }

    pub fn render(&mut self, x: i32, y: i32, w: u32, h: u32) -> *const u32 {
        self.world.render(x, y, w, h, &mut self.pixels, self.alive_color, self.dead_color);
        self.pixels.as_ptr()
    }
}

impl Default for Universe {
    fn default() -> Self {
        Self::new()
    }
}
