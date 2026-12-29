import type { MusikInstrumentDefinition, MusikInstrumentKind } from './types';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const MUSIK_INSTRUMENT_SVGS: Record<MusikInstrumentKind, string> = {
  kendang: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <!-- Shadow -->
      <ellipse cx="90" cy="132" rx="64" ry="11" fill="#C97A40" opacity="0.22"/>
      <!-- Drum body -->
      <path d="M36 52 C42 28 138 28 144 52 L134 114 C126 130 54 130 46 114 Z" fill="#E86A33" stroke="#7A3114" stroke-width="5" stroke-linejoin="round"/>
      <!-- Warm wooden highlight -->
      <path d="M52 56 C58 42 74 42 76 58 L72 110 C64 114 54 110 50 104 Z" fill="#FF9259" opacity="0.45"/>
      <!-- Zigzag rope lacing -->
      <path d="M40 58 L56 112 L72 56 L90 116 L108 56 L124 112 L140 58" fill="none" stroke="#FFF3D1" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Gold trim bands -->
      <path d="M44 108 Q90 124 136 108" fill="none" stroke="#FFD166" stroke-width="7" stroke-linecap="round"/>
      <!-- Top drumhead -->
      <ellipse cx="90" cy="50" rx="54" ry="22" fill="#FFF4D6" stroke="#7A3114" stroke-width="5"/>
      <ellipse cx="90" cy="50" rx="38" ry="14" fill="#FFE6B3" stroke="#E0A95B" stroke-width="2.5"/>
      <!-- Drumsticks -->
      <g transform="rotate(-24 58 34)">
        <rect x="26" y="30" width="54" height="9" rx="4.5" fill="#D48C46" stroke="#6E3B16" stroke-width="3.5"/>
        <circle cx="80" cy="34.5" r="10.5" fill="#FF6B6B" stroke="#6E3B16" stroke-width="3.5"/>
      </g>
      <g transform="rotate(22 122 34)">
        <rect x="100" y="30" width="54" height="9" rx="4.5" fill="#D48C46" stroke="#6E3B16" stroke-width="3.5"/>
        <circle cx="100" cy="34.5" r="10.5" fill="#FFD166" stroke="#6E3B16" stroke-width="3.5"/>
      </g>
    </svg>
  `),
  xilofon: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <ellipse cx="90" cy="133" rx="70" ry="10" fill="#5A4228" opacity="0.18"/>
      <!-- Wooden frame rails -->
      <path d="M22 52 L158 64 L158 76 L22 66 Z" fill="#C98A4B" stroke="#6E411A" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M22 106 L158 96 L158 108 L22 118 Z" fill="#C98A4B" stroke="#6E411A" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Rainbow bars -->
      <rect x="26" y="34" width="22" height="94" rx="10" fill="#FF6B6B" stroke="#7A2222" stroke-width="4.5"/>
      <rect x="52" y="40" width="22" height="84" rx="10" fill="#FF9F43" stroke="#854510" stroke-width="4.5"/>
      <rect x="78" y="46" width="22" height="74" rx="10" fill="#FFD166" stroke="#8A620F" stroke-width="4.5"/>
      <rect x="104" y="52" width="22" height="64" rx="10" fill="#52C488" stroke="#1E6B43" stroke-width="4.5"/>
      <rect x="130" y="58" width="22" height="54" rx="10" fill="#4EA8DE" stroke="#1D5982" stroke-width="4.5"/>
      <!-- Screws / rivets -->
      <circle cx="37" cy="48" r="3.5" fill="#FFFDF5"/><circle cx="37" cy="114" r="3.5" fill="#FFFDF5"/>
      <circle cx="63" cy="54" r="3.5" fill="#FFFDF5"/><circle cx="63" cy="110" r="3.5" fill="#FFFDF5"/>
      <circle cx="89" cy="59" r="3.5" fill="#FFFDF5"/><circle cx="89" cy="107" r="3.5" fill="#FFFDF5"/>
      <circle cx="115" cy="64" r="3.5" fill="#FFFDF5"/><circle cx="115" cy="103" r="3.5" fill="#FFFDF5"/>
      <circle cx="141" cy="69" r="3.5" fill="#FFFDF5"/><circle cx="141" cy="99" r="3.5" fill="#FFFDF5"/>
      <!-- Mallet -->
      <g transform="rotate(-32 106 32)">
        <rect x="72" y="26" width="58" height="8" rx="4" fill="#F2C27B" stroke="#6E411A" stroke-width="3.5"/>
        <circle cx="72" cy="30" r="10.5" fill="#9775FA" stroke="#4D2F9E" stroke-width="3.5"/>
      </g>
    </svg>
  `),
  gitar: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <ellipse cx="86" cy="134" rx="56" ry="10" fill="#8C4E19" opacity="0.2"/>
      <g transform="rotate(-30 90 78)">
        <!-- Neck -->
        <rect x="92" y="64" width="66" height="16" rx="5" fill="#8C5327" stroke="#4A270E" stroke-width="4.5"/>
        <!-- Headstock -->
        <rect x="148" y="59" width="22" height="26" rx="6" fill="#C97636" stroke="#4A270E" stroke-width="4.5"/>
        <circle cx="155" cy="56" r="4" fill="#FFD166" stroke="#4A270E" stroke-width="2.5"/>
        <circle cx="164" cy="56" r="4" fill="#FFD166" stroke="#4A270E" stroke-width="2.5"/>
        <circle cx="155" cy="88" r="4" fill="#FFD166" stroke="#4A270E" stroke-width="2.5"/>
        <circle cx="164" cy="88" r="4" fill="#FFD166" stroke="#4A270E" stroke-width="2.5"/>
        <!-- Guitar body (chunky figure-8) -->
        <path d="M52 38 C24 38 14 54 14 72 C14 90 24 106 52 106 C64 106 70 96 78 96 C88 96 98 100 104 90 C110 82 110 62 104 54 C98 44 88 48 78 48 C70 48 64 38 52 38 Z" fill="#FFB732" stroke="#7A3E0A" stroke-width="5" stroke-linejoin="round"/>
        <!-- Warm highlight -->
        <ellipse cx="42" cy="58" rx="14" ry="8" fill="#FFE28A" opacity="0.65"/>
        <!-- Soundhole -->
        <circle cx="72" cy="72" r="15" fill="#5C2E0E" stroke="#FFF4D6" stroke-width="4"/>
        <!-- Bridge -->
        <rect x="34" y="60" width="9" height="24" rx="4" fill="#5C2E0E"/>
        <!-- Strings -->
        <line x1="40" y1="67" x2="152" y2="67" stroke="#FFFDF5" stroke-width="2"/>
        <line x1="40" y1="72" x2="152" y2="72" stroke="#FFFDF5" stroke-width="2"/>
        <line x1="40" y1="77" x2="152" y2="77" stroke="#FFFDF5" stroke-width="2"/>
      </g>
    </svg>
  `),
  piano: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <ellipse cx="90" cy="134" rx="70" ry="10" fill="#2A4D8F" opacity="0.18"/>
      <!-- Chunky synth/piano case -->
      <rect x="18" y="32" width="144" height="96" rx="20" fill="#4EA8DE" stroke="#1E5B85" stroke-width="5"/>
      <!-- Top speaker dots & star accent -->
      <circle cx="38" cy="48" r="5" fill="#FFD166" stroke="#1E5B85" stroke-width="2.5"/>
      <circle cx="54" cy="48" r="5" fill="#FF6B6B" stroke="#1E5B85" stroke-width="2.5"/>
      <circle cx="70" cy="48" r="5" fill="#52C488" stroke="#1E5B85" stroke-width="2.5"/>
      <rect x="108" y="42" width="38" height="12" rx="6" fill="#2B7BB9"/>
      <!-- White keys -->
      <rect x="28" y="62" width="24" height="56" rx="7" fill="#FFFFFF" stroke="#1E5B85" stroke-width="3.5"/>
      <rect x="53" y="62" width="24" height="56" rx="7" fill="#FFFFFF" stroke="#1E5B85" stroke-width="3.5"/>
      <rect x="78" y="62" width="24" height="56" rx="7" fill="#FFFFFF" stroke="#1E5B85" stroke-width="3.5"/>
      <rect x="103" y="62" width="24" height="56" rx="7" fill="#FFFFFF" stroke="#1E5B85" stroke-width="3.5"/>
      <rect x="128" y="62" width="24" height="56" rx="7" fill="#FFFFFF" stroke="#1E5B85" stroke-width="3.5"/>
      <!-- Colorful key dots for toddlers -->
      <circle cx="40" cy="106" r="4.5" fill="#FF6B6B"/>
      <circle cx="65" cy="106" r="4.5" fill="#FF9F43"/>
      <circle cx="90" cy="106" r="4.5" fill="#FFD166"/>
      <circle cx="115" cy="106" r="4.5" fill="#52C488"/>
      <circle cx="140" cy="106" r="4.5" fill="#9775FA"/>
      <!-- Black keys -->
      <rect x="45" y="62" width="15" height="33" rx="5" fill="#3B3A54" stroke="#1E1D2E" stroke-width="2.5"/>
      <rect x="70" y="62" width="15" height="33" rx="5" fill="#3B3A54" stroke="#1E1D2E" stroke-width="2.5"/>
      <rect x="120" y="62" width="15" height="33" rx="5" fill="#3B3A54" stroke="#1E1D2E" stroke-width="2.5"/>
    </svg>
  `),
  marakas: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <ellipse cx="90" cy="134" rx="58" ry="10" fill="#B5385A" opacity="0.18"/>
      <!-- Left maraca -->
      <g transform="rotate(-26 62 76)">
        <rect x="55" y="78" width="14" height="50" rx="7" fill="#E5A95C" stroke="#6E411A" stroke-width="4"/>
        <ellipse cx="62" cy="54" rx="28" ry="33" fill="#FF6B8B" stroke="#8A1E3D" stroke-width="4.5"/>
        <path d="M36 52 Q62 66 88 52" fill="none" stroke="#FFD166" stroke-width="7" stroke-linecap="round"/>
        <circle cx="52" cy="39" r="4.5" fill="#FFFDF5"/>
        <circle cx="70" cy="37" r="4.5" fill="#FFFDF5"/>
        <circle cx="62" cy="69" r="4.5" fill="#52C488"/>
      </g>
      <!-- Right maraca -->
      <g transform="rotate(26 118 76)">
        <rect x="111" y="78" width="14" height="50" rx="7" fill="#E5A95C" stroke="#6E411A" stroke-width="4"/>
        <ellipse cx="118" cy="54" rx="28" ry="33" fill="#2BB3A3" stroke="#125E55" stroke-width="4.5"/>
        <path d="M92 52 Q118 66 144 52" fill="none" stroke="#FFD166" stroke-width="7" stroke-linecap="round"/>
        <circle cx="108" cy="39" r="4.5" fill="#FFFDF5"/>
        <circle cx="126" cy="37" r="4.5" fill="#FFFDF5"/>
        <circle cx="118" cy="69" r="4.5" fill="#FF8A5B"/>
      </g>
    </svg>
  `),
  tamborin: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
      <ellipse cx="90" cy="134" rx="58" ry="10" fill="#B57B14" opacity="0.2"/>
      <!-- Outer wooden ring -->
      <circle cx="90" cy="74" r="52" fill="#F4A926" stroke="#854E08" stroke-width="5"/>
      <!-- Drumhead center -->
      <circle cx="90" cy="74" r="38" fill="#FFF6DC" stroke="#C98212" stroke-width="4"/>
      <!-- Decorative star in center -->
      <path d="M90 52 L95.5 64 L109 65.5 L99 74.5 L101.5 88 L90 81.5 L78.5 88 L81 74.5 L71 65.5 L84.5 64 Z" fill="#FFD166" stroke="#E08E1B" stroke-width="3" stroke-linejoin="round"/>
      <!-- Shiny metallic jingles around rim -->
      <g fill="#FFE885" stroke="#854E08" stroke-width="3">
        <ellipse cx="90" cy="24" rx="11" ry="6"/>
        <ellipse cx="133" cy="49" rx="11" ry="6" transform="rotate(60 133 49)"/>
        <ellipse cx="133" cy="99" rx="11" ry="6" transform="rotate(120 133 99)"/>
        <ellipse cx="90" cy="124" rx="11" ry="6"/>
        <ellipse cx="47" cy="99" rx="11" ry="6" transform="rotate(60 47 99)"/>
        <ellipse cx="47" cy="49" rx="11" ry="6" transform="rotate(120 47 49)"/>
      </g>
      <!-- Festive ribbons -->
      <path d="M138 92 Q154 106 146 124" fill="none" stroke="#FF6B6B" stroke-width="6" stroke-linecap="round"/>
      <path d="M142 84 Q162 96 158 114" fill="none" stroke="#4EA8DE" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `),
};

