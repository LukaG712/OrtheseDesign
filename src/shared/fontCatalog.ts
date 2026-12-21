export type OrtheseDesignFontEntry = {
  id: string
  name: string
  family: string
  style: string
  license: 'SIL OFL 1.1' | 'Apache 2.0' | 'MIT'
  googleSpec?: string
  bundled?: boolean
  sample: string
}

export const ORTHESE_DESIGN_DISPLAY_FONTS: OrtheseDesignFontEntry[] = [
  { id: 'opencode', name: 'OpenCode', family: '"OpenCode", monospace', style: 'Modular Wordmark Display', license: 'MIT', bundled: true, sample: 'opencode' },
  { id: 'syne', name: 'Syne', family: '"Syne", sans-serif', style: 'Avant-Garde Wide Display', license: 'SIL OFL 1.1', googleSpec: 'Syne:wght@700;800', sample: 'NEW ERA STUDIO' },
  { id: 'unbounded', name: 'Unbounded', family: '"Unbounded", sans-serif', style: 'Neo-Brutalist Wide Display', license: 'SIL OFL 1.1', googleSpec: 'Unbounded:wght@600;800', sample: 'HEAVY IMPACT' },
  { id: 'bebas-neue', name: 'Bebas Neue', family: '"Bebas Neue", sans-serif', style: 'Condensed Poster Sans', license: 'SIL OFL 1.1', googleSpec: 'Bebas+Neue', sample: 'STREET POSTER 01' },
  { id: 'anton', name: 'Anton', family: '"Anton", sans-serif', style: 'Ultra-Heavy Condensed Display', license: 'SIL OFL 1.1', googleSpec: 'Anton', sample: 'RAW GRAPHICS' },
  { id: 'archivo-black', name: 'Archivo Black', family: '"Archivo Black", sans-serif', style: 'Chunky Retro Grotesque', license: 'SIL OFL 1.1', googleSpec: 'Archivo+Black', sample: 'RETRO ARCHIVE' },
  { id: 'silkscreen', name: 'Silkscreen', family: '"Silkscreen", monospace', style: 'Modern Pixel Display', license: 'SIL OFL 1.1', googleSpec: 'Silkscreen:wght@400;700', sample: 'PIXEL SYSTEM_09' },
  { id: 'orbitron', name: 'Orbitron', family: '"Orbitron", sans-serif', style: 'Cyber / Y2K Tech Display', license: 'SIL OFL 1.1', googleSpec: 'Orbitron:wght@700;900', sample: 'CHROME CORE 2099' },
  { id: 'chakra-petch', name: 'Chakra Petch', family: '"Chakra Petch", sans-serif', style: 'Sharp Industrial Display', license: 'SIL OFL 1.1', googleSpec: 'Chakra+Petch:wght@600;700', sample: 'MECHA PROTOCOL' },
  { id: 'bungee', name: 'Bungee', family: '"Bungee", sans-serif', style: 'Streetwear Block Display', license: 'SIL OFL 1.1', googleSpec: 'Bungee', sample: 'DROP EDITION' },
  { id: 'permanent-marker', name: 'Permanent Marker', family: '"Permanent Marker", cursive', style: 'Raw Street Handwritten', license: 'Apache 2.0', googleSpec: 'Permanent+Marker', sample: 'Handwritten Tag!' },
  { id: 'rock-salt', name: 'Rock Salt', family: '"Rock Salt", cursive', style: 'Rough Brush Handwritten', license: 'Apache 2.0', googleSpec: 'Rock+Salt', sample: 'ROUGH SKETCH' },
  { id: 'space-grotesk', name: 'Space Grotesk', family: '"Space Grotesk", sans-serif', style: 'Modern Studio Geometric', license: 'SIL OFL 1.1', googleSpec: 'Space+Grotesk:wght@500;700', sample: 'Orthese Design' },
  { id: 'rubik-glitch', name: 'Rubik Glitch', family: '"Rubik Glitch", system-ui', style: 'Distressed Glitch Display', license: 'SIL OFL 1.1', googleSpec: 'Rubik+Glitch', sample: 'SIGNAL NOISE' },
  { id: 'rubik-dirt', name: 'Rubik Dirt', family: '"Rubik Dirt", system-ui', style: 'Gritty Textured Poster', license: 'SIL OFL 1.1', googleSpec: 'Rubik+Dirt', sample: 'RAW CONCRETE' },
  { id: 'rubik-mono-one', name: 'Rubik Mono One', family: '"Rubik Mono One", monospace', style: 'Heavy Brutalist Block', license: 'SIL OFL 1.1', googleSpec: 'Rubik+Mono+One', sample: 'BRUTAL BLOCK' },
  { id: 'black-ops-one', name: 'Black Ops One', family: '"Black Ops One", system-ui', style: 'Streetwear Military Stencil', license: 'SIL OFL 1.1', googleSpec: 'Black+Ops+One', sample: 'UNIT ZERO 09' },
  { id: 'faster-one', name: 'Faster One', family: '"Faster One", system-ui', style: 'Bold Retro Slanted Display', license: 'SIL OFL 1.1', googleSpec: 'Faster+One', sample: 'OVERDRIVE 99' },
  { id: 'sedgwick-ave-display', name: 'Sedgwick Ave Display', family: '"Sedgwick Ave Display", cursive', style: 'Raw Street Graffiti Tag', license: 'SIL OFL 1.1', googleSpec: 'Sedgwick+Ave+Display', sample: 'Night Shift Tag' },
  { id: 'micro-5', name: 'Micro 5', family: '"Micro 5", monospace', style: 'Ultra-Crisp Modern Pixel', license: 'SIL OFL 1.1', googleSpec: 'Micro+5', sample: 'ARCADE MODE 01' },
  { id: 'big-shoulders-display', name: 'Big Shoulders Display', family: '"Big Shoulders Display", sans-serif', style: 'Tall Condensed Poster Sans', license: 'SIL OFL 1.1', googleSpec: 'Big+Shoulders+Display:wght@800;900', sample: 'HEAVY INDUSTRY' },
  { id: 'climate-crisis', name: 'Climate Crisis', family: '"Climate Crisis", sans-serif', style: 'Extreme Ultra-Bold Poster', license: 'SIL OFL 1.1', googleSpec: 'Climate+Crisis', sample: 'MAXIMUM MASS' },
  { id: 'dela-gothic-one', name: 'Dela Gothic One', family: '"Dela Gothic One", sans-serif', style: 'Chunky Streetwear Gothic', license: 'SIL OFL 1.1', googleSpec: 'Dela+Gothic+One', sample: 'TOKYO DROP 04' }
]

const FONT_LINK_ID = 'frontwork-display-fonts-css'

export function buildGoogleFontsUrl(): string {
  const families = ORTHESE_DESIGN_DISPLAY_FONTS.filter((f) => Boolean(f.googleSpec))
    .map((f) => `family=${f.googleSpec}`)
    .join('&')
  return `https://fonts.googleapis.com/css2?${families}&display=swap`
}

export function ensureDisplayFontsLoaded(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(FONT_LINK_ID)) return
  const link = document.createElement('link')
  link.id = FONT_LINK_ID
  link.rel = 'stylesheet'
  link.href = buildGoogleFontsUrl()
  document.head.appendChild(link)
}
