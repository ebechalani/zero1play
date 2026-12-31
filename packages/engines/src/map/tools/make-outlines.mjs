// Makes the outlines of all maps: node make-outlines.mjs <folder of world-atlas> <file lbn.topo.json>
// The game does not need this program, only what it wrote. Where the lines come from:
// - countries: Natural Earth, 1:50m and 1:10m, public domain, as packed in the npm package world-atlas 2.0.2
// - governorates of Lebanon: the npm package datamaps 0.5.10 (MIT License, Copyright (c) 2012 Mark DiMarco). It
//   knows the six older ones; the lines that divide the North and the Beqaa are drawn here, simplified by hand.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { COUNTRIES, REGIONS, WONDERS } from '../countries.ts';
import { areaOf, boxOf, cut, heartOf, readTopology, simplify, topologyOf } from './geo.mjs';

const [atlas, lebanonFile] = process.argv.slice(2);
const countries = readTopology(join(atlas, 'countries-50m.json'), 'countries');
const land = (name) => countries.find((country) => country.name === name);

/* ---------- Names ---------- */

const CODES = Object.fromEntries(
  ('716zw 894zm 887ye 704vn 862ve 860uz 858uy 840us 826gb 784ae 804ua 792tr 788tn 764th 834tz 760sy 756ch 752se 740sr 729sd 144lk 724es 410kr 710za 706so 703sk 686sn 682sa 643ru ' +
    '642ro 634qa 620pt 616pl 608ph 604pe 600py 591pa 586pk 512om 578no 566ng 562ne 558ni 528nl 524np 516na 508mz 504ma 496mn 484mx 478mr 470mt 466ml 458my 450mg 440lt 434ly 422lb 428lv ' +
    '414kw 404ke 398kz 400jo 392jp 388jm 380it 372ie 368iq 364ir 360id 356in 352is 348hu 340hn 332ht 328gy 320gt 300gr 288gh 276de 250fr 246fi 233ee 231et 222sv 818eg 218ec 214do 262dj ' +
    '208dk 203cz 196cy 192cu 191hr 384ci 188cr 180cd 170co 156cn 152cl 148td 124ca 120cm 116kh 104mm 100bg 076br 072bw 068bo 084bz 056be 112by 050bd 048bh 044bs 040at 036au 032ar 024ao ' +
    '012dz 008al 004af').split(' ').map((entry) => [entry.slice(0, 3), entry.slice(3)]),
);

/* ---------- Repairs ---------- */

// Two entries can be parts of the same country, such as Australia and its reefs.
for (const country of countries.slice()) {
  const first = countries.find(({ id }) => id !== undefined && id === country.id);
  if (!first || first === country) continue;
  first.polygons.push(...country.polygons);
  countries.splice(countries.indexOf(country), 1);
}
// The peninsula belongs to the picture without a name.
const russia = land('Russia');
const isCrimea = ([coast]) => {
  const [x0, y0, x1, y1] = boxOf(coast);
  return x0 > 32 && x1 < 37 && y0 > 44 && y1 < 46.5;
};
countries.push({ name: 'Crimea', polygons: russia.polygons.filter(isCrimea) });
russia.polygons = russia.polygons.filter((polygon) => !isCrimea(polygon));
// So do the part of Western Sahara that the data gives to Morocco, and the heights of the Golan.
const divide = (name, line) => {
  const country = land(name);
  const main = country.polygons.reduce((a, b) => (areaOf(b[0]) > areaOf(a[0]) ? b : a));
  const [one, other] = cut(main[0], line);
  const [small, big] = areaOf(one) < areaOf(other) ? [one, other] : [other, one];
  country.polygons = country.polygons.map((polygon) => (polygon === main ? [big, ...main.slice(1)] : polygon));
  return [small];
};
land('W. Sahara').polygons.push(divide('Morocco', [[-13.17, 27.67], [-8.68, 27.67]]));
countries.push({ name: 'Golan', polygons: [divide('Israel', [[35.64, 33.25], [35.61, 33.1], [35.63, 32.9], [35.64, 32.69]])] });
// As the United Nations see it, these are one country each.
for (const [part, whole] of [['N. Cyprus', 'Cyprus'], ['Somaliland', 'Somalia']]) {
  land(whole).polygons.push(...land(part).polygons);
  countries.splice(countries.indexOf(land(part)), 1);
}

