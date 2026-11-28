use crate::chunk::{self, Neighborhood, Rows, CHUNK_SIZE, EMPTY};
use crate::chunk_map::{ChunkKey, ChunkMap, ChunkSet};
use crate::rng::Rng;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Bounds {
    pub min_x: i32,
    pub min_y: i32,
    pub max_x: i32,
    pub max_y: i32,
}

#[derive(Default)]
pub struct World {
    chunks: ChunkMap<Rows>,
    next: ChunkMap<Rows>,
    candidates: ChunkSet,
}

impl World {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn chunk_count(&self) -> usize {
        self.chunks.len()
    }

    pub fn population(&self) -> u64 {
        self.chunks.values().map(|r| chunk::population(r) as u64).sum()
    }

    pub fn clear(&mut self) {
        self.chunks.clear();
    }

    pub fn get(&self, x: i32, y: i32) -> bool {
        let ((cx, lx), (cy, ly)) = (chunk::split(x), chunk::split(y));
        self.chunks
            .get(&ChunkKey::new(cx, cy))
            .is_some_and(|rows| rows[ly] >> lx & 1 == 1)
    }

    pub fn set(&mut self, x: i32, y: i32, alive: bool) {
        let ((cx, lx), (cy, ly)) = (chunk::split(x), chunk::split(y));
        let key = ChunkKey::new(cx, cy);
        if alive {
            self.chunks.entry(key).or_insert(EMPTY)[ly] |= 1 << lx;
        } else if let Some(rows) = self.chunks.get_mut(&key) {
            rows[ly] &= !(1 << lx);
            if chunk::is_empty(rows) {
                self.chunks.remove(&key);
            }
        }
    }

    pub fn toggle(&mut self, x: i32, y: i32) {
        let alive = self.get(x, y);
        self.set(x, y, !alive);
    }

    pub fn randomize(&mut self, x: i32, y: i32, w: u32, h: u32, density: f64, rng: &mut Rng) {
        if w == 0 || h == 0 {
            return;
        }
        let (x1, y1) = (x + w as i32 - 1, y + h as i32 - 1);
        for cy in (y >> chunk::CHUNK_BITS)..=(y1 >> chunk::CHUNK_BITS) {
            for cx in (x >> chunk::CHUNK_BITS)..=(x1 >> chunk::CHUNK_BITS) {
                let key = ChunkKey::new(cx, cy);
                let mut rows = self.chunks.get(&key).copied().unwrap_or(EMPTY);
                let mask = column_mask(cx * CHUNK_SIZE, x, x1);
                for ly in local_range(cy * CHUNK_SIZE, y, y1) {
                    let mut bits = 0;
                    let mut m = mask;
                    while m != 0 {
                        let bit = m & m.wrapping_neg();
                        if rng.next_f64() < density {
                            bits |= bit;
                        }
                        m ^= bit;
                    }
                    rows[ly] = (rows[ly] & !mask) | bits;
                }
                if chunk::is_empty(&rows) {
                    self.chunks.remove(&key);
                } else {
                    self.chunks.insert(key, rows);
                }
            }
        }
    }

    pub fn tick(&mut self) {
        self.candidates.clear();
        for (&key, rows) in &self.chunks {
            self.candidates.insert(key);
            for (dx, dy) in chunk::spill_directions(rows) {
                self.candidates.insert(key.offset(dx, dy));
            }
        }

        self.next.clear();
        for &key in &self.candidates {
            let rows = chunk::step(&neighborhood(&self.chunks, key));
            if !chunk::is_empty(&rows) {
                self.next.insert(key, rows);
            }
        }

        std::mem::swap(&mut self.chunks, &mut self.next);
    }

