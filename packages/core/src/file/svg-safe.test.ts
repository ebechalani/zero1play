import { describe, expect, it } from 'vitest';
import { join, png, raw, text } from './fixtures.ts';
import { sanitizeSvg, type SvgProblem } from './svg-safe.ts';
import { decodeXml } from './xml.ts';

const NS = 'xmlns="http://www.w3.org/2000/svg"';
const XLINK = 'xmlns:xlink="http://www.w3.org/1999/xlink"';
const wrap = (content: string, attributes = '') => `<svg ${NS}${attributes && ` ${attributes}`}>${content}</svg>`;
const photo = `data:image/png;base64,${btoa(String.fromCharCode(...png()))}`;

function clean(svg: string): { svg: string; removed: string[] } {
  const result = sanitizeSvg(svg);
  if (!result.ok) throw new Error(`Refused: ${result.reason}`);
  return result;
}
const reasonFor = (svg: string) => {
  const result = sanitizeSvg(svg);
  return result.ok ? null : result.reason;
};

describe('sanitizeSvg keeps artwork', () => {
  const figma = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" ${NS} ${XLINK}>
<g clip-path="url(#clip0_1_2)" style="mix-blend-mode:multiply">
<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10" fill="url(#paint0_linear)"/>
<mask id="mask0" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#D9D9D9"/></mask>
<rect mask="url(#mask0)" filter="url(#filter0_d)" width="24" height="24" fill="url(#pattern0)"/>
</g>
<defs>
<pattern id="pattern0" patternContentUnits="objectBoundingBox" width="1" height="1"><use xlink:href="#image0" transform="scale(0.01)"/></pattern>
<filter id="filter0_d" x="0" y="0" width="24" height="24" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feGaussianBlur stdDeviation="2"/><feBlend mode="normal" in2="BackgroundImageFix"/></filter>
<linearGradient id="paint0_linear" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#FFD600"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<clipPath id="clip0_1_2"><rect width="24" height="24" fill="white"/></clipPath>
<image id="image0" width="100" height="100" xlink:href="${photo}"/>
</defs>
</svg>`;

  it('returns a picture from Figma without changing a single character', () => {
    expect(clean(figma)).toMatchObject({ svg: figma, removed: [] });
  });

  it('returns animated and written pictures without changing a single character', () => {
    const picture = wrap(
      `<title>Cow &amp; calf</title><desc>1 &lt; 2</desc><style>.a{animation:move 2s infinite}@keyframes move{to{transform:translate(5px,0)}}</style>
      <path id="way" class="a" d="M0 0h9" pathLength="1"/><circle r="2"><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#way"/></animateMotion><animate attributeName="r" values="2;3;2" dur="1s"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s"/><set attributeName="fill" to="red" begin="1s"/></circle>
      <text x="5" y="5" font-family="'Baloo 2', sans-serif" direction="rtl" xml:space="preserve" aria-label="cow">بَقَرَة <tspan fill="red">!</tspan></text><text><textPath href="#way">moo</textPath></text>`,
      'viewBox="0 0 10 10" role="img" xml:lang="ar"',
    );
    expect(clean(picture)).toMatchObject({ svg: picture, removed: [] });
  });

  it('keeps what a picture from Illustrator shows', () => {
    const { svg, removed } = clean(`<?xml version="1.0" encoding="utf-8"?>
<!-- Generator: Adobe Illustrator 24.0.1, SVG Export Plug-In . SVG Version: 6.00 Build 0)  -->
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [
	<!ENTITY ns_ai "http://ns.adobe.com/AdobeIllustrator/10.0/">
	<!ENTITY ns_svg "http://www.w3.org/2000/svg">
	<!ENTITY ns_xlink "http://www.w3.org/1999/xlink">
]>
<svg version="1.1" id="Layer_1" xmlns:i="&ns_ai;" xmlns="&ns_svg;" xmlns:xlink="&ns_xlink;" x="0px" y="0px" viewBox="0 0 100 100" style="enable-background:new 0 0 100 100;" xml:space="preserve">
<style type="text/css">
	.st0{clip-path:url(#SVGID_2_);fill:#E30613;}
</style>
<switch>
	<foreignObject requiredExtensions="&ns_ai;" x="0" y="0" width="1" height="1"><i:aipgfRef xlink:href="#adobe_illustrator_pgf"/></foreignObject>
	<g i:extraneous="self"><defs><rect id="SVGID_1_" width="50" height="50"/></defs><clipPath id="SVGID_2_"><use xlink:href="#SVGID_1_"  style="overflow:visible;"/></clipPath><path class="st0" d="M10,10L20,20z"/></g>
</switch>
<i:aipgf id="adobe_illustrator_pgf">eJzsvWmX</i:aipgf>
</svg>
`);
    expect(removed).toEqual([]);
    expect(svg).toBe(`<svg version="1.1" id="Layer_1" ${NS} ${XLINK} x="0px" y="0px" viewBox="0 0 100 100" style="enable-background:new 0 0 100 100;" xml:space="preserve">
<style type="text/css">
	.st0{clip-path:url(#SVGID_2_);fill:#E30613;}
</style>
<switch>
	
	<g><defs><rect id="SVGID_1_" width="50" height="50"/></defs><clipPath id="SVGID_2_"><use xlink:href="#SVGID_1_" style="overflow:visible;"/></clipPath><path class="st0" d="M10,10L20,20z"/></g>
</switch>

</svg>`);
  });

  it('keeps what a picture from Inkscape shows', () => {
    const { svg, removed } = clean(`<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:svg="http://www.w3.org/2000/svg" ${NS} ${XLINK} xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="210mm" height="297mm" sodipodi:docname="cow.svg"><sodipodi:namedview id="base" pagecolor="#ffffff" inkscape:zoom="0.35"/><metadata><rdf:RDF><dc:format>image/svg+xml</dc:format></rdf:RDF></metadata><defs><linearGradient id="a"><stop style="stop-color:#ff0000;stop-opacity:1" offset="0"/></linearGradient><linearGradient inkscape:collect="always" xlink:href="#a" id="b" gradientUnits="userSpaceOnUse"/></defs><g inkscape:label="Layer 1" inkscape:groupmode="layer" id="layer1"><path style="fill:url(#b);fill-opacity:1;stroke:none" d="m 10,10 c 0,5 5,5 5,0 z" sodipodi:nodetypes="ccc"/><flowRoot><flowPara>lost</flowPara></flowRoot></g></svg>`);
    expect(removed).toEqual([]);
    expect(svg).toBe(`<svg ${NS} ${XLINK} width="210mm" height="297mm"><defs><linearGradient id="a"><stop style="stop-color:#ff0000;stop-opacity:1" offset="0"/></linearGradient><linearGradient xlink:href="#a" id="b" gradientUnits="userSpaceOnUse"/></defs><g id="layer1"><path style="fill:url(#b);fill-opacity:1;stroke:none" d="m 10,10 c 0,5 5,5 5,0 z"/></g></svg>`);
  });

  it('understands other prefixes and encodings', () => {
    expect(clean('<s:svg xmlns:s="http://www.w3.org/2000/svg" xmlns:l="http://www.w3.org/1999/xlink"><s:use l:href="#a"/></s:svg>').svg).toBe(`<svg ${NS} ${XLINK}><use xlink:href="#a"/></svg>`);
    const wide = new Uint8Array(new Uint16Array(Array.from(`\ufeff${wrap('<g id="é"/>')}`, (character) => character.charCodeAt(0))).buffer);
    expect(clean(decodeXml(wide)!).svg).toBe(wrap('<g id="é"/>'));
    const latin = raw(`<?xml version="1.0" encoding="ISO-8859-1"?>${wrap('<g id="é"/>')}`);
    expect(clean(decodeXml(latin)!).svg).toBe(wrap('<g id="é"/>'));
    expect(decodeXml(join(text('<svg/>'), Uint8Array.of(0xff)))).toBeNull();
  });
  it('adds the declarations that pictures copied from a web page lack', () => {
    expect(clean('<svg><use xlink:href="#a"/></svg>').svg).toBe(`<svg ${NS} ${XLINK}><use xlink:href="#a"/></svg>`);
  });
  it('keeps the words of a link, but not where it leads', () => {
    expect(clean(wrap('<a href="https://example.com" target="_blank"><text>hi</text></a>'))).toMatchObject({ svg: wrap('<g><text>hi</text></g>'), removed: ['href="https://example.com"'] });
  });
});

describe('sanitizeSvg takes out', () => {
  const evil = 'https://evil.example/x';
  it.each<[string, string, string, string[]]>([
    ['scripts', '<script>alert(1)</script><g/>', '<g/>', ['<script>']],
    ['scripts with content that looks like markup', '<script><![CDATA[</script><g/>]]></script>', '', ['<script>']],
    ['scripts with a prefix', '<x:script xmlns:x="http://www.w3.org/2000/svg" href="a.js"/>', '', ['<script>']],
    ['scripts in capitals', '<SCRIPT>alert(1)</SCRIPT>', '', ['<SCRIPT>']],
    ['event handlers', '<g onclick="alert(1)" ONLOAD="alert(2)"/>', '<g/>', ['onclick', 'ONLOAD']],
    ['web pages', '<foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><iframe src="x"/></body></foreignObject>', '', ['<foreignObject>']],
    ['web page elements', '<h:iframe xmlns:h="http://www.w3.org/1999/xhtml" src="x"/>', '', ['<iframe>']],
    ['elements nobody knows', '<handler/><listener/>', '', ['<handler>', '<listener>']],
    ['links that run code', '<a href="javascript:alert(1)"><g/></a>', '<g><g/></g>', ['href="javascript:alert(1)"']],
    ['links in disguise', '<a xlink:href="&#x6A;ava&#10;script:alert(1)"/>', '<g/>', ['href="java script:alert(1)"']],
    ['shapes from elsewhere', `<use href="${evil}.svg#a"/>`, '<use/>', [`href="${evil}.svg#a"`]],
    ['shapes from embedded files', '<use href="data:image/svg+xml,&lt;svg id=\'a\'/>#a"/>', '<use/>', [`href="data:image/svg+xml,<svg id='a'/>#a"`]],
    ['pictures from elsewhere', `<image href="${evil}"/><feImage href="//evil.example"/>`, '<image/><feImage/>', [`href="${evil}"`, 'href="//evil.example"']],
    ['embedded pictures that can contain more', '<image href="data:image/svg+xml;base64,AAAA"/>', '<image/>', ['href="data:image/svg+xml;base64,AAAA"']],
    ['embedded files that are no picture', `<image href="data:image/png;base64,${btoa('<html>')}"/>`, '<image/>', [`href="data:image/png;base64,${btoa('<html>')}"`]],
    ['animations of a link', '<a><set attributeName="href" to="javascript:alert(1)"/></a>', '<g></g>', ['<set attributeName="href">']],
    ['animations of a link with a prefix', '<animate attributeName="xlink:href" values="javascript:alert(1)"/>', '', ['<animate attributeName="xlink:href">']],
    ['animations of an event handler', '<set attributeName="onclick" to="alert(1)"/>', '', ['<set attributeName="onclick">']],
    ['animations that load something', `<animate attributeName="fill" to="url(${evil})"/>`, '<animate attributeName="fill"/>', [`to="url(${evil})"`]],
    ['colours that load something', `<rect fill="url(${evil}#a)" stroke="red"/>`, '<rect stroke="red"/>', [`fill="url(${evil}#a)"`]],
    ['styles that load something', `<rect style="fill:red;filter:url(${evil})"/>`, '<rect style="fill:red"/>', [`filter:url(${evil})`]],
    ['imported styles', `<style>@import "${evil}";.a{fill:red}</style>`, '<style>.a{fill:red}</style>', ['@import']],
    ['styles in CDATA', `<style><![CDATA[@import url(${evil});.a>.b{fill:red}]]></style>`, '<style>.a>.b{fill:red}</style>', ['@import']],
    ['styles that end too early', '<style><![CDATA[</style><img src=x onerror=alert`1`>]]></style>', '<style>&lt;/style>&lt;img src=x onerror=alert`1`></style>', []],
    ['elements inside styles', '<style>.a{fill:red}<g/></style>', '<style>.a{fill:red}</style>', []],
    ['a base address', `<g xml:base="${evil}"/>`, '<g/>', []],
    ['notes of drawing programs', '<g data-name="Layer 1" enable-background="new"/>', '<g/>', []],
  ])('%s', (_, content, expected, removed) => {
    const picture = `<svg ${NS} ${XLINK}>`;
    expect(clean(`${picture}${content}</svg>`)).toMatchObject({ svg: `${picture}${expected}</svg>`, removed });
  });
  it('style sheets that are attached from outside', () => {
    expect(clean(`<?xml-stylesheet href="${evil}"?>${wrap('')}`)).toMatchObject({ svg: wrap(''), removed: ['<?xml-stylesheet?>'] });
  });
  it('photos with more pixels than a tablet can hold', () => {
    const huge = `data:image/png;base64,${btoa(String.fromCharCode(...png(50_000, 50_000)))}`;
    expect(clean(wrap(`<image href="${huge}"/>`)).svg).toBe(wrap('<image/>'));
  });
  it('everything that could break out of its attribute or element', () => {
    const { svg } = clean(wrap(`<g id="&quot;/>&lt;script>" class='"'/><text>&lt;script>alert(1)&lt;/script>]]&gt;</text>`));
    expect(svg).toBe(wrap('<g id="&quot;/>&lt;script>" class="&quot;"/><text>&lt;script>alert(1)&lt;/script>]]&gt;</text>'));
    expect(clean(svg).svg).toBe(svg);
  });
  it('without a list that never ends', () => {
    const { removed } = clean(wrap(Array.from({ length: 1000 }, (_, i) => `<g onclick${i}="${'x'.repeat(1000)}" fill="url(${i}${'x'.repeat(1000)})"/>`).join('')));
    expect(removed).toHaveLength(50);
    expect(Math.max(...removed.map((line) => line.length))).toBe(80);
  });
});

describe('sanitizeSvg refuses', () => {
  const entities = (declarations: string, content = '') => `<!DOCTYPE svg [${declarations}]>${wrap(content)}`;
  const laughs = Array.from({ length: 9 }, (_, i) => `<!ENTITY l${i + 1} "${`&l${i};`.repeat(10)}">`).join('');
  it.each<[string, string, SvgProblem]>([
    ['nothing', '', 'broken'],
    ['a web page', '<html><body/></html>', 'not-svg'],
    ['a web page that calls itself svg', '<svg xmlns="http://www.w3.org/1999/xhtml"><script/></svg>', 'not-svg'],
    ['a picture that was cut off', wrap('<g/>').slice(0, -3), 'broken'],
    ['tags that do not match', wrap('<g></p>'), 'broken'],
    ['a second document', `${wrap('')}<script/>`, 'broken'],
    ['text around the picture', `alert(1)${wrap('')}`, 'broken'],
    ['values without quotes', wrap('<g id=a/>'), 'broken'],
    ['values that touch', wrap('<g id="a"class="b"/>'), 'broken'],
    ['the same attribute twice', wrap('<g id="a" id="b"/>'), 'broken'],
    ['a tag inside a value', wrap('<g id="<b>"/>'), 'broken'],
    ['entities of web pages', wrap('<text>&nbsp;</text>'), 'broken'],
    ['a loose &', wrap('<text>a & b</text>'), 'broken'],
    ['a zero byte', wrap('<g id="\0"/>'), 'broken'],
    ['a zero byte in disguise', wrap('<g id="&#0;"/>'), 'broken'],
    ['a billion laughs', entities(`<!ENTITY l0 "ha">${laughs}`, '<text>&l9;</text>'), 'entities'],
    ['a long entity that is used often', entities(`<!ENTITY a "${'a'.repeat(1000)}">`, `<text>${'&a;'.repeat(101)}</text>`), 'entities'],
    ['an entity with a tag', entities('<!ENTITY a "<script/>">'), 'entities'],
    ['a file as an entity', entities('<!ENTITY a SYSTEM "file:///etc/passwd">', '<text>&a;</text>'), 'entities'],
    ['parameter entities', entities('<!ENTITY % a SYSTEM "https://evil.example">%a;'), 'entities'],
    ['declarations in declarations in declarations', `<!DOCTYPE svg ${'[<!ELEMENT a '.repeat(100_000)}`, 'broken'],
    ['groups in groups in groups', wrap('<g>'.repeat(300) + '</g>'.repeat(300)), 'too-complex'],
    ['more elements than anybody draws', wrap('<g/>'.repeat(100_001)), 'too-complex'],
  ])('%s', (_, svg, reason) => {
    expect(reasonFor(svg)).toBe(reason);
  });
  it('shapes that repeat each other until there are billions', () => {
    const group = (i: number, use: string) => `<g id="g${i}">${use.replaceAll('NEXT', `g${i + 1}`)}</g>`;
    for (const use of ['<use href="#NEXT"/>', '<rect fill="url(#NEXT)"/>', '<rect style="mask:url(\'#NEXT\')"/>', '<use xlink:href=" #NEXT"/>']) {
      expect(reasonFor(wrap(Array.from({ length: 12 }, (_, i) => group(i, use.repeat(10))).join('') + '<g id="g12"/>'))).toBe('too-complex');
    }
  });
  it('millions of references, even when they lead nowhere', () => {
    const groups = Array.from({ length: 200 }, (_, i) => `<g id="g${i}">`).join('');
    const uses = Array.from({ length: 200 }, (_, i) => `<use href="#g${i}"/>`).join('');
    expect(reasonFor(wrap(`${groups}<path style="${'fill:url(#a);'.repeat(5000)}"/>${'</g>'.repeat(200)}${uses}`))).toBe('too-complex');
  });
  it('shapes that contain each other', () => {
    expect(reasonFor(wrap('<g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g>'))).toBe('too-complex');
  });
});

describe('sanitizeSvg is quick', () => {
  const long = 1_000_000;
  it.each([
    ['a path of a million letters', wrap(`<path d="${'M'.repeat(long)} rgb("/>`)],
    ['a million spaces', wrap(`<g id="a"${' '.repeat(long)}/><g href="${' '.repeat(long)}"/>`)],
    ['a million brackets', wrap(`<path d="${'('.repeat(long)}"/>`)],
    ['a style of a million letters', wrap(`<style>@${'a'.repeat(long)} (</style><style>${'url('.repeat(long / 4)}</style>`)],
    ['a million quotes', wrap(`<style>${`"'`.repeat(long / 2)}url(</style>`)],
    ['a million ampersands', wrap(`<text>${'&amp;'.repeat(long / 5)}</text>`)],
    ['a comment that never ends', `<!--${'-'.repeat(long)}`],
    ['a document type that never ends', `<!DOCTYPE svg [${'<!ELEMENT a>'.repeat(long / 10)}`],
  ])('with %s', (_, svg) => {
    const start = performance.now();
    sanitizeSvg(svg);
    expect(performance.now() - start).toBeLessThan(10_000);
  });
});
