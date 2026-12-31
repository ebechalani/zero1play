// A light bulb and a telegraph key, as big toys.

/** A bulb. What glows inside is a Zero when it is off, and a One when it is on. */
export const Bulb = ({ isOn, className }: { isOn: boolean; className?: string }) => (
  <svg viewBox="0 0 120 132" className={className} data-on={isOn || undefined} aria-hidden>
    <circle cx="60" cy="56" r="60" fill="url(#codes-halo)" className="codes-halo" />
    <rect x="42" y="92" width="36" height="34" rx="9" fill="url(#codes-metal)" />
    <path d="M42 106H78M42 116H78" stroke="#6d7bb0" strokeWidth="3.4" opacity=".55" />
    <path d="M60 10C35 10 16 29 16 53C16 75 34 81 41 97H79C86 81 104 75 104 53C104 29 85 10 60 10Z" fill="url(#codes-glass-off)" />
    <g className="codes-light">
      <path d="M60 10C35 10 16 29 16 53C16 75 34 81 41 97H79C86 81 104 75 104 53C104 29 85 10 60 10Z" fill="url(#codes-glass-on)" />
      <rect x="53.5" y="36" width="13" height="42" rx="6.5" fill="#fff" />
    </g>
    <ellipse cx="60" cy="57" rx="13" ry="19" fill="none" stroke="#6d7bb0" strokeWidth="7" opacity=".6" className="codes-zero" />
    <ellipse cx="38" cy="33" rx="13" ry="7" fill="#fff" opacity=".75" transform="rotate(-38 38 33)" />
  </svg>
);

/** The key of a telegraph. Pressed, its lever goes down and the bulb behind it shines. */
export const TelegraphKey = ({ isDown }: { isDown: boolean }) => (
  <svg viewBox="0 0 220 168" className="codes-telegraph" data-down={isDown || undefined} aria-hidden>
    <ellipse cx="112" cy="158" rx="104" ry="9" fill="#1e2a5a" opacity=".18" />
    <rect x="6" y="122" width="208" height="36" rx="18" fill="#8e5a34" />
    <rect x="6" y="116" width="208" height="34" rx="17" fill="url(#codes-wood)" />
    <rect x="20" y="121" width="70" height="6" rx="3" fill="#fff" opacity=".4" />
    <rect x="44" y="105" width="38" height="14" rx="7" fill="url(#codes-metal)" />
    <rect x="128" y="74" width="20" height="48" rx="10" fill="url(#codes-metal)" />
    <g transform="translate(150 38) scale(.62)">
      <Glass isOn={isDown} />
    </g>
    <g className="codes-lever">
      <rect x="54" y="78" width="16" height="30" rx="7" fill="url(#codes-metal)" />
      <rect x="34" y="74" width="122" height="17" rx="8.5" fill="url(#codes-brass)" />
      <rect x="80" y="77" width="56" height="4" rx="2" fill="#fff" opacity=".65" />
      <circle cx="138" cy="82" r="9.5" fill="#e3eafb" />
      <circle cx="138" cy="82" r="4" fill="#7381b4" />
      <rect x="51" y="50" width="22" height="28" rx="9" fill="#a92b55" />
      <ellipse cx="62" cy="46" rx="47" ry="17" fill="#a92b55" />
      <ellipse cx="62" cy="38" rx="47" ry="19" fill="url(#codes-knob)" />
      <ellipse cx="44" cy="31" rx="17" ry="5" fill="#fff" opacity=".6" transform="rotate(-10 44 31)" />
    </g>
  </svg>
);

const Glass = ({ isOn }: { isOn: boolean }) => (
  <g data-on={isOn || undefined} className="codes-bulb-in">
    <circle cx="60" cy="56" r="60" fill="url(#codes-halo)" className="codes-halo" />
    <rect x="42" y="88" width="36" height="42" rx="9" fill="url(#codes-metal)" />
    <circle cx="60" cy="52" r="43" fill="url(#codes-glass-off)" />
    <circle cx="60" cy="52" r="43" fill="url(#codes-glass-on)" className="codes-light" />
    <ellipse cx="44" cy="33" rx="12" ry="7" fill="#fff" opacity=".75" transform="rotate(-38 44 33)" />
  </g>
);
