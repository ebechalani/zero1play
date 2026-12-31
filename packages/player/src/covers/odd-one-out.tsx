import { Scene, type EngineCover } from './parts.tsx';

const Cover = () => (
  <Scene>
    <circle cx="60" cy="40" r="20" fill="#2563EB" />
  </Scene>
);

export const cover: EngineCover = { icon: 'odd-one-out', Cover };
