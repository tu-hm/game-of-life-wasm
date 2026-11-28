pub const CHUNK_BITS: u32 = 6;
pub const CHUNK_SIZE: i32 = 1 << CHUNK_BITS;
const LAST: usize = CHUNK_SIZE as usize - 1;

pub type Rows = [u64; CHUNK_SIZE as usize];
pub const EMPTY: Rows = [0; CHUNK_SIZE as usize];

#[inline]
pub const fn split(cell: i32) -> (i32, usize) {
    (cell >> CHUNK_BITS, (cell & (CHUNK_SIZE - 1)) as usize)
}

pub fn is_empty(rows: &Rows) -> bool {
    rows.iter().all(|&r| r == 0)
}

pub fn population(rows: &Rows) -> u32 {
    rows.iter().map(|r| r.count_ones()).sum()
}

pub fn spill_directions(rows: &Rows) -> impl Iterator<Item = (i32, i32)> {
    let (top, bottom) = (rows[0], rows[LAST]);
    let columns = rows.iter().fold(0, |acc, r| acc | r);
    let left = columns & 1 != 0;
    let right = columns >> 63 != 0;
    [
        (0, -1, top != 0),
        (0, 1, bottom != 0),
        (-1, 0, left),
        (1, 0, right),
        (-1, -1, top & 1 != 0),
        (1, -1, top >> 63 != 0),
        (-1, 1, bottom & 1 != 0),
        (1, 1, bottom >> 63 != 0),
    ]
    .into_iter()
    .filter_map(|(dx, dy, active)| active.then_some((dx, dy)))
}

pub struct Neighborhood<'a> {
    pub nw: &'a Rows,
    pub n: &'a Rows,
    pub ne: &'a Rows,
    pub w: &'a Rows,
    pub c: &'a Rows,
    pub e: &'a Rows,
    pub sw: &'a Rows,
    pub s: &'a Rows,
    pub se: &'a Rows,
}

pub fn step(nb: &Neighborhood) -> Rows {
    const H: usize = CHUNK_SIZE as usize + 2;

    let mut mid = [0u64; H];
    let mut west = [0u64; H];
    let mut east = [0u64; H];
    mid[1..H - 1].copy_from_slice(nb.c);
    west[1..H - 1].copy_from_slice(nb.w);
    east[1..H - 1].copy_from_slice(nb.e);
    (mid[0], west[0], east[0]) = (nb.n[LAST], nb.nw[LAST], nb.ne[LAST]);
    (mid[H - 1], west[H - 1], east[H - 1]) = (nb.s[0], nb.sw[0], nb.se[0]);

    let mut l = [0u64; H];
    let mut r = [0u64; H];
    for i in 0..H {
        l[i] = (mid[i] << 1) | (west[i] >> 63);
        r[i] = (mid[i] >> 1) | (east[i] << 63);
    }

    let mut out = EMPTY;
    for (y, row) in out.iter_mut().enumerate() {
        let (up, at, down) = (y, y + 1, y + 2);
        *row = next_row(
            [l[up], mid[up], r[up], l[at], r[at], l[down], mid[down], r[down]],
            mid[at],
        );
    }
    out
}

#[inline(always)]
fn half_add(a: u64, b: u64) -> (u64, u64) {
    (a ^ b, a & b)
}

#[inline(always)]
fn full_add(a: u64, b: u64, c: u64) -> (u64, u64) {
    let t = a ^ b;
    (t ^ c, (a & b) | (c & t))
}

#[inline(always)]
fn next_row(n: [u64; 8], alive: u64) -> u64 {
    let (a1, c1) = full_add(n[0], n[1], n[2]);
    let (a2, c2) = full_add(n[3], n[4], n[5]);
    let (a3, c3) = half_add(n[6], n[7]);
    let (s0, c4) = full_add(a1, a2, a3);
    let (t, c5) = full_add(c1, c2, c3);
    let (s1, c6) = half_add(t, c4);
    let s2 = c5 ^ c6;
    s1 & !s2 & (s0 | alive)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn alone(c: &Rows) -> Neighborhood<'_> {
        Neighborhood { nw: &EMPTY, n: &EMPTY, ne: &EMPTY, w: &EMPTY, c, e: &EMPTY, sw: &EMPTY, s: &EMPTY, se: &EMPTY }
    }

    #[test]
    fn split_handles_negatives() {
        assert_eq!(split(0), (0, 0));
        assert_eq!(split(63), (0, 63));
        assert_eq!(split(64), (1, 0));
        assert_eq!(split(-1), (-1, 63));
        assert_eq!(split(-64), (-1, 0));
        assert_eq!(split(-65), (-2, 63));
    }

    #[test]
    fn next_row_matches_rules_for_every_count() {
        for count in 0..=8 {
            let n: [u64; 8] = std::array::from_fn(|i| (i < count) as u64);
            let born = next_row(n, 0) & 1;
            let survives = next_row(n, 1) & 1;
            assert_eq!(born, (count == 3) as u64, "birth with {count}");
            assert_eq!(survives, (count == 2 || count == 3) as u64, "survival with {count}");
        }
    }

    #[test]
    fn blinker_in_one_chunk() {
        let mut c = EMPTY;
        c[10] = 0b111 << 20;
        let next = step(&alone(&c));
        assert_eq!((next[9], next[10], next[11]), (1 << 21, 1 << 21, 1 << 21));
        assert_eq!(population(&next), 3);
    }

    #[test]
    fn spill_directions_only_for_border_cells() {
        let mut c = EMPTY;
        c[30] = 1 << 30;
        assert_eq!(spill_directions(&c).count(), 0);
        c[0] = 1;
        let dirs: Vec<_> = spill_directions(&c).collect();
        assert_eq!(dirs, vec![(0, -1), (-1, 0), (-1, -1)]);
    }
}
