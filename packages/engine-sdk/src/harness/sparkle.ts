/** A small burst of Zeros and Ones. The player has a richer one; this keeps games honest until then. */
export function sparkle(host: HTMLElement, target: Element) {
  const [box, frame] = [target.getBoundingClientRect(), host.getBoundingClientRect()];
  for (let i = 0; i < 12; i++) {
    const dot = document.createElement('span');
    const isOne = i % 2 === 1;
    const angle = (i / 12) * Math.PI * 2;
    const way = 40 + Math.max(box.width, box.height) * 0.45;
    Object.assign(dot.style, {
      position: 'absolute', zIndex: '60', pointerEvents: 'none', borderRadius: '99px',
      left: `${box.left + box.width / 2 - frame.left}px`, top: `${box.top + box.height / 2 - frame.top}px`,
      width: isOne ? '6px' : '12px', height: isOne ? '18px' : '12px',
      background: `var(--color-${['yellow', 'coral', 'turquoise', 'purple'][i % 4]})`,
    });
    host.append(dot);
    const to = `translate(${Math.cos(angle) * way}px, ${Math.sin(angle) * way}px) rotate(${angle}rad)`;
    dot.animate([{ transform: 'scale(0.4)', opacity: 1 }, { transform: to, opacity: 1, offset: 0.7 }, { transform: `${to} scale(0.3)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' }).onfinish = () => dot.remove();
  }
}
