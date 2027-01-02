# Zero1 Play: product identity and art direction

**Zero1 Play** — *Little minds. Big discoveries.*

This document is the single source of truth for how Zero1 Play looks. Every
illustration, icon and screen is checked against it.

## 1. The idea: a world made of Zeros and Ones

Everything in the Zero1 universe is built from two shapes:

- **the Zero**: a circle, an ellipse or a ring
- **the One**: a pillar, a capsule or a rounded bar

A tree is a One carrying a Zero. A flower is a small Zero on a thin One. A cloud
is a cluster of Zeros. A bridge is a row of Ones. A lamp post, a signpost, a
mushroom, a lollipop, a rocket with its porthole: all of them are a One and a
Zero. Children gradually discover that the whole world around them is made from
0 and 1, which is exactly how computers work. That is the brand story, and it is
also a practical rule: **when you design something, start from circles and
capsules.**

Use this for interface furniture as well. Buttons are capsules and circles.
Progress is a row of rings (0) that fill up. A selected item gets a ring. Avoid
plain rectangles with small corner radii in anything a child touches.

## 2. Material: soft vinyl toys under a friendly sun

Objects look like matte vinyl toys. You could pick them up.

- **No outlines.** Edges are read from a change in value, never from a stroke.
- **One sun, top left.** Highlights sit upper-left, shade sits lower-right.
- **Four steps of volume**, in this order:
  1. base colour with a soft gradient from `light` (upper left) to `base`
  2. a core shade crescent on the lower right in `deep`
  3. one crisp specular highlight: a small white ellipse or capsule at 55 to 85 %
     opacity, rotated about -25 to -35 degrees, upper left
  4. optional bounce light: a thin, lighter crescent near the bottom edge
- **Shadows are coloured, never grey or black.** Shift the hue: yellow falls to
  orange, blue falls to violet, green falls to teal, red falls to magenta.
- **Gradients describe volume only.** Never use a rainbow or decorative gradient,
  and never a flat two-colour gradient as a "design".

## 3. Colour

| Family | light | base | deep | shade |
| --- | --- | --- | --- | --- |
| Electric blue | `#93B8FF` | `#2563EB` | `#1B46B8` | `#1E2F86` |
| Turquoise | `#7DE8DA` | `#14B8A6` | `#0E8F86` | `#0B6470` |
| Sunshine yellow | `#FFE08A` | `#FBBF24` | `#F08C1A` | `#C9620F` |
| Coral | `#FFB3A9` | `#FF6B6B` | `#E0455A` | `#A92B55` |
| Purple | `#CDB8FF` | `#8B5CF6` | `#6938D9` | `#47249E` |
| Leaf green | `#B7E77B` | `#5CC45A` | `#2E9E5B` | `#1B7256` |
| Orange | `#FFD0A1` | `#FF9640` | `#E66A1F` | `#B0441A` |
| Pink | `#FFC9DF` | `#FF8FBC` | `#E45C99` | `#A93A7C` |
| Sand and wood | `#FFE9C2` | `#F2C078` | `#C98A4B` | `#8E5A34` |
| Snow | `#FFFFFF` | `#F1F5FF` | `#D5DEF7` | `#A9B7E2` |
| Slate metal | `#E3EAFB` | `#B7C4E6` | `#8593C4` | `#56639A` |

- **Ink** `#1E2A5A` replaces black everywhere: text, eyes, dark screens.
  Secondary text `#3B4A86`, muted text `#5E6BA3`.
- **Paper** `#FFFCF5` replaces pure white as a page colour. **Sky** `#E0F2FE`.
- Keep one dominant hue, one supporting hue and one small accent per
  illustration. Most children's art fails by using every colour at full strength
  at once.

### World palettes

| World | dominant | support | accent |
| --- | --- | --- | --- |
| Computer Island | electric blue | sand | coral |
| Number Kingdom | purple | sunshine yellow | pink |
| Letter Forest | leaf green | wood | sunshine yellow |
| Logic Lab | turquoise | snow | purple |
| Code Planet | deep blue-violet | turquoise | yellow |
| Science Valley | leaf green and turquoise | sand | orange |
| Creative Studio | pink | sunshine yellow | turquoise |
| Discovery World | orange and sand | sky blue | leaf green |
| Life City | sky blue | coral | sunshine yellow |
| Robotics Factory | slate metal | orange | turquoise |
| Digital Heroes | electric blue and purple | snow | sunshine yellow |
| Game Garden | sunny leaf green | wood | coral and sunshine yellow |
| My Classroom | coral | wood | leaf green |

