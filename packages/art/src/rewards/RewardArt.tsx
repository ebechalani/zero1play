import { Drawing, type DrawingProps } from '../image.tsx';
import { rewardSvg } from './index.ts';

export interface RewardArtProps extends Omit<DrawingProps, 'svg' | 'alt' | 'title'> {
  /** Key of the drawing, such as `pet-cat`. */
  id: string;
  /** What it is, for screen readers. Without it the picture counts as decoration. */
  title?: string;
}

/** Badges, trophies and everything that can stand in the room. */
export function RewardArt({ id, title = '', ...rest }: RewardArtProps) {
  return <Drawing svg={rewardSvg(id)} alt={title} {...rest} />;
}