    pub fn bounds(&self) -> Option<Bounds> {
        let mut b: Option<Bounds> = None;
        for (key, rows) in &self.chunks {
            let (ox, oy) = (key.x * CHUNK_SIZE, key.y * CHUNK_SIZE);
            let columns = rows.iter().fold(0u64, |acc, r| acc | r);
            let (Some(first_row), Some(last_row)) =
                (rows.iter().position(|&r| r != 0), rows.iter().rposition(|&r| r != 0))
            else {
                continue;
            };
            let (first_row, last_row) = (first_row as i32, last_row as i32);
            let chunk_bounds = Bounds {
                min_x: ox + columns.trailing_zeros() as i32,
                max_x: ox + 63 - columns.leading_zeros() as i32,
                min_y: oy + first_row,
                max_y: oy + last_row,
            };
            b = Some(match b {
                None => chunk_bounds,
                Some(acc) => Bounds {
                    min_x: acc.min_x.min(chunk_bounds.min_x),
                    min_y: acc.min_y.min(chunk_bounds.min_y),
                    max_x: acc.max_x.max(chunk_bounds.max_x),
                    max_y: acc.max_y.max(chunk_bounds.max_y),
                },
            });
        }
        b
    }

    pub fn render(&self, x: i32, y: i32, w: u32, h: u32, out: &mut Vec<u32>, alive: u32, dead: u32) {
        out.clear();
        out.resize(w as usize * h as usize, dead);
        if w == 0 || h == 0 {
            return;
        }
        let (x1, y1) = (x + w as i32 - 1, y + h as i32 - 1);
        let (cx0, cy0, cx1, cy1) = (
            x >> chunk::CHUNK_BITS,
            y >> chunk::CHUNK_BITS,
            x1 >> chunk::CHUNK_BITS,
            y1 >> chunk::CHUNK_BITS,
        );

        let mut paint = |key: ChunkKey, rows: &Rows| {
            let (ox, oy) = (key.x * CHUNK_SIZE, key.y * CHUNK_SIZE);
            let mask = column_mask(ox, x, x1);
            for ly in local_range(oy, y, y1) {
                let mut bits = rows[ly] & mask;
                let row_start = (oy + ly as i32 - y) as usize * w as usize;
                while bits != 0 {
                    let lx = bits.trailing_zeros() as i32;
                    out[row_start + (ox + lx - x) as usize] = alive;
                    bits &= bits - 1;
                }
            }
        };

        let in_view = (cx1 - cx0 + 1) as usize * (cy1 - cy0 + 1) as usize;
        if in_view <= self.chunks.len() {
            for cy in cy0..=cy1 {
                for cx in cx0..=cx1 {
                    let key = ChunkKey::new(cx, cy);
                    if let Some(rows) = self.chunks.get(&key) {
                        paint(key, rows);
                    }
                }
            }
        } else {
            for (&key, rows) in &self.chunks {
                if (cx0..=cx1).contains(&key.x) && (cy0..=cy1).contains(&key.y) {
                    paint(key, rows);
                }
            }
        }
    }
}

fn neighborhood(chunks: &ChunkMap<Rows>, key: ChunkKey) -> Neighborhood<'_> {
    let at = |dx, dy| chunks.get(&key.offset(dx, dy)).unwrap_or(&EMPTY);
    Neighborhood {
        nw: at(-1, -1),
        n: at(0, -1),
        ne: at(1, -1),
        w: at(-1, 0),
        c: at(0, 0),
        e: at(1, 0),
        sw: at(-1, 1),
        s: at(0, 1),
        se: at(1, 1),
    }
}

fn column_mask(origin: i32, x0: i32, x1: i32) -> u64 {
    let lo = (x0 - origin).clamp(0, CHUNK_SIZE) as u32;
    let hi = (x1 - origin + 1).clamp(0, CHUNK_SIZE) as u32;
    match hi - lo.min(hi) {
        0 => 0,
        64 => u64::MAX,
        n => ((1u64 << n) - 1) << lo,
    }
}

