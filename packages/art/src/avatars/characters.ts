/**
 * The twelve characters a child can be. Every portrait is drawn around one point, the
 * middle between the eyes: x runs from -256 to 256, the top of the skull is at -146 and
 * the chin at 138. Because all heads share these measures, one hat fits everybody.
 */
import { INK, RAMPS, roundRect, type Art, type Ramp } from '../kit.ts';
import type { AvatarAccessory, AvatarId } from './index.ts';
import { BOTH, cast, coat, crease, far, flip, fluff, follow, form, laugh, limb, locks, mark, outline, oval, snout, twin, type Joint } from './shapes.ts';
import { SHELL } from './wear.ts';

export type Wears = AvatarAccessory | null;

export interface Character {
  /** Everything that shows against the disc. The soft light around the character follows these outlines. */
  shape: string[];
  /** The colour one sees most of. */
  skin: string;
  /** The head without its ears, where things to wear throw their shadow, and the colour of that shadow. */
  skull: string;
  dusk: string;
  /** What reaches out from behind the body: wings and tentacles. A space suit leaves it free. */
  arms?(a: Art): void;
  armShape?: string[];
  /** Chest and shoulders. */
  body(a: Art): void;
  /** What grows behind the head: ears, horns, a mane. */
  back?(a: Art): void;
  /** The head with its face. */
  head(a: Art): void;
  /** Nose or beak, in front of the glasses. */
  nose?(a: Art): void;
  /** Hair that falls into the face. */
  front?(a: Art): void;
  /** One horn in the middle, which goes through every hat. */
  horn?(a: Art): void;
  /** What shows outside a space helmet: covers for the ears, or horns. */
  outside?: { shape: string[]; draw(a: Art): void };
}

/** Covers for ears on a space helmet, each with a coloured panel. */
const covers = (ear: string, panel: string) => ({
  shape: BOTH.map((m) => m(ear)),
  draw: (a: Art) => BOTH.forEach((m) => form(a, m(ear), SHELL, 7, () => mark(a, m(panel), RAMPS.orange.base))),
});
const roundCovers = (x: number, y: number, r: number) => covers(oval(-x, y, r, r), oval(-x, y, r * 0.55, r * 0.55));

/** Blush for green, blue and purple skin, where see-through coral would turn brown or grey. */
const blush = (a: Art, x: number, y: number, r = 25, color = '#FF9FAE', opacity = 0.9) => {
  for (const side of [-1, 1]) a.dot(side * x, y, r, r * 0.68, color, opacity);
};
const eyes = (a: Art, y = 0, gap = 150, r = 25) => a.eyes(0, y, gap, r);

/** Chest and shoulders of most characters. */
export const SHOULDERS = twin([[0, 84], [80, 104], [136, 156], [170, 226], [176, 290], [0, 310]]);
const hat = (wears: Wears) => wears?.startsWith('hat-') ?? false;