export const MUSIK_INSTRUMENTS: MusikInstrumentDefinition[] = [
  {
    kind: 'kendang',
    label: 'Kendang',
    soundWord: 'Dug!',
    accentColor: '#E86A33',
    borderColor: '#F6A97A',
    bgTint: '#FFF3E8',
  },
  {
    kind: 'xilofon',
    label: 'Xilofon',
    soundWord: 'Ting!',
    accentColor: '#52C488',
    borderColor: '#88DEB1',
    bgTint: '#ECFAF2',
  },
  {
    kind: 'gitar',
    label: 'Gitar',
    soundWord: 'Jreng!',
    accentColor: '#F4A926',
    borderColor: '#F7CE76',
    bgTint: '#FFF9E4',
  },
  {
    kind: 'piano',
    label: 'Piano',
    soundWord: 'Ting-tong!',
    accentColor: '#4EA8DE',
    borderColor: '#91CCF0',
    bgTint: '#ECF7FF',
  },
  {
    kind: 'marakas',
    label: 'Marakas',
    soundWord: 'Cik-cik!',
    accentColor: '#F06595',
    borderColor: '#F8A5C2',
    bgTint: '#FFF0F5',
  },
  {
    kind: 'tamborin',
    label: 'Tamborin',
    soundWord: 'Kring!',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
  },
];