## 4. Mascots

**ZERO** is a small round robot. The body *is* the digit 0: a thick, glossy ring
in blue flowing into turquoise, and the face is a dark ink-glass screen that sits
inside the hole of the 0. Eyes and mouth glow softly on the screen. A single
short antenna ends in a small ball. Two floating mitten hands (no arms) and two
small rounded feet. Zero is curious and funny, tilts its head a lot, and gets
excited about trying things.

**ONE** is a taller robot. The body *is* the digit 1: a rounded pillar in
sunshine yellow falling to orange. The flag of the 1, the short diagonal stroke
at the top, becomes a confident quiff that points up and to the left. The base
bar of the 1 becomes sturdy feet. The face is the same ink-glass screen, a
capsule this time, in the upper part of the pillar. Floating mitten hands. One
stands up straight, points at things, never gives up.

They must read as **0** and **1** in silhouette at 48 pixels.

Expressions: idle, thinking, happy, celebrating, encouraging, surprised, waving,
explaining, walking, hint.

## 5. Characters and animals

One consistent family, so a cat and a cow look like they come from the same shelf:

- Head and body are Zeros, legs and ears are Ones or Zeros.
- Eyes: vertical ellipses in ink, ratio about 0.8, with one white highlight upper
  left. Set wide apart and low on the face. No eyelashes, no sclera.
- Cheeks: coral at 35 % opacity.
- A small friendly mouth. Nobody looks angry or scared.
- Full body, three-quarter or front view, sitting or standing.

## 6. Technical rules for artwork files

- Plain SVG. Only paths and basic shapes, gradients, clip paths and masks. **No**
  `<text>`, fonts, scripts, event handlers, `<foreignObject>`, external
  references or embedded bitmaps. Avoid filters: build softness with gradients,
  because blur filters are slow on old school computers.
- Prefix every `id` with the file's own name so two drawings can share a page.
- **Objects**: `viewBox="0 0 512 512"`, transparent background, the object fills
  80 to 90 % of the canvas and is optically centred. No baked ground shadow, since
  games generate silhouettes from the alpha channel. Aim for 3 to 16 KB.
- **Backgrounds**: `viewBox="0 0 1600 900"`. Four depth layers: sky, far, middle,
  near. The horizon sits between 55 and 68 %. The central area (x 260 to 1340,
  y 120 to 700) stays calm and low in contrast because game pieces go there.
  Detail lives at the edges and along the bottom. It must still look good when
  cropped to the centre 4:3 or to a centre portrait strip. No characters, no
  letters. Aim for under 70 KB.
- **Islands**: `viewBox="0 0 640 600"`, transparent background, seen from slightly
  above, with a thick rounded base so it reads as a toy sitting on water.
- **Icons**: `viewBox="0 0 48 48"`, rounded, solid two-tone shapes that still read
  at 24 pixels.

## 7. Quality bar

Look at the rendered picture, not at the code. An illustration is done when:

1. A four-year-old would name it correctly in one second.
2. Its silhouette alone is recognisable.
3. It clearly has volume and the light comes from the upper left.
4. It looks like it belongs next to the other illustrations.
5. It would not embarrass a paid app on a big classroom screen: no wobbly
   joins, no gaps, no parts that float by accident, no lopsided faces.

If any answer is no, redraw it.

## 8. Typography

- **Fredoka**: headings, buttons, numbers, anything a child reads.
- **Nunito**: longer text and the teacher and admin tools.
- **Cairo**: all Arabic, in both roles.
- **Baloo Bhaijaan 2**: the ten digits ٠ to ٩, and the drawn letters and numbers of the library. Cairo draws ٢
  without its curve, which is not the sign that children learn to write.
- **OpenDyslexic**: optional, chosen in accessibility settings (Latin scripts). Its letters are much wider than the
  others. Titles, buttons and signs move them a little closer with `--close-letters` and `--close-words`, and a sign that
  is still too long gets a second line. Arabic keeps its own letters, and only its words move apart.

Minimum text size is 18 px in child screens and 14 px in teacher and admin tools.

## 9. Voice

Short, warm, concrete. Speak to the child as a capable person. Praise what they
did ("You found all the pairs"), not what they are ("You are so smart"). After a
mistake, say what to try next. Never "Wrong". Never guilt, streaks or pressure to
come back.
