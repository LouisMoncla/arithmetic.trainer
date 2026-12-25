// How many random seeds the unit sweeps use: a fraction after each change, all of them with FULL=1 (before a merge).
const FULL = !!process.env.FULL;
const SHARE = FULL ? 1 : 0.15;
const list = (n) => Array.from({ length: n }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0);
module.exports = {
  // the sweep over a list written for `n` seeds
  seeds: (n) => list(Math.ceil(n * SHARE)),
  // the full list, for searching a rare case (the search stops at the first hit)
  all: list,
  // a "this case comes up often enough" bound written for `n` seeds; looser on the short list
  atLeast: (n) => (FULL ? n : Math.floor(n * SHARE * 0.6)),
  count: (n) => Math.ceil(n * SHARE)
};
