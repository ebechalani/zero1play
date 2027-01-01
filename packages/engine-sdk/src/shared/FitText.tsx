import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { cx } from '@zero1/ui';
import './shared.css';

/** Words never get smaller than this share of their normal size. The longest ones need it in the wide letters for dyslexia. */
const SMALLEST = 0.3;

/** Text that shrinks until it fits into its box, on two lines if that helps. The box gets its size from outside. */
export function FitText({ children, className, ...rest }: ComponentProps<'span'>) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = ref.current!;
    const text = box.firstElementChild as HTMLElement;
    let [width, height] = [0, 0];
    const fits = (scale: number) => {
      text.style.fontSize = `${scale}em`;
      return text.scrollWidth <= width && text.offsetHeight <= height;
    };
    const fit = () => {
      const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(box);
      // Browsers tell the size of a text in whole pixels. Compared with 80.4 pixels, a text on two lines would never fit.
      width = Math.ceil(box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight));
      height = Math.ceil(box.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom));
      if (width <= 0 || fits(1)) return;
      let [low, high] = [SMALLEST, 1];
      for (let i = 0; i < 6; i++) {
        const middle = (low + high) / 2;
        if (fits(middle)) low = middle;
        else high = middle;
      }
      fits(low);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // The real letters may be wider than those of the font that stood in for them.
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [children]);

  return (
    <span ref={ref} className={cx('z1-fit-text', className)} {...rest}>
      <span>{children}</span>
    </span>
  );
}