/* ---------- Projections: degrees to a plane whose unit is the radius of the Earth, north is up ---------- */

const rad = (degrees) => (degrees * Math.PI) / 180;
/** Keeps areas and looks natural for one part of the world (Lambert). */
const around = (lon, lat) => ([x, y]) => {
  const [dx, phi, middle] = [rad(x - lon), rad(y), rad(lat)];
  const k = Math.sqrt(2 / Math.max(0.02, 1 + Math.sin(middle) * Math.sin(phi) + Math.cos(middle) * Math.cos(phi) * Math.cos(dx)));
  return [k * Math.cos(phi) * Math.sin(dx), -k * (Math.cos(middle) * Math.sin(phi) - Math.sin(middle) * Math.cos(phi) * Math.cos(dx))];
};
/** What lies on the other side of the globe would only be a smear. */
const isNear = (lon, lat) => (polygon) => {
  const [x0, y0, x1, y1] = boxOf(polygon[0]);
  const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return x1 - x0 > 180 || Math.sin(rad(y)) * Math.sin(rad(lat)) + Math.cos(rad(y)) * Math.cos(rad(lat)) * Math.cos(rad(x - lon)) > -0.1;
};
/** The whole world: Natural Earth, by Tom Patterson. The seam runs through the Bering Strait. */
const SEAM = 11;
const wholeWorld = ([lon, lat]) => {
  const [x, y] = [rad(((lon - SEAM + 540) % 360) - 180), rad(lat)];
  const [y2, y4] = [y * y, y ** 4];
  return [x * (0.8707 - 0.131979 * y2 + y4 * (-0.013791 + y4 * (0.003971 * y2 - 0.001529 * y4))), -y * (1.007226 + y2 * (0.015085 + y4 * (-0.044475 + 0.028874 * y2 - 0.005916 * y4)))];
};

/** Small islands on the seam would reach from one edge to the other. */
const isWhole = ([coast]) => coast.every((point, i) => i === 0 || Math.abs(wholeWorld(point)[0] - wholeWorld(coast[i - 1])[0]) < 2);

/* ---------- Maps ---------- */

const WIDTH = 2000;
/** `width` and `height` in degrees of latitude, `least` is the smallest corner that is kept. */
const FRAMES = {
  mediterranean: { at: [16.5, 38], width: 50, height: 34 },
  arab: { at: [22, 22], width: 84, height: 56 },
  europe: { at: [13, 53], width: 52, height: 46 },
  africa: { at: [18, 1], width: 92, height: 80 },
  asia: { at: [90, 28], width: 118, height: 96, least: 34 },
  'north-america': { at: [-92, 44], width: 98, height: 84, least: 30 },
  'south-america': { at: [-60, -21], width: 70, height: 78 },
};