export const CHARACTERS: Record<AvatarId, (wears: Wears) => Character> = {
  fox: () => {
    const fur: Ramp = { light: '#FFB27A', base: '#F26B32', deep: '#CC4726', shade: '#922F2C' };
    const dark: Ramp = { light: '#8F6470', base: '#5F384C', deep: '#42243A', shade: '#2C172B' };
    const pale = RAMPS.cream;
    const ear = outline([[-146, -56, 0.6], [-160, -146], [-130, -220, 0.22], [-78, -184], [-26, -112, 0.6]]);
    const inner = outline([[-124, -84, 0.6], [-133, -142], [-119, -181, 0.3], [-86, -156], [-54, -112, 0.6]]);
    const head = twin([[0, -148], [86, -127], [138, -52], [186, 44, 0.25], [124, 92], [56, 126], [0, 141]]);
    return {
      shape: [head, ear, flip(ear), SHOULDERS],
      skin: fur.base,
      skull: head,
      dusk: fur.shade,
      body: (a) =>
        form(a, SHOULDERS, fur, 12, () => {
          const bib = outline([[-96, 90], [96, 90], [112, 150], [104, 196, 0.2], [84, 184, 0.2], [70, 226, 0.2], [44, 206, 0.2], [22, 252, 0.2], [-4, 214, 0.2], [-34, 246, 0.2], [-52, 204, 0.2], [-80, 222, 0.2], [-88, 180, 0.2], [-108, 190, 0.2], [-112, 146]]);
          coat(a, SHOULDERS, bib, pale, 12);
          cast(a, head, '#A8432C', { opacity: 0.32 });
        }),
      back: (a) => {
        for (const m of BOTH)
          form(a, m(ear), fur, 8, () => {
            coat(a, m(ear), m(outline([[-190, -260, 0], [-40, -260, 0], [-74, -170, 0.4], [-116, -184], [-180, -146, 0.4]])), dark, 8);
            mark(a, m(inner), '#FFD9CE');
          });
      },
      head: (a) => {
        form(a, head, fur, 14, () => coat(a, head, twin([[0, 88, 0], [17, 56], [46, 28], [92, 24], [142, 46], [210, 20, 0], [180, 130, 0], [0, 180]]), pale, 14));
        a.shine(-84, -88, 27, 12, -38, 0.6);
        eyes(a);
        a.cheeks(0, 54, 214, 25);
        form(a, twin([[0, 60], [27, 65], [28, 82], [9, 98], [0, 99]]), 'ink', 4);
        a.shine(-9, 70, 9, 4.5, -12, 0.8);
        a.line('M0 99C-3 116 -21 119 -31 107M0 99C3 116 21 119 31 107', INK, 7);
      },
      outside: covers(ear, inner),
    };
  },

  cat: (wears) => {
    const white: Ramp = { light: '#FFFFFF', base: '#FFF7EC', deep: '#EFD5BC', shade: '#B98A74' };
    const ginger: Ramp = { light: '#FFC98F', base: '#FF9A45', deep: '#E8702A', shade: '#B0441A' };
    const coal: Ramp = { light: '#9A92C2', base: '#625B8F', deep: '#4A4374', shade: '#302B54' };
    const ear = outline([[-152, -36, 0.5], [-162, -132], [-134, -204, 0.5], [-80, -176], [-18, -112, 0.6]]);
    const inner = outline([[-126, -76, 0.5], [-133, -134], [-119, -168, 0.4], [-86, -148], [-50, -108, 0.6]]);
    const head = twin([[0, -142], [94, -124], [160, -44], [172, 32], [134, 100], [66, 132], [0, 138]]);
    return {
      shape: [head, ear, flip(ear), SHOULDERS],
      skin: white.base,
      skull: head,
      dusk: white.shade,
      body: (a) => {
        form(a, SHOULDERS, white, 12, () => {
          coat(a, SHOULDERS, outline([[60, 90], [200, 90], [200, 300], [120, 300], [128, 220], [92, 170]]), ginger, 12);
          cast(a, head, '#A5745C', { opacity: 0.36 });
        });
        if (wears === 'scarf-rainbow' || wears === 'hat-astronaut') return;
        a.tube('M-112 122C-70 176 70 176 112 122', 26, 'blue');
        a.ball(0, 180, 25, 25, 'yellow', { inside: () => a.line('M-17 186L17 186M0 187L0 198', RAMPS.yellow.shade, 6) });
      },
      back: (a) => {
        form(a, ear, ginger, 8, () => mark(a, inner, '#FFB9C6'));
        form(a, flip(ear), coal, 8, () => mark(a, flip(inner), '#F9A8B8'));
      },
      head: (a) => {
        form(a, head, white, 14, () => {
          coat(a, head, outline([[-210, -190], [-40, -190], [-24, -140], [-36, -88], [-24, -34], [-38, 22], [-84, 46], [-124, 34], [-158, 44], [-210, 30]]), ginger, 14);
          coat(a, head, outline([[210, -190], [34, -190], [40, -128], [70, -84], [112, -66], [150, -28], [210, -30]]), coal, 14);
          a.line('M-150 -62C-138 -58 -128 -58 -118 -62M-166 -28C-152 -24 -142 -24 -132 -28', ginger.deep, 11, 0.8);
        });
        a.shine(-92, -86, 30, 13, -38, 0.6);
        eyes(a);
        a.cheeks(0, 56, 236, 26);
        a.line('M-118 78L-178 68M-114 94L-172 102M118 78L178 68M114 94L172 102', '#8E6A78', 5, 0.55);
        snout(a, 0, 58, 46, '#F0657F');
      },
      outside: covers(ear, inner),
    };
  },

  bear: (wears) => {
    const fur: Ramp = { light: '#E3AC79', base: '#B06F43', deep: '#844C35', shade: '#57312B' };
    const pale: Ramp = { light: '#FFEFD6', base: '#F5D3A6', deep: '#E2B27F', shade: '#A87450' };
    const [ex, ey] = hat(wears) ? [-134, -124] : [-122, -112];
    const ear = oval(ex, ey, 52, 52);
    const tuft = [limb([[-6, -132, 18], [-18, -160, 14], [-40, -172, 3]]), limb([[14, -132, 18], [18, -164, 14], [6, -190, 3]])];
    const head = twin([[0, -148], [98, -126], [160, -20], [152, 72], [84, 126], [0, 138]]);
    return {
      shape: [head, ear, flip(ear), SHOULDERS, ...(hat(wears) ? [] : tuft)],
      skin: fur.base,
      skull: head,
      dusk: fur.shade,
      body: (a) =>
        form(a, SHOULDERS, fur, 12, () => {
          coat(a, SHOULDERS, oval(0, 262, 96, 92), pale, 12);
          cast(a, head, fur.shade, { opacity: 0.45 });
        }),
      back: (a) => {
        for (const m of BOTH) form(a, m(ear), fur, 8, () => mark(a, m(oval(ex + 6, ey + 10, 30, 30)), pale.deep));
        if (!hat(wears)) for (const lock of tuft) form(a, lock, fur, 6);
      },
      head: (a) => {
        form(a, head, fur, 14);
        form(a, oval(0, 76, 82, 54), pale, 7);
        a.shine(-90, -78, 28, 12, -38, 0.6);
        eyes(a);
        a.cheeks(0, 48, 240, 25);
        a.line('M0 60V88', INK, 7);
        laugh(a, 0, 84, 62, 34);
      },
      nose: (a) => {
        form(a, twin([[0, 24], [34, 31], [39, 48], [12, 70], [0, 72]]), 'ink', 5);
        a.shine(-12, 38, 11, 5, -12, 0.8);
      },
      outside: roundCovers(146, -146, 46),
    };
  },

  rabbit: (wears) => {
    const fur: Ramp = { light: '#FFFFFF', base: '#F1ECFD', deep: '#C9BBE8', shade: '#8F7EC4' };
    const lop = hat(wears);
    const up = outline([[-98, -96, 0.6], [-122, -164], [-106, -222], [-78, -238], [-50, -216], [-34, -156], [-32, -104, 0.6]]);
    const upInner = outline([[-82, -110, 0.6], [-99, -164], [-90, -204], [-76, -217], [-62, -202], [-50, -156], [-48, -112, 0.6]]);
    const stem = outline([[32, -104, 0.6], [38, -168], [70, -218, 0.6], [104, -212, 0.6], [112, -160], [98, -96, 0.6]]);
    const flap = outline([[58, -206, 0.5], [96, -228], [150, -200], [186, -146], [190, -104], [164, -98], [128, -128], [92, -164]]);
    const hang = limb([[-88, -104, 26], [-150, -100, 33], [-190, -40, 37], [-190, 30, 34], [-176, 62, 22]]);
    const hangInner = limb([[-150, -78, 10], [-184, -34, 20], [-186, 24, 19], [-178, 46, 11]]);
    const head = twin([[0, -140], [90, -120], [148, -36], [162, 44], [118, 110], [54, 134], [0, 139]]);
    return {
      shape: [head, SHOULDERS, ...(lop ? [hang, flip(hang)] : [up, stem, flap])],
      skin: fur.base,
      skull: head,
      dusk: fur.shade,
      body: (a) =>
        form(a, SHOULDERS, fur, 12, () => cast(a, head, fur.shade, { opacity: 0.4 })),
      back: (a) => {
        if (lop) {
          for (const m of BOTH) form(a, m(hang), fur, 9, () => mark(a, m(hangInner), '#FFB3CD', 0.85));
          return;
        }
        form(a, up, fur, 8, () => a.flat(upInner, '#FF9FC0', 0.9));
        form(a, stem, far(fur, 0.35), 8, () => a.flat(outline([[48, -112, 0.6], [54, -160], [76, -196], [98, -160], [84, -110, 0.6]]), '#F58FB4', 0.9));
        form(a, flap, fur, 9);
      },
      head: (a) => {
        form(a, head, fur, 14);
        a.shine(-88, -82, 28, 13, -36, 0.9);
        eyes(a);
        a.cheeks(0, 54, 232, 26, 0.4);
        snout(a, 0, 54, 44, '#FF7FA8', { curl: 1.12, open: 34, inside: (top) => a.flat(roundRect(-17, top, 16, 31, 6) + roundRect(1, top, 16, 31, 6), '#FFFFFF') });
      },
      outside: covers(limb([[-78, -150, 30], [-96, -210, 32], [-104, -262, 24]]), limb([[-92, -196, 17], [-98, -224, 18], [-103, -252, 12]])),
    };
  },

  owl: (wears) => {
    const plume: Ramp = { light: '#D9A98A', base: '#9A6656', deep: '#74454C', shade: '#4F2C41' };
    const sandy: Ramp = { light: '#F2D2B0', base: '#CE9C78', deep: '#A8735C', shade: '#744A48' };
    const pale = RAMPS.cream;
    const head = twin([[0, -128], [66, -138], [122, -178], [156, -201, 0.2], [170, -128], [178, -20], [162, 76], [96, 130], [0, 142]]);
    const body = twin([[0, 70], [128, 90], [178, 160], [186, 300], [0, 310]]);
    const discs = oval(-78, 6, 90, 88) + oval(78, 6, 90, 88);
    return {
      shape: [head, body],
      skin: plume.base,
      skull: head,
      dusk: plume.shade,
      body: (a) =>
        form(a, body, plume, 12, () => {
          coat(a, body, oval(0, 250, 104, 116), pale, 12);
          for (const [x, y] of [[-64, 176], [0, 176], [64, 176], [-32, 208], [32, 208]] as const) a.flat(`M${x - 16} ${y}Q${x} ${y - 5} ${x + 16} ${y}Q${x + 12} ${y + 18} ${x} ${y + 21}Q${x - 12} ${y + 18} ${x - 16} ${y}Z`, sandy.base, 0.75);
          if (wears !== 'scarf-rainbow') cast(a, head, plume.shade, { opacity: 0.4 });
        }),
      head: (a) => {
        form(a, head, plume, 14, () => {
          cast(a, discs, plume.shade, { dx: 4, dy: 12, opacity: 0.4 });
          a.line('M-96 -128Q-86 -118 -76 -128M-60 -116Q-50 -106 -40 -116M96 -128Q86 -118 76 -128M60 -116Q50 -106 40 -116', plume.deep, 7, 0.7);
        });
        form(a, discs, sandy, 9);
        for (const x of [-78, 78]) form(a, oval(x, 7, 74, 73), pale, 9, () => a.dot(x + Math.sign(x) * 36, 54, 21, 14, '#FF6B6B', 0.35));
        a.shine(-124, -122, 22, 9, -48, 0.4);
        eyes(a, 2, 150, 29);
      },
      nose: (a) => {
        form(a, twin([[0, 18], [29, 28], [27, 58], [0, 90, 0.5]]), 'orange', 6);
        a.shine(-10, 38, 6, 11, 18, 0.6);
      },
      outside: covers(outline([[-84, -150], [-122, -190], [-172, -222, 0.2], [-188, -150], [-176, -84]]), outline([[-122, -166], [-140, -186], [-164, -202, 0.2], [-172, -156], [-166, -128]])),
    };
  },

  frog: (wears) => {
    const skin = RAMPS.leaf;
    const lime: Ramp = { light: '#F4FBC2', base: '#D3EC7E', deep: '#A6CF55', shade: '#6E9F3C' };
    const bulge = oval(-88, -74, 62, 61);
    const head = twin([[0, -84], [78, -72], [158, -24], [198, 42], [160, 106], [84, 136], [0, 142]]);
    return {
      shape: [head, bulge, flip(bulge), SHOULDERS],
      skin: skin.base,
      skull: head,
      dusk: skin.shade,
      body: (a) =>
        form(a, SHOULDERS, skin, 12, () => {
          coat(a, SHOULDERS, oval(0, 240, 92, 110), lime, 12);
          cast(a, head, skin.shade, { opacity: 0.42 });
        }),
      back: (a) => {
        // A wide hat rests on the eyes. The skin below it lies in its shade.
        if (wears === 'hat-explorer' || wears === 'hat-wizard') a.flat('M-60 -112H60V-60H-60Z', skin.shade);
        for (const m of BOTH) form(a, m(bulge), skin, 9);
      },
      head: (a) => {
        form(a, head, skin, 14, () => {
          for (const [x, y, r] of [[0, -50, 14], [32, -34, 9], [-30, -30, 8]] as const) a.dot(x, y, r * 1.3, r, skin.deep, 0.5);
        });
        a.shine(-158, -8, 25, 11, -44, 0.55);
        eyes(a, -70, 176, 30);
        blush(a, 148, 42, 28, '#FF9A98', 0.88);
        a.line('M-110 24C-88 102 88 102 110 24', INK, 11);
        a.dot(-16, 2, 6.5, 5.5, skin.shade);
        a.dot(16, 2, 6.5, 5.5, skin.shade);
      },
    };
  },

  lion: (wears) => {
    const fur: Ramp = { light: '#FFE9A8', base: '#FBC24C', deep: '#E8902E', shade: '#B4601F' };
    const mane: Ramp = { light: '#E88A50', base: '#C4562B', deep: '#96392D', shade: '#6B2530' };
    const inner: Ramp = { light: '#FFB878', base: '#EE8238', deep: '#CC5F2C', shade: '#96392D' };
    /** Under a hat the hair on top lies flat. */
    const flat = hat(wears) || wears === 'headphones-star';
    const reach = (angle: number) => 1 + 0.03 * Math.max(0, Math.sin(angle)) - (flat ? 0.24 * Math.max(0, -Math.sin(angle)) ** 2 : 0);
    const crown = locks(0, -4, 218, 210, 14, 0.15, { lean: 0.03, reach });
    const ring = locks(0, 2, 178, 174, 14, 0.13, { lean: 0.03, reach });
    const ear = oval(-130, -128, 46, 46);
    const face = twin([[0, -118], [84, -100], [132, -24], [124, 52], [74, 114], [0, 134]]);
    return {
      shape: [crown, SHOULDERS],
      skin: mane.base,
      skull: ring,
      dusk: mane.shade,
      body: (a) => form(a, SHOULDERS, fur, 12),
      back: (a) => {
        form(a, crown, mane, 13);
        for (const m of BOTH) form(a, m(ear), fur, 8, () => mark(a, m(oval(-123, -116, 27, 27)), '#F08A52', 0.8));
      },
      head: (a) => {
        form(a, ring, inner, 10, () => cast(a, face, mane.base, { dx: 4, dy: 12, opacity: 0.45 }));
        form(a, face, fur, 13, () => coat(a, face, twin([[0, 34], [40, 22], [86, 54], [80, 104], [38, 140], [0, 144]]), 'cream', 13));
        a.shine(-74, -68, 27, 12, -38, 0.7);
        eyes(a);
        a.cheeks(0, 48, 212, 25);
        snout(a, 0, 50, 54, '#B23F55', { open: 30 });
      },
      outside: roundCovers(150, -142, 44),
    };
  },

  penguin: (wears) => {
    const back: Ramp = { light: '#8093E0', base: '#38489A', deep: '#273374', shade: '#1A2250' };
    const white = RAMPS.snow;
    const gold: Ramp = { light: '#FFE9A8', base: '#FFC83D', deep: '#F59A2A', shade: '#C9620F' };
    const head = twin([[0, -150], [94, -128], [156, -40], [164, 44], [130, 110], [62, 138], [0, 144]]);
    const body = twin([[0, 70], [110, 96], [158, 160], [178, 300], [0, 310]]);
    const wing = outline([[-118, 122], [-170, 150], [-214, 214], [-230, 260], [-150, 280], [-120, 200]]);
    const tuft = [limb([[-2, -134, 15], [-10, -166, 11], [-34, -186, 0]]), limb([[10, -134, 15], [18, -170, 11], [8, -202, 0]]), limb([[22, -132, 13], [38, -156, 9], [58, -164, 0]])];
    return {
      shape: [head, body, wing, flip(wing), ...(hat(wears) ? [] : tuft)],
      skin: back.base,
      skull: head,
      dusk: back.shade,
      arms: (a) => BOTH.forEach((m) => form(a, m(wing), back, 8)),
      armShape: BOTH.map((m) => m(wing)),
      body: (a) =>
        form(a, body, back, 12, () => {
          coat(a, body, twin([[0, 60], [90, 100], [116, 190], [100, 300], [0, 310]]), white, 12);
          cast(a, head, '#7D8BC4', { opacity: 0.45 });
        }),
      back: (a) => {
        if (!hat(wears)) for (const feather of tuft) form(a, feather, back, 5);
      },
      head: (a) => {
        form(a, head, back, 14, () => {
          coat(a, head, twin([[0, -42, 0.3], [62, -78], [122, -32], [120, 40], [88, 92], [0, 118]]), white, 14);
          for (const m of BOTH) coat(a, head, m(limb([[-138, 40, 0], [-130, 78, 20], [-94, 118, 20], [-60, 146, 8]])), gold, 14);
        });
        a.shine(-88, -90, 28, 12, -36, 0.6);
        eyes(a);
        a.cheeks(0, 46, 204, 24);
      },
      nose: (a) => {
        form(a, twin([[0, 22], [37, 38], [43, 56, 0.6], [18, 82], [0, 90]]), 'orange', 6);
        a.line('M-36 54Q0 72 36 54', RAMPS.orange.shade, 6);
        a.shine(-12, 37, 11, 4.5, -14, 0.6);
      },
    };
  },

  koala: () => {
    const fur: Ramp = { light: '#DDE5F7', base: '#A4B0CF', deep: '#7884AE', shade: '#535C86' };
    const pale: Ramp = { light: '#FFFFFF', base: '#EEF1FB', deep: '#CBD3EA', shade: '#97A3CB' };
    const ears = [fluff(-156, -76, 66, 64, 9, 20), fluff(156, -76, 66, 64, 9, 160)];
    const inner = [fluff(-150, -68, 41, 39, 8, 10), fluff(150, -68, 41, 39, 8, 170)];
    const head = twin([[0, -142], [104, -118], [158, -28], [148, 70], [86, 126], [0, 138]]);
    return {
      shape: [head, ...ears, SHOULDERS],
      skin: fur.base,
      skull: head,
      dusk: fur.shade,
      body: (a) =>
        form(a, SHOULDERS, fur, 12, () => {
          coat(a, SHOULDERS, fluff(0, 262, 92, 104, 13), pale, 12);
          cast(a, head, fur.shade, { opacity: 0.42 });
        }),
      back: (a) => ears.forEach((ear, i) => form(a, ear, fur, 10, () => a.flat(inner[i], '#FFE3EC'))),
      head: (a) => {
        form(a, head, fur, 14);
        form(a, twin([[0, 48], [54, 62], [78, 98], [44, 126], [0, 130]]), pale, 7);
        a.shine(-90, -80, 28, 12, -38, 0.7);
        eyes(a);
        blush(a, 116, 50, 25);
        a.smile(0, 102, 42);
      },
      nose: (a) => {
        form(a, twin([[0, 2], [31, 17], [39, 58], [24, 90], [0, 96]]), { light: '#7C82B8', base: '#3F4478', deep: '#2B2F5C', shade: '#1C2044' }, 7);
        a.shine(-12, 28, 7, 15, 14, 0.7);
      },
      outside: roundCovers(172, -112, 60),
    };
  },

  dragon: (wears) => {
    const skin: Ramp = { light: '#8FF0DD', base: '#1FBFA8', deep: '#0F8F8A', shade: '#0B6470' };
    const mint: Ramp = { light: '#E8FFF6', base: '#B4F3E2', deep: '#6FD3C4', shade: '#2F9E98' };
    const pale: Ramp = { light: '#FFFCE6', base: '#FFEEB4', deep: '#F4C777', shade: '#CF9550' };
    const horn: Ramp = { light: '#FFF6DC', base: '#FFE0A0', deep: '#EDAF5C', shade: '#C07F3F' };
    const fin: Ramp = { light: '#FFC48A', base: '#FF8A4C', deep: '#E45C3A', shade: '#A8383E' };
    const head = twin([[0, -140], [88, -122], [140, -48], [142, 14], [158, 66], [122, 122], [58, 142], [0, 146]]);
    const wing = outline([[-90, 160, 0.4], [-140, 104, 0.5], [-198, 92, 0.15], [-206, 134, 0.4], [-190, 168, 0.15], [-168, 190, 0.4], [-150, 224, 0.15], [-110, 230, 0.4]]);
    const ear = outline([[-122, -58, 0.4], [-166, -92], [-214, -104, 0.15], [-196, -68, 0.4], [-210, -36, 0.15], [-184, -14, 0.4], [-180, 14, 0.15], [-134, 14, 0.4]]);
    // Under a hat the horns stand further apart, so that they still show.
    const spike = hat(wears) ? limb([[-88, -100, 25], [-134, -150, 20], [-142, -204, 4]]) : limb([[-64, -110, 25], [-90, -166, 20], [-88, -220, 4]]);
    const rings = hat(wears) ? 'M-122 -116L-90 -146M-142 -142L-102 -166M-150 -170L-116 -182' : 'M-100 -132L-54 -146M-112 -158L-62 -172M-112 -184L-70 -194';
    const horns = (a: Art) => BOTH.forEach((m) => form(a, m(spike), horn, 7, () => crease(a, m(rings), '#DCAB6B', 5)));
    const crest = twin([[0, -206, 0.2], [24, -166], [30, -126], [0, -110]]);
    return {
      shape: [head, ...BOTH.flatMap((m) => [m(ear), m(spike), m(wing)]), SHOULDERS, ...(hat(wears) ? [] : [crest])],
      skin: skin.base,
      skull: head,
      dusk: skin.shade,
      arms: (a) => BOTH.forEach((m) => form(a, m(wing), far(skin, 0.7), 6)),
      armShape: BOTH.map((m) => m(wing)),
      body: (a) =>
        form(a, SHOULDERS, skin, 12, () => {
          coat(a, SHOULDERS, twin([[0, 90], [84, 110], [96, 200], [80, 300], [0, 310]]), pale, 12);
          if (wears !== 'scarf-rainbow') a.line('M-88 180Q0 200 88 180M-90 214Q0 234 90 214', '#E7C282', 6);
          cast(a, head, skin.shade, { opacity: 0.4 });
        }),
      back: (a) => {
        const bones = 'M-130 -40C-156 -64 -184 -86 -214 -104M-136 -26C-160 -34 -184 -38 -210 -36M-136 -10C-152 -4 -168 4 -180 14';
        for (const m of BOTH) form(a, m(ear), fin, 7, () => crease(a, m(bones), '#EF6E41', 6));
        horns(a);
        if (!hat(wears)) form(a, crest, fin, 6);
      },
      head: (a) => {
        form(a, head, skin, 14, () => {
          if (!hat(wears)) for (const [x, y, r] of [[-20, -96, 9], [14, -106, 11], [30, -80, 7]] as const) a.dot(x, y, r * 1.3, r, skin.deep, 0.45);
        });
        form(a, twin([[0, 34], [70, 38], [124, 74], [102, 122], [50, 138], [0, 141]]), mint, 9);
        a.shine(-86, -78, 28, 12, -38, 0.7);
        eyes(a);
        blush(a, 122, 44, 22);
        for (const x of [-32, 32]) a.dot(x, 60, 9, 6.5, mint.shade);
        a.flat('M-64 88L-42 97L-56 121ZM64 88L42 97L56 121Z', '#FFFFFF');
        a.line('M-76 82C-52 118 52 118 76 82', INK, 8);
      },
      outside: { shape: BOTH.map((m) => m(spike)), draw: horns },
    };
  },

  unicorn: (wears) => {
    const white: Ramp = { light: '#FFFFFF', base: '#F9F5FF', deep: '#D6C9F0', shade: '#9C8ACF' };
    const rose: Ramp = { light: '#FFF1F6', base: '#FFD3E3', deep: '#F0A2C2', shade: '#C56F98' };
    const gold: Ramp = { light: '#FFF0B8', base: '#FFC93C', deep: '#F2952A', shade: '#C9620F' };
    const { pink, purple } = RAMPS;
    const head = twin([[0, -140], [86, -122], [132, -48], [126, 30], [108, 92], [64, 134], [0, 146]]);
    const ear = outline([[-66, -112, 0.6], [-80, -176], [-112, -216, 0.35], [-140, -160], [-128, -84, 0.6]]);
    const inner = outline([[-82, -118, 0.6], [-92, -168], [-111, -192, 0.35], [-126, -154], [-116, -98, 0.6]]);
    const horn = twin([[0, -250, 0.4], [12, -196, 0.6], [26, -118, 0.7], [0, -104]]);
    const mane: [Joint[], Ramp][] = [
      [[[-70, -110, 18], [-140, -70, 30], [-166, 10, 30], [-160, 86, 22], [-184, 134, 0]], purple],
      [[[56, -126, 22], [142, -122, 38], [190, -44, 36], [188, 50, 32], [178, 110, 22], [200, 156, 0]], purple],
      [[[70, -110, 20], [132, -70, 38], [158, 10, 42], [150, 100, 38], [134, 170, 26], [150, 214, 0]], pink],
    ];
    const fringe: [Joint[], Ramp][] = [
      [[[6, -136, 10], [48, -128, 26], [92, -96, 22], [118, -50, 0]], purple],
      [[[14, -138, 12], [-30, -128, 28], [-82, -98, 26], [-112, -56, 12], [-120, -28, 0]], pink],
    ];
    return {
      shape: [head, ear, flip(ear), ...(hat(wears) ? [] : [horn]), ...mane.map(([spine]) => limb(spine)), SHOULDERS],
      skin: white.base,
      skull: head,
      dusk: white.shade,
      body: (a) => form(a, SHOULDERS, white, 12, () => cast(a, head, white.shade, { opacity: 0.4 })),
      back: (a) => {
        for (const [spine, paint] of mane) form(a, limb(spine), paint, 9);
        for (const m of BOTH) form(a, m(ear), white, 7, () => mark(a, m(inner), '#FFC2D6'));
      },
      head: (a) => {
        form(a, head, white, 14);
        form(a, twin([[0, 52], [62, 58], [102, 96], [70, 136], [0, 147]]), rose, 9);
        eyes(a);
        a.cheeks(0, 44, 206, 23, 0.4);
        a.dot(-34, 84, 8, 7, '#D77FA6', 1, -18);
        a.dot(34, 84, 8, 7, '#D77FA6', 1, 18);
        a.smile(0, 104, 50);
      },
      front: (a) => {
        if (!hat(wears)) for (const [spine, paint] of fringe) form(a, limb(spine), paint, 7);
      },
      horn: (a) => form(a, horn, gold, 7, () => a.line('M-30 -126L30 -146M-28 -154L26 -174M-24 -182L22 -200M-18 -208L18 -222', gold.shade, 6, 0.55)),
      outside: covers(ear, inner),
    };
  },

  octopus: () => {
    const skin: Ramp = { light: '#DCC9FF', base: '#9B6BF2', deep: '#7443D6', shade: '#4F2AA0' };
    const head = twin([[0, -164], [110, -134], [166, -34], [148, 62], [104, 124], [0, 144]]);
    const raised: Joint[] = [[-70, 160, 40], [-140, 192, 34], [-196, 150, 25], [-206, 92, 18], [-180, 66, 13], [-162, 88, 9]];
    const middle: Joint[] = [[-60, 120, 46], [-104, 190, 42], [-146, 276, 34]];
    const front: Joint[] = [[-34, 120, 48], [-42, 196, 46], [-62, 290, 40]];
    const arm = (a: Art, spine: Joint[], paint: Ramp, [from, to, count]: [number, number, number]) =>
      BOTH.forEach((m, right) =>
        form(a, m(limb(spine)), paint, 8, () => {
          for (let i = 0; i < count; i++) {
            const { x, y, dx, dy, half } = follow(spine, from + ((to - from) * i) / (count - 1));
            a.dot((right ? -1 : 1) * (x - dy * half * 0.5), y + dx * half * 0.5, half * 0.32, half * 0.32, '#FFC2DC', 0.95);
          }
        }),
      );
    return {
      shape: [head, ...BOTH.flatMap((m) => [raised, middle, front].map((spine) => m(limb(spine))))],
      skin: skin.base,
      skull: head,
      dusk: skin.shade,
      arms: (a) => arm(a, raised, far(skin, 0.5), [1, 4.3, 6]),
      armShape: BOTH.map((m) => m(limb(raised))),
      body: (a) => {
        a.flat('M-60 120H60V310H-60Z', skin.shade);
        arm(a, middle, far(skin, 0.2), [0.7, 1.7, 3]);
        arm(a, front, skin, [0.7, 1.7, 3]);
        a.clip(SHOULDERS, () => cast(a, head, skin.shade, { opacity: 0.42 }));
      },
      head: (a) => {
        form(a, head, skin, 15, () => {
          for (const [x, y, r] of [[84, -98, 19], [120, -62, 12], [72, -58, 9]] as const) a.dot(x, y, r, r * 0.85, skin.light, 0.7);
        });
        a.shine(-94, -96, 32, 15, -42, 0.65);
        eyes(a);
        blush(a, 112, 44);
        laugh(a, 0, 42, 66, 42);
      },
    };
  },
};
