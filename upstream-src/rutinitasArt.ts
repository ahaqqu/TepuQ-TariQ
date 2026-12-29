// Clean SVG illustrations for TepuQ Rutinitas (human child hands & child face)

function svgToImage(svg: string): HTMLImageElement {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
  return img;
}

/**
 * Stylized human child hand (open palm view, fingers pointing up).
 * viewBox: 0 0 180 220
 * Palm center is roughly at (90, 126), wrist at (90, 185).
 * When side === 'left', thumb is on the right (inner side when holding both hands up, palms facing viewer).
 * When side === 'right', thumb is on the left (mirrored).
 */
function buildChildHandSvg(side: 'left' | 'right'): string {
  const mirrorTransform = side === 'right' ? 'translate(180 0) scale(-1 1)' : '';
  const cuffColor = side === 'left' ? '#5BC0EB' : '#5BC0EB';
  const cuffStroke = '#2E8BC0';
  const cuffStripe = '#FFE066';

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" width="180" height="220">
  <defs>
    <linearGradient id="skin_${side}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FCE0C4"/>
      <stop offset="65%" stop-color="#F6C89F"/>
      <stop offset="100%" stop-color="#EAB082"/>
    </linearGradient>
    <linearGradient id="palm_${side}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FBD6B6" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="#F1A78C" stop-opacity="0.45"/>
    </linearGradient>
  </defs>
  <g transform="${mirrorTransform}">
    <!-- Soft wrist & forearm -->
    <path d="M58 166 L116 166 L120 202 L54 202 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linejoin="round"/>

    <!-- Cute toddler sleeve cuff -->
    <rect x="46" y="186" width="82" height="30" rx="13"
      fill="${cuffColor}" stroke="${cuffStroke}" stroke-width="5"/>
    <rect x="53" y="196" width="68" height="7" rx="3.5" fill="${cuffStripe}" opacity="0.92"/>

    <!-- Pinky finger (far left) -->
    <path d="M38 118 C32 96, 31 66, 39 54 C45 45, 57 47, 60 58 C63 72, 62 96, 62 114 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Ring finger -->
    <path d="M58 106 C55 78, 56 42, 65 30 C72 21, 84 24, 86 36 C88 52, 85 84, 83 106 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Middle finger (tallest) -->
    <path d="M81 102 C80 70, 82 32, 91 20 C98 11, 111 14, 113 27 C115 44, 110 80, 106 104 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Index finger -->
    <path d="M103 108 C105 78, 110 44, 119 34 C126 26, 138 30, 138 43 C138 60, 130 92, 124 114 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Thumb (inner right side for left hand) -->
    <path d="M120 130 C134 116, 148 100, 158 102 C168 104, 170 116, 161 128 C151 142, 138 156, 122 162 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Main palm -->
    <path d="M40 114
             C36 138, 45 166, 66 172
             L108 172
             C128 168, 136 146, 134 124
             C132 104, 120 96, 94 96
             C64 96, 44 100, 40 114 Z"
      fill="url(#skin_${side})" stroke="#C68652" stroke-width="5" stroke-linejoin="round"/>

    <!-- Seamless palm cover to soften finger base joints -->
    <ellipse cx="86" cy="132" rx="40" ry="33" fill="url(#skin_${side})"/>
    <!-- Soft rosy palm blush -->
    <ellipse cx="88" cy="136" rx="28" ry="22" fill="url(#palm_${side})"/>

    <!-- Gentle palm creases -->
    <path d="M62 122 Q86 114 112 125" fill="none" stroke="#D39262" stroke-width="3.5" stroke-linecap="round" opacity="0.65"/>
    <path d="M104 128 Q116 142 106 158" fill="none" stroke="#D39262" stroke-width="3" stroke-linecap="round" opacity="0.55"/>

    <!-- Cute soft fingertip pads / highlights -->
    <ellipse cx="47" cy="59" rx="5.5" ry="6.5" fill="#FFEAD6" opacity="0.85"/>
    <ellipse cx="73" cy="36" rx="6" ry="7" fill="#FFEAD6" opacity="0.85"/>
    <ellipse cx="99" cy="27" rx="6.5" ry="7.5" fill="#FFEAD6" opacity="0.85"/>
    <ellipse cx="126" cy="41" rx="6" ry="7" fill="#FFEAD6" opacity="0.85"/>
    <ellipse cx="155" cy="113" rx="6.5" ry="5.5" transform="rotate(-25 155 113)" fill="#FFEAD6" opacity="0.85"/>
  </g>
</svg>`;
}

/**
 * Friendly stylized child's face for Sikat Gigi (Brushing Teeth).
 * viewBox: 0 0 360 320
 * Head center: (180, 152)
 * Eyes region: left (134, 124), right (226, 124) — drawn live on canvas for blinking & happy squints!
 * Mouth region: centered at (180, 198), width ~140, height ~64 — drawn live on canvas with brushable teeth!
 */
function buildChildFaceSvg(): string {
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 320" width="360" height="320">
  <defs>
    <linearGradient id="faceSkin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FDE2C6"/>
      <stop offset="70%" stop-color="#F8CFA8"/>
      <stop offset="100%" stop-color="#F0BC8E"/>
    </linearGradient>
    <linearGradient id="hairGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#5A3928"/>
      <stop offset="100%" stop-color="#3B2317"/>
    </linearGradient>
    <linearGradient id="shirtGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#58C4B8"/>
      <stop offset="100%" stop-color="#2FA69A"/>
    </linearGradient>
  </defs>

  <!-- Shoulders & toddler shirt -->
  <path d="M88 318 C92 276, 126 262, 180 262 C234 262, 268 276, 272 318 Z"
    fill="url(#shirtGrad)" stroke="#1F8278" stroke-width="5" stroke-linejoin="round"/>
  <!-- Shirt collar trim -->
  <path d="M144 264 Q180 288 216 264" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>

  <!-- Neck -->
  <rect x="156" y="236" width="48" height="36" rx="16"
    fill="#F2BF93" stroke="#C98856" stroke-width="4.5"/>

  <!-- Back hair volume -->
  <ellipse cx="180" cy="136" rx="120" ry="104" fill="url(#hairGrad)" stroke="#2A170E" stroke-width="5"/>

  <!-- Cute rounded ears -->
  <g>
    <circle cx="68" cy="156" r="24" fill="url(#faceSkin)" stroke="#C98856" stroke-width="5"/>
    <path d="M62 148 C56 154, 57 164, 66 166" fill="none" stroke="#D79A6D" stroke-width="4" stroke-linecap="round"/>
    <circle cx="292" cy="156" r="24" fill="url(#faceSkin)" stroke="#C98856" stroke-width="5"/>
    <path d="M298 148 C304 154, 303 164, 294 166" fill="none" stroke="#D79A6D" stroke-width="4" stroke-linecap="round"/>
  </g>

  <!-- Main child face shape (round, chubby toddler cheeks) -->
  <path d="M74 148
           C74 86, 118 54, 180 54
           C242 54, 286 86, 286 148
           C286 218, 242 256, 180 256
           C118 256, 74 218, 74 148 Z"
    fill="url(#faceSkin)" stroke="#C98856" stroke-width="5.5"/>

  <!-- Soft rosy cheeks -->
  <ellipse cx="106" cy="166" rx="22" ry="14" fill="#FF9AA2" opacity="0.48"/>
  <ellipse cx="254" cy="166" rx="22" ry="14" fill="#FF9AA2" opacity="0.48"/>

  <!-- Cute friendly bangs / front hair swoop -->
  <path d="M66 132
           C66 64, 116 32, 180 32
           C244 32, 294 64, 294 132
           C284 114, 268 100, 248 94
           C238 106, 218 112, 198 104
           C184 98, 174 88, 162 84
           C150 98, 130 108, 108 102
           C92 108, 76 118, 66 132 Z"
    fill="url(#hairGrad)" stroke="#2A170E" stroke-width="5" stroke-linejoin="round"/>

  <!-- Playful little hair tuft on top -->
  <path d="M168 34 C170 14, 194 10, 200 26 C206 16, 220 22, 214 36"
    fill="url(#hairGrad)" stroke="#2A170E" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Soft hair shine highlight -->
  <path d="M126 54 Q158 42 192 48" fill="none" stroke="#8C5F47" stroke-width="6" stroke-linecap="round" opacity="0.55"/>

  <!-- Cute little button nose -->
  <path d="M172 150 Q180 158 188 150" fill="none" stroke="#C98856" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="180" cy="147" rx="7" ry="4.5" fill="#F4B792" opacity="0.7"/>
</svg>`;
}

export interface RutinitasArtAssets {
  handLeft: HTMLImageElement;
  handRight: HTMLImageElement;
  childFace: HTMLImageElement;
}

let cachedAssets: RutinitasArtAssets | null = null;

export function getRutinitasArt(): RutinitasArtAssets {
  if (!cachedAssets) {
    cachedAssets = {
      handLeft: svgToImage(buildChildHandSvg('left')),
      handRight: svgToImage(buildChildHandSvg('right')),
      childFace: svgToImage(buildChildFaceSvg()),
    };
  }
  return cachedAssets;
}