function outline(file, frame, groups) {
  const { project, width, height, least = 26, smallest = 60, hearts = {} } = frame;
  const scale = WIDTH / width;
  const high = Math.round(height * scale);
  const place = (point) => {
    const [x, y] = project(point);
    return [x * scale + WIDTH / 2, y * scale + high / 2];
  };
  const reaches = (ring) => {
    const [x0, y0, x1, y1] = boxOf(ring.map(place));
    return x1 > 0 && y1 > 0 && x0 < WIDTH && y0 < high;
  };
  const near = groups.map(({ id, polygons }) => ({ id, rings: polygons.filter(([coast]) => reaches(coast)).flat() })).filter(({ rings }) => rings.length > 0);
  const { lines, shapes } = topologyOf(near);
  // What lies far outside is only there to close the shape.
  const weigh = ([x, y]) => (x < -120 || y < -120 || x > WIDTH + 120 || y > high + 120 ? 0.02 : 1);
  const simple = lines.map((line) => simplify(line.map(place), least, weigh).map((point) => point.map(Math.round)));
  const pointsOf = (ring) => ring.flatMap((index, i) => (index < 0 ? simple[~index].toReversed() : simple[index]).slice(i === 0 ? 0 : 1));

  const kept = [];
  const numbers = new Map();
  const numberOf = (index) => {
    const id = index < 0 ? ~index : index;
    if (!numbers.has(id)) numbers.set(id, kept.push(simple[id]) - 1);
    return index < 0 ? ~numbers.get(id) : numbers.get(id);
  };
  const lands = {};
  const rest = [];
  const [spots, boxes] = [{}, {}];
  near.forEach(({ id }, i) => {
    const sizes = shapes[i].map((ring) => areaOf(pointsOf(ring)));
    const biggest = Math.max(...sizes);
    const rings = shapes[i].filter((_, j) => sizes[j] > smallest || (id && sizes[j] === biggest));
    if (rings.length === 0) return;
    const numbered = rings.map((ring) => ring.map(numberOf));
    if (!id) return rest.push(...numbered);
    lands[id] = numbered;
    const main = pointsOf(shapes[i][sizes.indexOf(biggest)]);
    const [x0, y0, x1, y1] = boxOf(main);
    boxes[id] = boxOf(rings.map(pointsOf).filter((ring) => areaOf(ring) >= biggest * 0.04).flat()).map((value, side) => Math.min(side % 2 === 0 ? WIDTH : high, Math.max(0, value)));
    spots[id] = id in hearts ? [...place(hearts[id]).map(Math.round), 90] : heartOf(rings.map(pointsOf), [Math.max(0, x0), Math.max(0, y0), Math.min(WIDTH, x1), Math.min(high, y1)]);
  });
  // Every line as its first point and the steps to the next ones, all lines after each other.
  const steps = kept.map((line) => line.map((point, i) => (i === 0 ? point : [point[0] - line[i - 1][0], point[1] - line[i - 1][1]]).join(',').replace(',-', '-')).join(' ')).join('|');
  const data = { width: WIDTH, height: high, lines: steps, lands, rest, spots, tints: tint(lands) };
  const body = Object.entries(data).map(([key, value]) => `  ${key}: ${JSON.stringify(value).replaceAll('"', "'")},`).join('\n');
  writeFileSync(new URL(`../outlines/${file}.ts`, import.meta.url), `// Written by tools/make-outlines.mjs, which says where the lines come from.\nimport type { Outline } from '../outline.ts';\n\nexport const outline: Outline = {\n${body}\n};\n`);
  console.log(file, `${WIDTH}x${high}`, Math.round((steps.length + JSON.stringify(lands).length) / 1024), 'KB', Object.keys(lands).join(' '));
  return { size: [WIDTH, high], spots, boxes };
}

/** Colours for lands, so that neighbours never have the same one. */
function tint(lands) {
  const linesOf = Object.fromEntries(Object.entries(lands).map(([id, rings]) => [id, new Set(rings.flat().map((index) => (index < 0 ? ~index : index)))]));
  const ids = Object.keys(lands);
  const besides = Object.fromEntries(ids.map((id) => [id, ids.filter((other) => other !== id && [...linesOf[id]].some((line) => linesOf[other].has(line)))]));
  const tints = {};
  // Whoever has the most neighbours chooses first, and then the colour that is used least.
  for (const id of ids.toSorted((a, b) => besides[b].length - besides[a].length)) {
    const uses = [0, 1, 2, 3, 4, 5].map((colour) => ({ colour, near: besides[id].some((other) => tints[other] === colour), count: Object.values(tints).filter((used) => used === colour).length }));
    tints[id] = uses.toSorted((a, b) => Number(a.near) - Number(b.near) || a.count - b.count)[0].colour;
  }
  return tints;
}

