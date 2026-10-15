/**
 * GENERATED FILE - hand edits 0. Regenerate: node tools/lunar-table-gen.mjs --write
 * Source: tests/fixtures/external/kasi-lunar-1940-2030.json (KASI LrsrCldInfoService getLunCalInfo · 33238 days)
 * Locked by tools/lunar-table-gen.test.mjs (disk === generate(source)).
 * years[i] = lunar year firstYear+i : bit k = k-th month of that year in order is 30 days
 *   (leap month N follows month N), bits 13.. = leap month number (0 = none).
 * first/last = first and last day of the source (day-granular bounds). The bit of the
 *   month holding `last` carries no meaning (the source ends inside it).
 */
export const LUNAR_TABLE = Object.freeze({
  v: 1,
  source: "KASI LrsrCldInfoService getLunCalInfo",
  first: Object.freeze({ y: 1939, m: 11, d: 22, leap: false, solar: "1940-01-01" }),
  last: Object.freeze({ y: 2030, m: 12, d: 7, leap: false, solar: "2030-12-31" }),
  firstYear: 1939,
  years: Object.freeze([
    2, 1323, 51803, 2413, 2922, 39764, 2980, 2889, 23187, 2709,
    62763, 1325, 2733, 46442, 3506, 3492, 32073, 3402, 72341, 2710,
    1366, 51893, 2773, 1746, 36517, 3749, 3658, 27798, 2715, 62806,
    1386, 2905, 46930, 1874, 1829, 38475, 2635, 70315, 685, 1387,
    52073, 3497, 3474, 39717, 3365, 88653, 2646, 694, 54701, 1748,
    3497, 48530, 3730, 3366, 27222, 2647, 70326, 2906, 1748, 44745,
    1865, 1683, 38183, 1323, 2651, 21850, 874, 64341, 2980, 2889,
    47763, 2709, 1325, 27229, 2733, 79274, 1490, 3493, 48458, 3402,
    2709, 38189, 1366, 2741, 21930, 1746, 52901, 3749, 3658, 44182,
    3227, 1370,
  ]),
});
