// What can be wrong with any page, whatever it is about.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** Fingers need a square of this many pixels. When one side is shorter, the other one can make up for it. */
export const FINGER = 44;
/** The point of a mouse can do with less, in the tools of grown-ups. */
export const MOUSE = 28;

/** Runs in the page. Every fault is one sentence. */
function faultsOfLayout(finger: number): string[] {
  const found = new Set<string>();
  const name = (element: Element) => {
    const words = (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${element.tagName.toLowerCase()}${[...element.classList].slice(0, 2).map((one) => `.${one}`).join('')}${words && ` "${words}"`}`;
  };
  const root = document.documentElement;
  const scrolls = (element: Element, axis: 'overflowX' | 'overflowY') => /auto|scroll/.test(getComputedStyle(element)[axis]);
  const isPainted = (element: Element) => {
    const { backgroundColor, backgroundImage, borderTopWidth } = getComputedStyle(element);
    return backgroundImage !== 'none' || !/^rgba\(.*, 0\)$|^transparent$/.test(backgroundColor) || parseFloat(borderTopWidth) > 0;
  };
  const [height, width] = [Math.max(root.scrollHeight, document.body.scrollHeight), Math.max(root.scrollWidth, document.body.scrollWidth)];
  if (height > root.clientHeight + 1) found.add(`The page is ${height} high in a window of ${root.clientHeight}`);
  if (width > root.clientWidth + 1) found.add(`The page is ${width} wide in a window of ${root.clientWidth}`);

  // Things that are placed freely inside of a scrolling box stay behind when the box is not their home. What is meant to stay says so.
  for (const box of document.querySelectorAll<HTMLElement>('body *')) {
    if (!scrolls(box, 'overflowY') && !scrolls(box, 'overflowX')) continue;
    // A page moves up and down. When it moves sideways as well, something in it is too wide. Only a plan is made for that.
    if (!box.hasAttribute('data-plan') && scrolls(box, 'overflowY') && scrolls(box, 'overflowX') && box.scrollWidth > box.clientWidth + 1 && box.scrollHeight > box.clientHeight + 1 && box.checkVisibility()) {
      found.add(`${name(box)} moves sideways as well: ${box.scrollWidth} in ${box.clientWidth}`);
    }
    const { position, transform, contain, containerType } = getComputedStyle(box);
    if (position !== 'static' || transform !== 'none' || contain !== 'none' || containerType !== 'normal') continue;
    for (const inner of box.querySelectorAll<HTMLElement>('*')) {
      if (getComputedStyle(inner).position === 'absolute' && inner.offsetParent && !box.contains(inner.offsetParent) && !inner.hasAttribute('data-anchored')) {
        found.add(`${name(box)} scrolls away from ${name(inner)}`);
        break;
      }
    }
  }

  // Nothing behind an open question can be touched.
  const front = [...document.querySelectorAll('dialog:modal')].at(-1) ?? document;

  // Words that nobody can read to the end.
  const pen = document.createElement('canvas').getContext('2d')!;
  // A copy of a word on a line of its own, out of sight. A box with nothing in it stands on that line, so it shows where the line is.
  const copy = document.createElement('div');
  copy.style.cssText = 'position: fixed; visibility: hidden; white-space: pre';
  const foot = document.createElement('i');
  foot.style.display = 'inline-block';
  const copied = document.createTextNode('');
  copy.append(copied, foot);
  document.body.append(copy);
  const copyOf = (word: string) => {
    copied.data = word;
    const range = document.createRange();
    range.selectNodeContents(copied);
    const { top, height } = range.getBoundingClientRect();
    return { height, base: foot.getBoundingClientRect().bottom - top };
  };
  const words = document.createTreeWalker(front === document ? document.body : front, NodeFilter.SHOW_TEXT);
  for (let node = words.nextNode(); node; node = words.nextNode()) {
    const holder = node.parentElement;
    if (!holder || !node.textContent?.trim() || /^(SCRIPT|STYLE|OPTION)$/.test(holder.tagName) || holder.closest('.sr-only, [aria-hidden=true], [inert], .z1-cover')) continue;
    if (!holder.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const line = document.createRange();

    // A word that is longer than its place is cut in two, or runs over the edge of what it stands on.
    let ground: HTMLElement = holder;
    while (ground !== document.body && !isPainted(ground)) ground = ground.parentElement ?? document.body;
    // What stands on the page itself has no edge, and a row that can be pushed is longer than its place on purpose.
    let hasEdge = ground !== document.body && !ground.matches('main, [role=main]') && getComputedStyle(holder).textOverflow !== 'ellipsis';
    for (let outer: HTMLElement = holder; hasEdge; outer = outer.parentElement!) {
      if (outer.scrollWidth > outer.clientWidth + 1 && /auto|scroll|hidden|clip/.test(getComputedStyle(outer).overflowX)) hasEdge = false;
      if (outer === ground) break;
    }
    const edge = ground.getBoundingClientRect();
    // Words that only a voice says are there, too: one pixel wide.
    const isSeen = holder.getBoundingClientRect().width > 2;
    for (const { 0: word, index } of isSeen ? node.textContent.matchAll(/[\p{L}\p{N}\p{M}’']{3,}/gu) : []) {
      line.setStart(node, index);
      line.setEnd(node, index + word.length);
      const parts = [...line.getClientRects()].filter((part) => part.width > 1 && part.height > 3);
      if (parts.length === 0) continue;
      const tops = parts.map(({ top }) => top);
      if (Math.max(...tops) - Math.min(...tops) > 0.6 * parts[0].height) {
        // With a hyphen it can be read.
        if (getComputedStyle(holder).hyphens !== 'auto') found.add(`"${word}" is cut in two in ${name(ground)}`);
      } else if (hasEdge && parts.some((part) => part.left < edge.left - 2 || part.right > edge.right + 2)) {
        found.add(`"${word}" runs over the edge of ${name(ground)}`);
      }
    }

    line.selectNodeContents(node);
    const rects = [...line.getClientRects()].filter((rect) => rect.width > 1 && rect.height > 1);
    let [left, right] = [0, root.clientWidth];
    let isWhole = true;
    for (let outer: HTMLElement | null = holder; outer && outer !== root; outer = outer.parentElement) {
      const { overflowX, textOverflow } = getComputedStyle(outer);
      // What scrolls can be pushed into view, three dots say that there is more, and one pixel is meant for a voice.
      if (scrolls(outer, 'overflowX') || textOverflow === 'ellipsis' || outer.clientWidth === 1) {
        isWhole = false;
        break;
      }
      if (/hidden|clip/.test(overflowX)) {
        const box = outer.getBoundingClientRect();
        [left, right] = [Math.max(left, box.left), Math.min(right, box.right)];
      }
    }
    if (isWhole && rects.some((rect) => rect.left < left - 2 || rect.right > right + 2)) found.add(`"${node.textContent.trim().slice(0, 40)}" is cut off at the side`);

    // A line that is hidden as a whole is meant to be, half a line is not.
    let [above, below] = [-Infinity, Infinity];
    for (let outer: HTMLElement | null = holder; outer && outer !== root && !scrolls(outer, 'overflowY'); outer = outer.parentElement) {
      if (!/hidden|clip/.test(getComputedStyle(outer).overflowY)) continue;
      const box = outer.getBoundingClientRect();
      [above, below] = [Math.max(above, box.top), Math.min(below, box.bottom)];
    }
    // Nothing hides the words without such a box.
    if (below - above === Infinity) continue;
    const { fontStyle, fontWeight, fontSize, fontSizeAdjust, fontFamily } = getComputedStyle(holder);
    Object.assign(copy.style, { fontStyle, fontWeight, fontSize, fontSizeAdjust, fontFamily });
    // Firefox gives words in the letters of another font, such as Arabic ones, a taller box. What counts is the room of the usual letters on their line.
    const [usual, whole] = [copyOf('x'), copyOf(node.textContent.trim().replace(/\s+/g, ' '))];
    const shown = (rect: DOMRect) => {
      const isTaller = whole.height > 1.1 * usual.height && rect.height > 1.1 * usual.height;
      const [top, height] = isTaller ? [rect.top + whole.base - usual.base, usual.height] : [rect.top, rect.height];
      return (Math.min(top + height, below) - Math.max(top, above)) / height;
    };
    if (rects.some((rect) => shown(rect) > 0.1 && shown(rect) < 0.75)) found.add(`"${node.textContent.trim().slice(0, 40)}" is cut off at the top or below`);

    // What stands above and below the letters belongs to them, such as the accent of "École" and the vowel marks of an Arabic word.
    // A box of one pixel is meant for a voice.
    if (below - above < 3) continue;
    // Browsers measure in whole pixels. Ten times as large, that is exact enough.
    pen.font = `${fontStyle} ${fontWeight} ${10 * parseFloat(fontSize)}px ${fontFamily}`;
    for (const { 0: word, index } of node.textContent.matchAll(/\S+/gu)) {
      line.setStart(node, index);
      line.setEnd(node, index + word.length);
      const [place] = line.getClientRects();
      if (!place || place.width < 1 || place.height < 3) continue;
      const ink = pen.measureText(word);
      // The page may show it larger or smaller than its copy.
      const own = copyOf(word);
      const size = place.height / own.height;
      const base = place.top + own.base * size;
      const scale = (size * usual.height) / (ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent);
      const [high, low] = [base - ink.actualBoundingBoxAscent * scale, base + ink.actualBoundingBoxDescent * scale];
      const isShown = high + low > 2 * above && high + low < 2 * below;
      if (isShown && (above - high > 1.5 || low - below > 1.5)) found.add(`"${word}" loses what stands above or below its letters in ${name(holder)}`);
    }
  }
  copy.remove();

  for (const control of front.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [role=tab], [role=slider]')) {
    if (control.closest('[inert]') || !control.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // A switch or a choice is touched on its label, a field on its frame.
    const own = control.getBoundingClientRect();
    const touched = control.closest('label') ?? control.closest<HTMLElement>('.z1-input') ?? control;
    if (own.width < 2 && touched === control) continue;
    touched.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    // Words inside of a sentence may be as high as the sentence, and go on in the next line.
    const isWord = control.tagName === 'A' && getComputedStyle(control).display === 'inline';
    const box = isWord ? control.getClientRects()[0] : touched.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) continue;

    let isHeld = false;
    for (let outer = touched.parentElement; outer && outer !== root; outer = outer.parentElement) isHeld ||= scrolls(outer, 'overflowX');
    // A character may stand a little behind the edge. A button of which much is missing is lost.
    const seen = Math.min(box.right, root.clientWidth) - Math.max(box.left, 0);
    if (!isHeld && seen < 0.8 * box.width) found.add(`${name(touched)} sticks out of the window`);

    // How far from its middle a control answers. Its edge may be softer than it looks, and wider.
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const answers = (px: number, py: number) => {
      const at = document.elementFromPoint(px, py);
      return at !== null && (touched.contains(at) || at.contains(touched) === true && at.tagName === 'LABEL');
    };
    if (!answers(x, y)) {
      const above = document.elementFromPoint(x, y);
      if (above) found.add(`${name(touched)} lies under ${name(above)}`);
    } else if (!isWord) {
      const reach = (dx: number, dy: number) => {
        let far = 0;
        while (far < finger && answers(x + dx * (far + 1), y + dy * (far + 1))) far++;
        return far;
      };
      const [width, height] = [reach(-1, 0) + reach(1, 0) + 1, reach(0, -1) + reach(0, 1) + 1];
      if (Math.min(width, height) < 0.75 * finger || width * height < 0.85 * finger * finger) found.add(`${name(touched)} can only be touched on ${width} x ${height}`);
    }

    // Words that run over the edge of a painted button, or that are cut off.
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(control.tagName)) continue;
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    const edge = control.getBoundingClientRect();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const holder = node.parentElement;
      if (!holder || holder.clientWidth === 1 || !node.textContent?.trim() || holder.closest('.sr-only, [aria-hidden=true]')) continue;
      const line = document.createRange();
      line.selectNodeContents(node);
      const rects = [...line.getClientRects()].filter((rect) => rect.width > 1);
      const { overflowX, textOverflow } = getComputedStyle(holder);
      // Three dots say that there is more.
      if (textOverflow === 'ellipsis' && overflowX !== 'visible') continue;
      if (isPainted(control) && rects.some((rect) => rect.left < edge.left - 1 || rect.right > edge.right + 1)) found.add(`${name(control)} is too small for its words`);
      if (/hidden|clip/.test(overflowX) && holder.scrollWidth > holder.clientWidth + 1) found.add(`${name(control)} cuts its words off`);
    }
  }
  return [...found];
}

/** Everything that is wrong with the page as it is now. Empty when nothing is. */
export async function faultsOn(page: Page, finger = FINGER): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const layout = await page.evaluate(faultsOfLayout, finger);
  const rules: string[] = [];
  for (const { id, help, nodes } of violations) {
    for (const { target } of nodes.slice(0, 3)) {
      const place = target.join(' ');
      // The cover of a game is a picture, even when it is made of letters and numbers. And "2" is said in words: "two stars".
      if (id === 'label-content-name-mismatch') {
        const holder = page.locator(place);
        if ((await holder.locator('.z1-cover').count()) > 0 || !/\p{L}/u.test(await holder.innerText())) continue;
      }
      rules.push(`${id}: ${help} (${place})`);
    }
  }
  return [...layout, ...rules];
}
