// Ready-made looks. Applying one replaces only the appearance (card, background,
// intro style, cursor): name, bio, links, media, music and blocks are kept.
export const TEMPLATES = [
  {
    id: 'obsidian', name: 'Obsidian', desc: 'Deep black, liquid glass and tilt on hover.',
    card: { font: 'Inter', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid', accent: '#ffffff', text: '#f5f5f7', surface: '#101014', opacity: 0.3, linksStyle: 'icons', reveal: 'blur', motion: 'tilt' },
    bg: { type: 'gradient', preset: 'obsidian', dim: 0, blur: 0 },
    intro: { style: 'minimal', anim: 'blur', font: 'Inter', color: '#ffffff', blur: 14 },
    cursor: { shape: 'glow', fx: 'trail', color: '#ffffff' },
  },
  {
    id: 'neon', name: 'Neon', desc: 'Glowing outlines, cut corners, flicker on entrance.',
    card: { font: 'Orbitron', shape: 'cut', avatarShape: 'hexagon', blurFx: 'halo', accent: '#5ef1ff', text: '#eafcff', surface: '#05070f', opacity: 0.6, linksStyle: 'icons', reveal: 'bounce', motion: 'magnet' },
    bg: { type: 'gradient', preset: 'night', dim: 0.1, blur: 0 },
    intro: { style: 'neon', anim: 'glitch', font: 'Orbitron', color: '#5ef1ff', blur: 10, glitch: 5 },
    cursor: { shape: 'pixel', fx: 'sparks', color: '#5ef1ff' },
  },
  {
    id: 'dawn', name: 'Dawn', desc: 'Pinkish gradient, elegant serif, ticket card.',
    card: { font: 'Playfair Display', shape: 'ticket', avatarShape: 'squircle', blurFx: 'frosted', accent: '#ffb3c7', text: '#fff6f8', surface: '#2a1020', opacity: 0.5, linksStyle: 'buttons', reveal: 'stagger', motion: 'sway' },
    bg: { type: 'gradient', preset: 'dusk', dim: 0.15, blur: 0 },
    intro: { style: 'editorial', anim: 'letters', font: 'DM Mono', color: '#fff6f8', blur: 8 },
    cursor: { shape: 'star', fx: 'dots', color: '#ffb3c7' },
  },
  {
    id: 'arcade', name: 'Arcade', desc: 'Pixel logo, slanted edge, levitating card.',
    card: { font: 'Space Grotesk', shape: 'slant', avatarShape: 'rounded', blurFx: 'backdrop', accent: '#f5b83d', text: '#fff7e6', surface: '#1b1408', opacity: 0.85, linksStyle: 'icons', reveal: 'slide', motion: 'float' },
    bg: { type: 'gradient', preset: 'amber', dim: 0.1, blur: 0 },
    intro: { style: 'pixel', anim: 'rise', font: 'Orbitron', color: '#f5b83d', blur: 4 },
    cursor: { shape: 'pixel', fx: 'ring', color: '#f5b83d' },
  },
  {
    id: 'frost', name: 'Frost', desc: 'Light and simple, square corners, mono font.',
    card: { font: 'DM Mono', shape: 'square', avatarShape: 'rounded', blurFx: 'vignette', accent: '#1b1b1f', text: '#141417', surface: '#ffffff', opacity: 0.55, linksStyle: 'buttons', reveal: 'fade', motion: 'none' },
    bg: { type: 'gradient', preset: 'frost', dim: 0, blur: 0 },
    intro: { style: 'editorial', anim: 'blur', font: 'DM Mono', color: '#141417', blur: 6 },
    cursor: { shape: 'arrow', fx: 'none', color: '#141417' },
  },
  {
    id: 'lagoon', name: 'Lagoon', desc: 'Deep green, coloured halo, gentle sway.',
    card: { font: 'Sora', shape: 'rounded', avatarShape: 'circle', blurFx: 'halo', accent: '#7cf5c4', text: '#effff8', surface: '#062a24', opacity: 0.5, linksStyle: 'icons', reveal: 'bounce', motion: 'sway' },
    bg: { type: 'gradient', preset: 'lagoon', dim: 0.2, blur: 0 },
    intro: { style: 'medallion', anim: 'zoom', font: 'Sora', color: '#effff8', blur: 12 },
    cursor: { shape: 'glow', fx: 'trail', color: '#7cf5c4' },
  },
  {
    id: 'slate', name: 'Slate', desc: 'Charcoal grey, blurred background and parallax.',
    card: { font: 'Manrope', shape: 'rounded', avatarShape: 'diamond', blurFx: 'backdrop', accent: '#c7d2fe', text: '#f1f3f9', surface: '#16181d', opacity: 0.8, linksStyle: 'buttons', reveal: 'slide', motion: 'parallax' },
    bg: { type: 'gradient', preset: 'slate', dim: 0.1, blur: 0 },
    intro: { style: 'minimal', anim: 'rise', font: 'Bebas Neue', color: '#f1f3f9', blur: 18 },
    cursor: { shape: 'system', fx: 'morph', color: '#c7d2fe' },
  },
  {
    id: 'poster', name: 'Poster', desc: 'Condensed title, medallion and cascading entrance.',
    card: { font: 'Bebas Neue', shape: 'cut', avatarShape: 'circle', blurFx: 'focus', accent: '#ff5d5d', text: '#fff1f1', surface: '#140606', opacity: 0.65, linksStyle: 'icons', reveal: 'stagger', motion: 'tilt' },
    bg: { type: 'gradient', preset: 'obsidian', dim: 0, blur: 0 },
    intro: { style: 'medallion', anim: 'zoom', font: 'Bebas Neue', color: '#ff5d5d', blur: 10 },
    cursor: { shape: 'emoji', emoji: '🔥', fx: 'sparks', color: '#ff5d5d' },
  },
  {
    id: 'crystal', name: 'Crystal', desc: 'Nearly transparent liquid glass over an aurora, light that follows the mouse.',
    card: { font: 'Sora', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid', accent: '#ffffff', text: '#ffffff', surface: '#ffffff', opacity: 0.12, linksStyle: 'icons', reveal: 'zoomout', motion: 'tilt' },
    bg: { type: 'gradient', preset: 'aurora', dim: 0, blur: 0 },
    intro: { style: 'minimal', anim: 'spin', font: 'Sora', color: '#ffffff', blur: 16 },
    cursor: { shape: 'ring', fx: 'spotlight', color: '#9ff5de' },
  },
  {
    id: 'sakura', name: 'Sakura', desc: 'Powder pink, liquid glass, gentle breathing and bubbles.',
    card: { font: 'Playfair Display', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid', accent: '#ffc2d9', text: '#fff5f9', surface: '#3a1028', opacity: 0.3, linksStyle: 'icons', reveal: 'pop', motion: 'breathe' },
    bg: { type: 'gradient', preset: 'sakura', dim: 0.1, blur: 0 },
    intro: { style: 'editorial', anim: 'wave', font: 'Playfair Display', color: '#fff5f9', blur: 10 },
    cursor: { shape: 'heart', fx: 'bubbles', color: '#ffc2d9' },
  },
  {
    id: 'ocean', name: 'Ocean', desc: 'Deep blue, liquid glass, bouncing drop.',
    card: { font: 'Manrope', shape: 'rounded', avatarShape: 'squircle', blurFx: 'liquid', accent: '#7fd4ff', text: '#eef9ff', surface: '#03162e', opacity: 0.35, linksStyle: 'buttons', reveal: 'drop', motion: 'float' },
    bg: { type: 'gradient', preset: 'ocean', dim: 0.1, blur: 0 },
    intro: { style: 'medallion', anim: 'spin', font: 'Manrope', color: '#eef9ff', blur: 12 },
    cursor: { shape: 'dot', fx: 'comet', color: '#7fd4ff' },
  },
  {
    id: 'aurora', name: 'Aurora', desc: 'Polar night, liquid glass and 3D flip.',
    card: { font: 'Sora', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid', accent: '#3ee6b8', text: '#eafff8', surface: '#06121f', opacity: 0.3, linksStyle: 'icons', reveal: 'flip', motion: 'tilt' },
    bg: { type: 'gradient', preset: 'aurora', dim: 0.15, blur: 0 },
    intro: { style: 'medallion', anim: 'scatter', font: 'Sora', color: '#eafff8', blur: 14 },
    cursor: { shape: 'glow', fx: 'comet', color: '#3ee6b8' },
  },
  {
    id: 'lemon', name: 'Lemon', desc: 'Tangy yellow, liquid glass, confetti on click.',
    card: { font: 'Poppins', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid', accent: '#e6f53d', text: '#fbffe0', surface: '#1a2100', opacity: 0.3, linksStyle: 'icons', reveal: 'pop', motion: 'breathe' },
    bg: { type: 'gradient', preset: 'lemon', dim: 0.1, blur: 0 },
    intro: { style: 'pixel', anim: 'wave', font: 'Poppins', color: '#e6f53d', blur: 8 },
    cursor: { shape: 'emoji', emoji: '🍋', fx: 'confetti', color: '#e6f53d' },
  },
  {
    id: 'chrome', name: 'Chrome', desc: 'Light and metallic, liquid glass, parallax.',
    card: { font: 'Inter', shape: 'square', avatarShape: 'rounded', blurFx: 'liquid', accent: '#111318', text: '#0c0d10', surface: '#ffffff', opacity: 0.25, linksStyle: 'buttons', reveal: 'zoomout', motion: 'parallax' },
    bg: { type: 'gradient', preset: 'chrome', dim: 0, blur: 0 },
    intro: { style: 'minimal', anim: 'spin', font: 'Inter', color: '#0c0d10', blur: 10 },
    cursor: { shape: 'arrow', fx: 'morph', color: '#111318' },
  },
  {
    id: 'ember', name: 'Ember', desc: 'Blazing orange, condensed title, whirling entrance.',
    card: { font: 'Bebas Neue', shape: 'cut', avatarShape: 'hexagon', blurFx: 'halo', accent: '#ff7a3d', text: '#fff1e8', surface: '#1a0700', opacity: 0.7, linksStyle: 'icons', reveal: 'spin', motion: 'magnet' },
    bg: { type: 'gradient', preset: 'ember', dim: 0.15, blur: 0 },
    intro: { style: 'neon', anim: 'glitch', font: 'Bebas Neue', color: '#ff7a3d', blur: 10, glitch: 6 },
    cursor: { shape: 'diamond', fx: 'sparks', color: '#ff7a3d' },
  },
  {
    id: 'vapor', name: 'Vapor', desc: 'Pink and purple synthwave, crosshair and pixel trail.',
    card: { font: 'Orbitron', shape: 'slant', avatarShape: 'diamond', blurFx: 'halo', accent: '#ff6ad5', text: '#fdf0ff', surface: '#1b0627', opacity: 0.6, linksStyle: 'icons', reveal: 'flip', motion: 'tilt' },
    bg: { type: 'gradient', preset: 'vapor', dim: 0.1, blur: 0 },
    intro: { style: 'neon', anim: 'scatter', font: 'Orbitron', color: '#ff6ad5', blur: 8 },
    cursor: { shape: 'crosshair', fx: 'pixels', color: '#ff6ad5' },
  },
  {
    id: 'forest', name: 'Forest', desc: 'Moss green, frosted glass, slight sway.',
    card: { font: 'Space Grotesk', shape: 'rounded', avatarShape: 'squircle', blurFx: 'frosted', accent: '#b6e39a', text: '#f1faea', surface: '#0d2012', opacity: 0.55, linksStyle: 'buttons', reveal: 'stagger', motion: 'sway' },
    bg: { type: 'gradient', preset: 'forest', dim: 0.15, blur: 0 },
    intro: { style: 'minimal', anim: 'rise', font: 'Space Grotesk', color: '#f1faea', blur: 12 },
    cursor: { shape: 'dot', fx: 'dots', color: '#b6e39a' },
  },
  {
    id: 'lavender', name: 'Lavender', desc: 'Pale mauve, ticket card, bubbles and levitation.',
    card: { font: 'Montserrat', shape: 'ticket', avatarShape: 'circle', blurFx: 'frosted', accent: '#cfc2ff', text: '#f7f4ff', surface: '#221a3a', opacity: 0.5, linksStyle: 'buttons', reveal: 'fade', motion: 'float' },
    bg: { type: 'gradient', preset: 'lavender', dim: 0.1, blur: 0 },
    intro: { style: 'editorial', anim: 'letters', font: 'Montserrat', color: '#f7f4ff', blur: 8 },
    cursor: { shape: 'star', fx: 'bubbles', color: '#cfc2ff' },
  },
  {
    id: 'terminal', name: 'Terminal', desc: 'Green on black, mono font, square corners.',
    card: { font: 'VT323', shape: 'square', avatarShape: 'rounded', blurFx: 'none', accent: '#38ff8b', text: '#c9ffd9', surface: '#000000', opacity: 0.85, linksStyle: 'buttons', reveal: 'glitch', motion: 'none' },
    bg: { type: 'gradient', preset: 'matrix', dim: 0.45, blur: 0 },
    intro: { style: 'editorial', anim: 'letters', font: 'VT323', color: '#38ff8b', blur: 4 },
    cursor: { shape: 'crosshair', fx: 'pixels', color: '#38ff8b' },
  },
  {
    id: 'galaxy', name: 'Galaxy', desc: 'Cosmic purple, slow orbit and comet.',
    card: { font: 'Exo 2', shape: 'rounded', avatarShape: 'circle', blurFx: 'frosted', accent: '#b892ff', text: '#f6f0ff', surface: '#12052e', opacity: 0.45, linksStyle: 'icons', reveal: 'zoomout', motion: 'orbit' },
    bg: { type: 'gradient', preset: 'galaxy', dim: 0.1, blur: 0 },
    intro: { style: 'neon', anim: 'tracking', font: 'Exo 2', color: '#b892ff', blur: 12 },
    cursor: { shape: 'glow', fx: 'comet', color: '#b892ff' },
  },
  {
    id: 'royal', name: 'Royal', desc: 'Ruby red, engraved capitals, majestic entrance.',
    card: { font: 'Cinzel', shape: 'cut', avatarShape: 'octagon', blurFx: 'backdrop', accent: '#f5c542', text: '#fff6e0', surface: '#1a0208', opacity: 0.8, linksStyle: 'icons', reveal: 'unfold', motion: 'float' },
    bg: { type: 'gradient', preset: 'ruby', dim: 0.2, blur: 0 },
    intro: { style: 'medallion', anim: 'zoom', font: 'Cinzel', color: '#f5c542', blur: 10 },
    cursor: { shape: 'diamond', fx: 'sparks', color: '#f5c542' },
  },
  {
    id: 'candy', name: 'Candy', desc: 'Bright pink, round shapes, elastic effects.',
    card: { font: 'Quicksand', shape: 'rounded', avatarShape: 'flower', blurFx: 'frosted', accent: '#ffd1f0', text: '#ffffff', surface: '#7a1fa2', opacity: 0.4, linksStyle: 'icons', reveal: 'elastic', motion: 'heartbeat' },
    bg: { type: 'gradient', preset: 'candy', dim: 0, blur: 0 },
    intro: { style: 'minimal', anim: 'bounce', font: 'Pacifico', color: '#ffffff', blur: 10 },
    cursor: { shape: 'heart', fx: 'hearts', color: '#ffd1f0' },
  },
  {
    id: 'glacier', name: 'Glacier', desc: 'Icy blue, liquid glass and snowflakes.',
    card: { font: 'Outfit', shape: 'rounded', avatarShape: 'hexagon', blurFx: 'liquid', accent: '#c4f1ff', text: '#f2fcff', surface: '#0a1c2e', opacity: 0.3, linksStyle: 'icons', reveal: 'drop', motion: 'wobble' },
    bg: { type: 'gradient', preset: 'glacier', dim: 0.15, blur: 0 },
    intro: { style: 'minimal', anim: 'drop', font: 'Outfit', color: '#f2fcff', blur: 14 },
    cursor: { shape: 'dot', fx: 'snow', color: '#c4f1ff' },
  },
  {
    id: 'paper', name: 'Paper', desc: 'Light and warm, serif, no movement.',
    card: { font: 'Lora', shape: 'rounded', avatarShape: 'circle', blurFx: 'none', accent: '#8a4b20', text: '#2b2118', surface: '#fbf3e4', opacity: 0.95, linksStyle: 'buttons', reveal: 'fade', motion: 'none' },
    bg: { type: 'gradient', preset: 'sand', dim: 0, blur: 0 },
    intro: { style: 'editorial', anim: 'rise', font: 'Lora', color: '#fbf3e4', blur: 8 },
    cursor: { shape: 'system', fx: 'none', color: '#8a4b20' },
  },
];

// True when the owner chose their own background (image, video, solid or custom gradient).
export const ownBackground = (bg) => bg.type !== 'gradient' || bg.preset === 'custom';

// Never touches the avatar, the logo text or image, an own background, or any content.
export function applyTemplate(profile, t) {
  Object.assign(profile.card, t.card);
  if (!ownBackground(profile.bg)) Object.assign(profile.bg, t.bg);
  Object.assign(profile.intro, t.intro);
  const { emoji, ...cursor } = t.cursor;
  Object.assign(profile.cursor, cursor);
  if (emoji && !profile.cursor.emoji) profile.cursor.emoji = emoji;
  return profile;
}
