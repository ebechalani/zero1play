// The thing that a colour is named after. A colour alone would not be enough: many children cannot
// tell all of them apart.
import { memo, type ReactNode } from 'react';
import type { ColourId } from './pools.ts';

const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" strokeLinecap="round" />;
const INK = '#1E2A5A';

const SIGNS: Record<ColourId, ReactNode> = {
  turquoise: (
    <>
      <circle cx="24" cy="31" r="11.5" fill="none" stroke="#D07413" strokeWidth="4.5" />
      <circle cx="24" cy="30" r="11.5" fill="none" stroke="#FBC53A" strokeWidth="4" />
      <ellipse cx="24.6" cy="15.5" rx="9.5" ry="8" fill="#0B7F86" />
      <ellipse cx="24" cy="14" rx="9.5" ry="8" fill="#2CC9C0" />
      <path d="M17 15c4-2 5 2 9 0s4-1 6-3" fill="none" stroke="#14938F" strokeWidth="1.5" strokeLinecap="round" />
      <Shine d="M18.5 10.5c1-1.5 2.5-2 4-2.2" />
    </>
  ),
  coral: (
    <>
      <path d="M8 42c4-5 28-5 32 0Z" fill="#C98A4B" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 40V12M24 32 13 25V15M24 27l11-6V10M24 19l-5-7M35 21l5-3M13 25l-5-3" stroke="#C23A48" strokeWidth="6" transform="translate(0.8 1.2)" />
        <path d="M24 40V12M24 32 13 25V15M24 27l11-6V10M24 19l-5-7M35 21l5-3M13 25l-5-3" stroke="#FF7A5C" strokeWidth="5.5" />
      </g>
      <Shine d="M22.5 13v8M11.8 16v5" />
    </>
  ),
  lavender: (
    <>
      <path d="M24 44V26M24 40c-6-1-9-5-10-9M24 38c5-1 8-4 9-8" fill="none" stroke="#2E9E5B" strokeWidth="3" strokeLinecap="round" />
      <g fill="#7C5FD0">
        <circle cx="20" cy="27" r="4.5" /><circle cx="28.5" cy="27" r="4.5" /><circle cx="19.5" cy="20.5" r="4.2" /><circle cx="29" cy="20.5" r="4.2" /><circle cx="21" cy="14.5" r="3.8" /><circle cx="27.5" cy="14.5" r="3.8" /><circle cx="24.3" cy="9" r="3.6" />
      </g>
      <g fill="#B9A2F2">
        <circle cx="19.3" cy="26" r="3.5" /><circle cx="27.8" cy="26" r="3.5" /><circle cx="18.9" cy="19.6" r="3.2" /><circle cx="28.3" cy="19.6" r="3.2" /><circle cx="20.4" cy="13.7" r="2.8" /><circle cx="26.9" cy="13.7" r="2.8" /><circle cx="23.7" cy="8.2" r="2.6" />
      </g>
    </>
  ),
  olive: (
    <>
      <path d="M8 10c10 0 20 6 30 18" fill="none" stroke="#8E5A34" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 12c4-8 12-8 16-6-2 6-8 10-16 6ZM28 18c6-5 12-3 14 1-4 4-10 4-14-1Z" fill="#5CA04A" />
      <ellipse cx="16.8" cy="29.5" rx="8.5" ry="11" fill="#565A18" />
      <ellipse cx="16" cy="28" rx="8.5" ry="11" fill="#9BA23A" />
      <ellipse cx="32.8" cy="36.5" rx="7" ry="8.5" fill="#565A18" />
      <ellipse cx="32" cy="35.3" rx="7" ry="8.5" fill="#858B2B" />
      <Shine d="M12 24c.8-2.5 2-3.5 3.5-4M28.5 32c.5-1.5 1.4-2.2 2.5-2.6" />
    </>
  ),
  indigo: (
    <>
      <path d="M12 6h24l4 36H27.5L24 20l-3.5 22H8Z" fill="#231A66" transform="translate(0.8 1.5)" strokeLinejoin="round" />
      <path d="M12 6h24l4 36H27.5L24 20l-3.5 22H8Z" fill="#4A3DB8" stroke="#4A3DB8" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 7.5h24v4H11.5Z" fill="#3B2E9E" />
      <path d="M13 14c4 1 6 0 7-2.5M35 14c-4 1-6 0-7-2.5M24 12v7" fill="none" stroke="#FBC53A" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2 2" />
      <circle cx="24" cy="9.5" r="1.7" fill="#FBC53A" />
      <Shine d="M13 20l-1.3 12" />
    </>
  ),
  mustard: (
    <>
      <path d="M12 16h24v20a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7Z" fill="#A86C10" transform="translate(0.8 1.2)" />
      <path d="M12 16h24v20a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7Z" fill="#E3AE1B" />
      <rect x="10" y="8" width="28" height="9" rx="3.5" fill="#C98A4B" />
      <rect x="10" y="7" width="28" height="8" rx="3.5" fill="#F2C078" />
      <circle cx="24" cy="29" r="7" fill="#FFF6DC" />
      <g fill="#A86C10"><circle cx="21.5" cy="27" r="1.5" /><circle cx="26" cy="26.5" r="1.5" /><circle cx="23" cy="31.5" r="1.5" /><circle cx="27" cy="31" r="1.5" /></g>
      <Shine d="M15.5 20v10" />
    </>
  ),
  crimson: (
    <>
      <path d="M12 20 6 16M11 28H5M13 35l-5 5M36 20l6-4M37 28h6M35 35l5 5M20 11l-4-6M28 11l4-6" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="14" r="7" fill={INK} />
      <ellipse cx="24.8" cy="28.5" rx="13.5" ry="14" fill="#7E1038" />
      <ellipse cx="24" cy="27" rx="13.5" ry="14" fill="#DC2347" />
      <path d="M24 14v27M12 23c8 3 16 3 24 0M11.5 31c8 3 17 3 25 0" fill="none" stroke="#9A1540" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="21.5" cy="11.5" r="1.4" fill="#fff" /><circle cx="26.5" cy="11.5" r="1.4" fill="#fff" />
      <Shine d="M15 22c1-3 2.5-4.5 4.5-5.5" />
    </>
  ),
  ivory: (
    <>
      <ellipse cx="10.5" cy="20" rx="8.5" ry="12" fill="#8593C4" /><ellipse cx="37.5" cy="20" rx="8.5" ry="12" fill="#8593C4" />
      <ellipse cx="11.5" cy="20" rx="5" ry="8" fill="#C9D3F0" /><ellipse cx="36.5" cy="20" rx="5" ry="8" fill="#C9D3F0" />
      <path d="M24 6c9 0 13 6 13 13s-4 10-8 11l-1 11a4 4 0 0 1-8 0l-1-11c-4-1-8-4-8-11S15 6 24 6Z" fill="#A9B7E2" />
      <path d="M21 34h6M21 38.5h6" stroke="#8593C4" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="18" cy="19" r="1.9" fill={INK} /><circle cx="30" cy="19" r="1.9" fill={INK} />
      <path d="M17 28c-2 6-5 9-9 10M31 28c2 6 5 9 9 10" fill="none" stroke="#D8BE8A" strokeWidth="6" strokeLinecap="round" transform="translate(0.5 1)" />
      <path d="M17 28c-2 6-5 9-9 10M31 28c2 6 5 9 9 10" fill="none" stroke="#FFF6DC" strokeWidth="5" strokeLinecap="round" />
      <Shine d="M16 13c1.5-2 3.5-3 6-3.2" />
    </>
  ),
  emerald: (
    <>
      <path d="M14 5h20l8 9v20l-8 9H14l-8-9V14Z" fill="#066B4B" transform="translate(0.8 1.2)" />
      <path d="M14 5h20l8 9v20l-8 9H14l-8-9V14Z" fill="#0E9B5F" />
      <path d="M17 13h14l4 4v14l-4 4H17l-4-4V17Z" fill="#3CCB87" />
      <path d="M14 5 17 13M34 5l-3 8M42 14l-7 3M42 34l-7-3M34 43l-3-8M14 43l3-8M6 34l7-3M6 14l7 3" stroke="#7BE8B1" strokeWidth="1.4" />
      <Shine d="M17 21v-2.5l2.5-2.5H25" />
    </>
  ),
  fuchsia: (
    <>
      <path d="M24 3v9" stroke="#2E9E5B" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 34v8M26 34v8M24 34v10" stroke="#FF8FBC" strokeWidth="2" strokeLinecap="round" />
      <path d="M15 22c0 10 4 14 9 14s9-4 9-14Z" fill="#6938D9" />
      <path d="M16.5 22c0 7 3 11 6 12 0-4 0-8-.5-12Z" fill="#9C7BF0" />
      <path d="M24 9c5 0 7 5 8 9s6 6 10 5c-3 5-9 6-13 2-1 4-3 6-5 6s-4-2-5-6c-4 4-10 3-13-2 4 1 9-1 10-5s3-9 8-9Z" fill="#E0399F" />
      <Shine d="M19.5 17c.5-2.5 1.5-4 3-4.8" />
    </>
  ),
  ochre: (
    <>
      <path d="M8 18c4-9 14-13 23-11s13 11 11 20-11 15-21 14S4 27 8 18Z" fill="#8A4720" transform="translate(0.8 1.5)" />
      <path d="M8 18c4-9 14-13 23-11s13 11 11 20-11 15-21 14S4 27 8 18Z" fill="#E6B27A" />
      <g fill="#C06F26" stroke="#C06F26" strokeLinecap="round">
        <circle cx="25" cy="28.5" r="6" strokeWidth="1" />
        <path d="M20 24l-3.5-6M23.5 22 22 14M27 22l1.5-8M30 24.5l4-6M19.5 30l-5.5-2" strokeWidth="3.6" fill="none" />
      </g>
      <Shine d="M12 16c2-3 4.5-5 8-6" />
    </>
  ),
  khaki: (
    <>
      <ellipse cx="24.5" cy="33" rx="21" ry="7.5" fill="#6E5F3C" />
      <ellipse cx="24" cy="31" rx="21" ry="7.5" fill="#BFB088" />
      <path d="M11 30c0-12 5-20 13-20s13 8 13 20c-6 3-20 3-26 0Z" fill="#A99A73" />
      <path d="M11.3 26c7 3 18.5 3 25.4 0l.3 4.5c-6 3-20 3-26 0Z" fill="#6E5F3C" />
      <path d="M24 10v14" stroke="#8D7E58" strokeWidth="1.6" />
      <Shine d="M15.5 21c.8-3.5 2-5.5 4-7" />
    </>
  ),
  mint: (
    <>
      <path d="M24 44V20" stroke="#1C7C61" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 28C12 32 5 26 4 18c10-3 18 1 20 10Z" fill="#2FA36B" /><path d="M24 28c12 4 19-2 20-10-10-3-18 1-20 10Z" fill="#1C8C5E" />
      <path d="M24 22C14 18 14 8 24 3c10 5 10 15 0 19Z" fill="#5FD39A" />
      <path d="M24 7v13M8 20c6 1 11 4 14 7M40 20c-6 1-11 4-14 7M20 11l4 3 4-3" fill="none" stroke="#CFF7DF" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  burgundy: (
    <>
      <path d="M22 16C16 12 14 6 16 3c4 1 7 6 7 12M25 15c0-7 3-12 7-13 2 4-1 10-6 14" fill="#5CA04A" stroke="#2E7F4A" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M24 14c10 0 16 5 16 12 0 8-10 9-13 13-1.5 2-1.5 5-3 7-1.5-2-1.5-5-3-7C18 35 8 34 8 26c0-7 6-12 16-12Z" fill="#4A0F28" transform="translate(0.8 1)" />
      <path d="M24 14c10 0 16 5 16 12 0 8-10 9-13 13-1.5 2-1.5 5-3 7-1.5-2-1.5-5-3-7C18 35 8 34 8 26c0-7 6-12 16-12Z" fill="#8E2548" />
      <path d="M12 27c5 3 9 3 13 2M36 30c-4 2-7 2-10 1.5" fill="none" stroke="#6E1B38" strokeWidth="1.5" strokeLinecap="round" />
      <Shine d="M12.5 22c1.5-2.5 4-4 7-4.5" />
    </>
  ),
};

export const Sign = memo(({ id, className }: { id: ColourId; className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    {SIGNS[id]}
  </svg>
));
