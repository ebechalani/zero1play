/* What a foreign SVG may consist of. Everything that is not listed here is left out. */

const words = (text: string): ReadonlySet<string> => new Set(text.trim().split(/\s+/));

export const SVG_ELEMENTS = words(`
  svg g defs symbol use switch view title desc style
  path rect circle ellipse line polyline polygon image
  text tspan textPath
  linearGradient radialGradient stop pattern clipPath mask marker
  filter feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting
  feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur
  feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence
  animate animateMotion animateTransform set mpath
`);

/** Valid SVG that no browser draws: notes, fonts, and drafts that never became a standard. */
export const UNDRAWN_ELEMENTS = words(`
  metadata
  font font-face font-face-src font-face-uri font-face-format font-face-name glyph missing-glyph hkern vkern
  flowRoot flowRegion flowRegionExclude flowDiv flowPara flowSpan flowLine
  solidColor solidcolor hatch hatchpath mesh meshgradient meshrow meshpatch
`);

/** Elements that change an attribute of another element over time. */
export const SVG_ANIMATIONS = words('animate animateTransform set');

/** Names and descriptions. Browsers never read an address or a colour out of these. */
export const TEXT_ATTRIBUTES = words('id class role lang xml:lang xml:space');

/** Shape, look and movement. Links are not listed, because they need a closer look. */
export const SVG_ATTRIBUTES = words(`
  version baseProfile viewBox preserveAspectRatio zoomAndPan
  systemLanguage requiredFeatures requiredExtensions type media

  x y width height cx cy r rx ry x1 y1 x2 y2 d points pathLength
  transform transform-origin transform-box vector-effect
  dx dy rotate textLength lengthAdjust startOffset method spacing side

  offset gradientUnits gradientTransform spreadMethod fx fy fr
  patternUnits patternContentUnits patternTransform
  clipPathUnits maskUnits maskContentUnits
  markerUnits markerWidth markerHeight orient refX refY

  filterUnits primitiveUnits filterRes in in2 result values mode operator k1 k2 k3 k4
  order kernelMatrix divisor bias targetX targetY edgeMode kernelUnitLength preserveAlpha
  surfaceScale diffuseConstant specularConstant specularExponent limitingConeAngle
  azimuth elevation z pointsAtX pointsAtY pointsAtZ scale xChannelSelector yChannelSelector
  stdDeviation radius baseFrequency numOctaves seed stitchTiles
  tableValues slope intercept amplitude exponent

  attributeName attributeType begin dur end min max restart repeatCount repeatDur
  calcMode keyTimes keySplines keyPoints from to by additive accumulate path origin

  alignment-baseline baseline-shift clip clip-path clip-rule color color-interpolation
  color-interpolation-filters color-rendering direction display dominant-baseline
  fill fill-opacity fill-rule filter flood-color flood-opacity
  font font-family font-feature-settings font-size font-size-adjust font-stretch font-style
  font-variant font-variation-settings font-weight glyph-orientation-horizontal glyph-orientation-vertical
  image-rendering isolation kerning letter-spacing lighting-color
  marker marker-end marker-mid marker-start mask mask-type mix-blend-mode opacity overflow paint-order
  pointer-events shape-rendering stop-color stop-opacity
  stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width
  text-anchor text-decoration text-rendering unicode-bidi visibility white-space word-spacing writing-mode
`);