fn local_range(origin: i32, y0: i32, y1: i32) -> std::ops::Range<usize> {
    let lo = (y0 - origin).clamp(0, CHUNK_SIZE) as usize;
    let hi = (y1 - origin + 1).clamp(0, CHUNK_SIZE) as usize;
    lo..hi.max(lo)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn world_with(cells: &[(i32, i32)]) -> World {
        let mut w = World::new();
        for &(x, y) in cells {
            w.set(x, y, true);
        }
        w
    }

    fn live_cells(w: &World) -> Vec<(i32, i32)> {
        let Some(b) = w.bounds() else { return vec![] };
        let mut out = vec![];
        for y in b.min_y..=b.max_y {
            for x in b.min_x..=b.max_x {
                if w.get(x, y) {
                    out.push((x, y));
                }
            }
        }
        out
    }

    #[test]
    fn set_get_toggle_across_negative_coordinates() {
        let mut w = World::new();
        w.set(-1, -1, true);
        w.toggle(1000, -5000);
        assert!(w.get(-1, -1));
        assert!(w.get(1000, -5000));
        assert!(!w.get(0, 0));
        assert_eq!(w.population(), 2);
        assert_eq!(w.chunk_count(), 2);
        w.toggle(1000, -5000);
        assert_eq!(w.chunk_count(), 1, "empty chunks are freed");
    }

    #[test]
    fn blinker_straddling_four_chunks() {
        let mut w = world_with(&[(-1, 0), (0, 0), (1, 0)]);
        w.tick();
        assert_eq!(live_cells(&w), vec![(0, -1), (0, 0), (0, 1)]);
        w.tick();
        assert_eq!(live_cells(&w), vec![(-1, 0), (0, 0), (1, 0)]);
    }

    #[test]
    fn glider_travels_far_across_chunks() {
        let glider = [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)];
        let start: Vec<_> = glider.iter().map(|&(x, y)| (x - 100, y - 100)).collect();
        let mut w = world_with(&start);
        for _ in 0..4 * 150 {
            w.tick();
        }
        let expected: Vec<_> = glider.iter().map(|&(x, y)| (x + 50, y + 50)).collect();
        let mut got = live_cells(&w);
        let mut want = expected;
        got.sort();
        want.sort();
        assert_eq!(got, want);
        assert_eq!(w.population(), 5);
        assert!(w.chunk_count() <= 4, "chunks left behind are dropped");
    }

    #[test]
    fn block_is_still_life() {
        let block = [(63, 63), (64, 63), (63, 64), (64, 64)];
        let mut w = world_with(&block);
        w.tick();
        assert_eq!(live_cells(&w), block.to_vec());
    }

    #[test]
    fn bounds_are_exact() {
        let w = world_with(&[(-70, 5), (3, -200), (130, 9)]);
        assert_eq!(w.bounds(), Some(Bounds { min_x: -70, min_y: -200, max_x: 130, max_y: 9 }));
        assert_eq!(World::new().bounds(), None);
    }

    #[test]
    fn render_writes_only_the_viewport() {
        let w = world_with(&[(-1, -1), (2, 0), (500, 500)]);
        let mut out = vec![];
        w.render(-1, -1, 4, 2, &mut out, 1, 0);
        #[rustfmt::skip]
        assert_eq!(out, vec![
            1, 0, 0, 0,
            0, 0, 0, 1,
        ]);
    }

    #[test]
    fn render_viewport_larger_than_world() {
        let w = world_with(&[(0, 0)]);
        let mut out = vec![];
        w.render(-300, -300, 601, 601, &mut out, 9, 0);
        assert_eq!(out.iter().filter(|&&p| p == 9).count(), 1);
        assert_eq!(out[300 * 601 + 300], 9);
    }

    #[test]
    fn randomize_only_touches_the_rectangle() {
        let mut w = world_with(&[(-10, -10)]);
        let mut rng = Rng::new(42);
        w.randomize(0, 0, 100, 70, 1.0, &mut rng);
        assert_eq!(w.population(), 100 * 70 + 1);
        w.randomize(0, 0, 100, 70, 0.0, &mut rng);
        assert_eq!(live_cells(&w), vec![(-10, -10)]);
    }

    #[test]
    fn masks() {
        assert_eq!(column_mask(0, 0, 63), u64::MAX);
        assert_eq!(column_mask(0, 2, 4), 0b11100);
        assert_eq!(column_mask(64, 0, 10), 0);
        assert_eq!(local_range(0, 60, 70), 60..64);
        assert_eq!(local_range(64, 60, 70), 0..7);
        assert_eq!(local_range(128, 60, 70), 0..0);
    }
}