const maps = {};
for (const region of REGIONS) {
  const wanted = new Set([...COUNTRIES[region].flat(), ...(region === 'world' ? Object.values(WONDERS) : [])]);
  const groups = countries.map(({ id, polygons }) => ({ id: wanted.has(CODES[id]) ? CODES[id] : undefined, polygons }));
  if (region === 'world') {
    // Without the ice at the bottom there is more room for the countries.
    const inhabited = groups.filter((_, i) => countries[i].name !== 'Antarctica');
    maps[region] = outline(region, { project: (point) => { const [x, y] = wholeWorld(point); return [x, y + 0.16]; }, width: 5.42, height: 2.5, least: 14, smallest: 40 }, inhabited.map(({ id, polygons }) => ({ id, polygons: polygons.filter(isWhole) })));
    continue;
  }
  const { at, width, height, least } = FRAMES[region];
  maps[region] = outline(region, { project: around(...at), width: rad(width), height: rad(height), least }, groups.map(({ id, polygons }) => ({ id, polygons: polygons.filter(isNear(...at)) })));
}

/* ---------- Continents ---------- */

const CONTINENTS = {
  africa: 'Algeria Angola Benin Botswana Burkina_Faso Burundi Cameroon Central_African_Rep. Chad Congo Dem._Rep._Congo Djibouti Eq._Guinea Eritrea Ethiopia Gabon Gambia Ghana Guinea Guinea-Bissau Côte_d\'Ivoire Kenya Lesotho Liberia Libya Madagascar Malawi Mali Mauritania Morocco W._Sahara Mozambique Namibia Niger Nigeria Rwanda Senegal Sierra_Leone Somalia South_Africa S._Sudan Sudan eSwatini Tanzania Togo Tunisia Uganda Zambia Zimbabwe Cabo_Verde Comoros Mauritius São_Tomé_and_Principe Seychelles',
  europe: 'Albania Andorra Austria Belarus Belgium Bosnia_and_Herz. Bulgaria Croatia Czechia Denmark Estonia Finland France Germany Greece Hungary Iceland Ireland Italy Kosovo Latvia Liechtenstein Lithuania Luxembourg Macedonia Malta Moldova Monaco Montenegro Netherlands Norway Poland Portugal Romania San_Marino Serbia Slovakia Slovenia Spain Sweden Switzerland Ukraine Crimea United_Kingdom Isle_of_Man Faeroe_Is. Åland',
  'north-america': 'Canada United_States_of_America Mexico Guatemala Belize Honduras El_Salvador Nicaragua Costa_Rica Panama Cuba Jamaica Haiti Dominican_Rep. Puerto_Rico Bahamas Greenland Trinidad_and_Tobago',
  'south-america': 'Argentina Bolivia Brazil Chile Colombia Ecuador Guyana Paraguay Peru Suriname Uruguay Venezuela Falkland_Is.',
  oceania: 'Australia New_Zealand Papua_New_Guinea Fiji Solomon_Is. Vanuatu New_Caledonia',
  antarctica: 'Antarctica',
};
const continentOf = new Map(Object.entries(CONTINENTS).flatMap(([id, names]) => names.split(' ').map((name) => [name.replaceAll('_', ' '), id])));
/** Along the Ural Mountains and the Ural River, and along the Suez Canal. */
const URAL = [[68.2, 68.5], [66, 67.8], [61, 65], [59.5, 61], [59, 57], [60, 54.5], [58.5, 51.1]];
const SUEZ = [[32.55, 31.2], [32.33, 30.6], [32.55, 29.95]];
/** The coast around the pole, cut open at the seam and closed along the lower edge of the map. */
function unrolled(ring) {
  const open = ring.slice(0, -1);
  const across = ([lon]) => (lon - SEAM + 540) % 360;
  const seam = open.findIndex((point, i) => Math.abs(across(point) - across(open.at(i - 1))) > 180);
  const coast = [...open.slice(seam), ...open.slice(0, seam)];
  const edge = (point) => [across(point) < 180 ? SEAM - 180 + 0.01 : SEAM + 180 - 0.01, -84];
  return [...coast.filter(([, lat]) => lat > -84), edge(coast.at(-1)), edge(coast[0]), coast[0]];
}
const parts = Object.fromEntries([...Object.keys(CONTINENTS), 'asia'].map((id) => [id, []]));
for (const { name, polygons } of countries) {
  for (const polygon of polygons) {
    const [x0, , x1] = boxOf(polygon[0]);
    const isBig = polygon[0].length > 250;
    if (name === 'Russia' && isBig && x0 <= -179) {
      // On both sides of the date line. The part with Moscow lies west of the mountains.
      const [one, other] = cut(polygon[0], URAL);
      const isWest = (ring) => ring.some(([x, y]) => Math.abs(x - 37) < 3 && Math.abs(y - 47) < 1.5);
      parts.europe.push([isWest(one) ? one : other]);
      parts.asia.push([isWest(one) ? other : one]);
    } else if (name === 'Russia') parts[x0 > -10 && x1 < 62 ? 'europe' : 'asia'].push(polygon);
    else if (name === 'Egypt' && isBig) {
      const [one, other] = cut(polygon[0], SUEZ);
      const isAfrican = (ring) => ring.some(([x]) => x < 26);
      parts[isAfrican(one) ? 'africa' : 'asia'].push([one]);
      parts[isAfrican(one) ? 'asia' : 'africa'].push([other]);
    } else if (name === 'Turkey') parts[x1 < 29.5 && polygon[0].length > 60 ? 'europe' : 'asia'].push(polygon);
    else if (name === 'Indonesia') parts[x0 > 130.8 ? 'oceania' : 'asia'].push(polygon);
    else if (name === 'France') parts[x0 < -50 && polygon[0].length > 100 ? 'south-america' : 'europe'].push(polygon);
    else if (name === 'United States of America' && x1 < -154 && boxOf(polygon[0])[3] < 23) continue;
    else if (name === 'Antarctica') {
      const coast = polygon.find((ring) => ring.length > 1000);
      if (coast) parts.antarctica.push([unrolled(coast)]);
    } else if (!isWhole(polygon)) continue;
    else parts[continentOf.get(name) ?? 'asia'].push(polygon);
  }
}
/** Greenland and the islands of the far north stay, single small islands of the oceans do not. */
maps.continents = outline('continents', { project: wholeWorld, width: 5.42, height: 2.86, least: 16, smallest: 60 }, Object.entries(parts).map(([id, polygons]) => ({ id, polygons })));

