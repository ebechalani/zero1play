/** Faces a child can choose. */
export const AVATAR_IDS = ['fox', 'cat', 'bear', 'rabbit', 'owl', 'frog', 'lion', 'penguin', 'koala', 'dragon', 'unicorn', 'octopus'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

/** Colours behind the face. */
export const AVATAR_COLORS = ['#2563EB', '#14B8A6', '#FBBF24', '#FF6B6B', '#8B5CF6', '#5CC45A', '#FF9640', '#FF8FBC'] as const;

/** Things to wear. The same keys as the rewards that unlock them. */
export const AVATAR_ACCESSORIES = ['hat-explorer', 'hat-crown', 'hat-wizard', 'hat-astronaut', 'headphones-star', 'glasses-round', 'scarf-rainbow'] as const;
export type AvatarAccessory = (typeof AVATAR_ACCESSORIES)[number];

export { avatarSvg, type AvatarLook } from './draw.ts';