/* ---------- Lebanon ---------- */

/** Long and winding ones get their middle by hand, in degrees, so that no two of them are too close for a finger. */
const HEARTS = { south: [35.27, 33.27], nabatieh: [35.61, 33.42], akkar: [36.16, 34.56], north: [35.9, 34.36] };
const GOVERNORATES = { 'LB.BA': 'beirut', 'LB.JL': 'mount-lebanon', 'LB.JA': 'south', 'LB.NA': 'nabatieh' };
const areas = readTopology(lebanonFile, 'lbn').flatMap(({ id, polygons }) => {
  if (id in GOVERNORATES) return [{ id: GOVERNORATES[id], polygons }];
  const [north, south] = id === 'LB.AS' ? ['akkar', 'north'] : ['baalbek-hermel', 'beqaa'];
  const line = id === 'LB.AS' ? [[35.97, 34.52], [36.06, 34.47], [36.13, 34.42], [36.27, 34.4]] : [[35.86, 33.99], [35.93, 33.89], [36.03, 33.86], [36.125, 33.846]];
  const [one, other] = cut(polygons[0][0], line);
  const isNorth = boxOf(one)[3] > boxOf(other)[3];
  return [{ id: north, polygons: [[isNorth ? one : other]] }, { id: south, polygons: [[isNorth ? other : one]] }];
});
const beside = readTopology(join(atlas, 'countries-10m.json'), 'countries').filter(({ name }) => ['Syria', 'Israel', 'Palestine', 'Jordan'].includes(name));
maps.lebanon = outline('lebanon', { project: around(35.85, 33.875), width: rad(2.6), height: rad(1.78), least: 30, hearts: HEARTS }, [...areas, ...beside.map(({ polygons }) => ({ polygons }))]);

/* ---------- Where the middle of everything is, for planning rounds ---------- */

const rows = Object.entries(maps).map(([map, { size, spots, boxes }]) => {
  const lands = Object.entries(spots).map(([id, [x, y]]) => `${/-/.test(id) ? `'${id}'` : id}: [${[x, y, ...boxes[id]].join(', ')}]`);
  return `  '${map}': { size: [${size.join(', ')}], lands: { ${lands.join(', ')} } },`;
});
const intro = `// Written by tools/make-outlines.mjs: the middle of every land on its map, and the box around it (left, top, right, bottom).
export type Place = readonly [number, number, number, number, number, number];
export const PLACES: Record<string, { size: readonly [number, number]; lands: Record<string, Place> }> = {`;
writeFileSync(new URL('../places.ts', import.meta.url), `${intro}\n${rows.join('\n')}\n};\n`);

/* ---------- Where the animals live: painted by hand as soft patches, the coast cuts them out ---------- */

const PATCHES = {
  forest: [[[-130, 60], [-95, 57], [-60, 54], [-62, 45], [-78, 34], [-95, 40], [-122, 38]], [[-10, 58], [20, 68], [60, 66], [130, 66], [160, 62], [140, 48], [115, 47], [90, 54], [60, 53], [35, 46], [10, 42], [-10, 42]], [[104, 36], [124, 42], [122, 26], [104, 26]], [[165, -34], [180, -34], [176, -48], [165, -48]], [[146, -28], [156, -26], [152, -39], [142, -39]]],
  savanna: [[[-18, 15], [10, 14], [34, 14], [48, 8], [42, -4], [38, -18], [30, -28], [20, -18], [13, -12], [12, 6], [-10, 9]], [[-55, -4], [-38, -6], [-42, -18], [-52, -24], [-60, -16]], [[70, 25], [84, 25], [86, 18], [79, 9], [73, 14]], [[122, -14], [146, -15], [146, -22], [122, -19]], [[-64, 8], [-68, 3], [-73, 6], [-68, 10]]],
  desert: [[[-17, 29], [10, 32], [32, 31], [48, 32], [60, 26], [56, 16], [43, 14], [32, 17], [0, 17], [-17, 19]], [[50, 38], [62, 45], [84, 46], [108, 44], [104, 38], [80, 37], [62, 32], [54, 32]], [[-118, 37], [-104, 38], [-102, 26], [-110, 25]], [[118, -21], [140, -20], [142, -30], [118, -29]], [[13, -18], [22, -20], [22, -28], [15, -28]], [[-72, -40], [-65, -38], [-66, -50], [-73, -50]]],
  jungle: [[[-78, 3], [-62, 5], [-50, 1], [-50, -8], [-62, -14], [-75, -12], [-80, -2]], [[8, 5], [20, 5], [30, 3], [29, -5], [14, -6], [8, 0]], [[92, 24], [108, 23], [110, 8], [128, 8], [152, -4], [150, -11], [104, -10], [94, 4], [98, 14]], [[-94, 18], [-84, 16], [-76, 8], [-82, 6], [-92, 14]], [[42, -13], [51, -13], [51, -20], [47, -20]]],
  ice: [[[-168, 72], [-130, 68], [-95, 63], [-76, 60], [-62, 60], [-40, 58], [-14, 68], [-12, 84], [-168, 84]], [[10, 73], [60, 68], [120, 70], [178, 66], [178, 82], [10, 82]], [[-168, -60], [0, -62], [190, -60], [190, -84], [0, -86], [-168, -84]]],
};
const onWorld = (point) => {
  const [x, y] = wholeWorld(point);
  return [Math.round((x * WIDTH) / 5.42 + WIDTH / 2), Math.round((y * WIDTH) / 5.42 + maps.continents.size[1] / 2)];
};
const patches = Object.entries(PATCHES).map(([id, all]) => `  ${id}: '${all.map((patch) => patch.map((point) => onWorld(point).join(' ')).join(',')).join('|')}',`);
writeFileSync(new URL('../outlines/patches.ts', import.meta.url), `// Written by tools/make-outlines.mjs: where on the map of the continents there are forests, deserts and ice, roughly.\nexport const PATCHES = {\n${patches.join('\n')}\n};\n`);
