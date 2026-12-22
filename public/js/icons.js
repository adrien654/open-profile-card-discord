// Monochrome icons (24px grid). Brand marks are simplified glyphs
// used only to identify the destination of a link.
// f: filled path(s) · s: stroked markup · vb: custom viewBox

const F = (d, vb) => ({ f: d, vb });
const S = (m) => ({ s: m });

export const APPS = {
  github: { name: 'GitHub', url: 'https://github.com/{}', ...F('M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z', '0 0 16 16') },
  discord: { name: 'Discord', url: 'https://discord.com/users/{}', ...F('M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.05 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.22-1.99a.08.08 0 0 0-.04-.1 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1 0-.12l.37-.3a.07.07 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.07.07 0 0 1 .08.01l.37.3a.08.08 0 0 1 0 .12c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.1c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.05c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z') },
  x: { name: 'X', url: 'https://x.com/{}', ...F('M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12Z') },
  instagram: { name: 'Instagram', url: 'https://instagram.com/{}', ...S('<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none"/>') },
  tiktok: { name: 'TikTok', url: 'https://www.tiktok.com/@{}', ...F('M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03a10.7 10.7 0 0 1-5.82-1.9c-.01 2.92.01 5.84-.02 8.75a7.64 7.64 0 0 1-1.35 3.94 7.45 7.45 0 0 1-5.91 3.21 7.29 7.29 0 0 1-4.08-1.03 7.54 7.54 0 0 1-3.65-5.71c-.02-.5-.03-1-.01-1.49a7.53 7.53 0 0 1 8.73-6.68c.02 1.48-.04 2.96-.04 4.44a3.43 3.43 0 0 0-4.38 2.12c-.21.51-.15 1.07-.14 1.61a3.4 3.4 0 0 0 6.27 1.26c.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z') },
  youtube: { name: 'YouTube', url: 'https://youtube.com/@{}', ...F('M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6Z') },
  twitch: { name: 'Twitch', url: 'https://twitch.tv/{}', ...F('M4.3 1 2 5.6v15.2h5.2V24h2.9l2.9-3.2h4.3L23 15V1Zm16.6 13-3.6 3.6h-5l-3 2.9v-2.9H5.1V3h15.8ZM17.3 6.6h-2.1v6h2.1Zm-5.7 0H9.5v6h2.1Z') },
  kick: { name: 'Kick', url: 'https://kick.com/{}', ...F('M3 3h6v5h2V6h2V3h6v6h-2v2h-2v2h2v2h2v6h-6v-3h-2v-2H9v5H3Z') },
  spotify: { name: 'Spotify', url: 'https://open.spotify.com/user/{}', ...S('<circle cx="12" cy="12" r="10"/><path d="M6.8 9.4c3.6-1 7.7-.7 10.6 1.1M7.4 12.7c3-.8 6.2-.5 8.7 1M8 15.9c2.3-.6 4.6-.4 6.5.8"/>') },
  soundcloud: { name: 'SoundCloud', url: 'https://soundcloud.com/{}', ...S('<path d="M2 15.5v-2.5M5 16.5v-5.5M8 16.5V9M11 16.5V7.5"/><path d="M14 16.5V7.6a5 5 0 0 1 8 3.4 2.8 2.8 0 0 1-.6 5.5Z"/>') },
  applemusic: { name: 'Apple Music', url: '', ...S('<rect x="2.5" y="2.5" width="19" height="19" rx="5"/><path d="M10 16.5V8l6.5-1.5v8"/><circle cx="8.6" cy="16.6" r="1.6"/><circle cx="15.1" cy="14.9" r="1.6"/>') },
  deezer: { name: 'Deezer', url: '', ...F('M2 17h4v2H2Zm5 0h4v2H7Zm5 0h4v2h-4Zm5 0h4v2h-4ZM7 14h4v2H7Zm5 0h4v2h-4Zm5 0h4v2h-4Zm-5-3h4v2h-4Zm5 0h4v2h-4Zm0-3h4v2h-4Zm0-3h4v2h-4Z') },
  bandcamp: { name: 'Bandcamp', url: 'https://{}.bandcamp.com', ...F('M0 18.75 7.44 5.25H24l-7.44 13.5Z') },
  steam: { name: 'Steam', url: 'https://steamcommunity.com/id/{}', ...F('M11.98 0C5.68 0 .51 4.86.02 11.04l6.43 2.66a3.38 3.38 0 0 1 2.1-.58l2.86-4.14v-.06a4.52 4.52 0 1 1 4.52 4.53h-.1l-4.08 2.9v.16a3.39 3.39 0 0 1-6.72.67L.44 15.27A12 12 0 1 0 11.98 0ZM7.54 18.21l-1.47-.61a2.55 2.55 0 0 0 4.65-.12 2.55 2.55 0 0 0-3.25-3.36l1.52.63a1.87 1.87 0 0 1-1.45 3.46Zm11.42-9.3a3.02 3.02 0 1 0-6.04 0 3.02 3.02 0 0 0 6.04 0Zm-5.28 0a2.27 2.27 0 1 1 4.53 0 2.27 2.27 0 0 1-4.53 0Z') },
  xbox: { name: 'Xbox', url: '', ...S('<circle cx="12" cy="12" r="10"/><path d="M5.5 5.6c3.2 1.2 6.6 5.2 9.6 11.6M18.5 5.6c-3.2 1.2-6.6 5.2-9.6 11.6"/>') },
  roblox: { name: 'Roblox', url: 'https://www.roblox.com/users/{}/profile', ...F('M5.2 1.5 1.5 18.8l17.3 3.7 3.7-17.3Zm8.9 13.1-4.6-1 1-4.6 4.6 1Z') },
  reddit: { name: 'Reddit', url: 'https://reddit.com/user/{}', ...S('<ellipse cx="12" cy="14" rx="8.5" ry="5.8"/><path d="M12 8.2 13.2 3.6l3.8.9"/><circle cx="18.3" cy="4.9" r="1.3"/><circle cx="9" cy="13.4" r=".9" fill="currentColor"/><circle cx="15" cy="13.4" r=".9" fill="currentColor"/><path d="M9.4 16.4c1.6 1 3.6 1 5.2 0"/>') },
  linkedin: { name: 'LinkedIn', url: 'https://linkedin.com/in/{}', ...F('M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56Z') },
  telegram: { name: 'Telegram', url: 'https://t.me/{}', ...F('M21.9 3.6 2.7 11c-1.3.5-1.3 1.3-.2 1.6l4.9 1.5 1.9 5.8c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.4-2.3 5 3.7c.9.5 1.6.2 1.8-.9l3.3-15.4c.3-1.3-.5-1.9-1.6-1.4ZM9 13.8l9.4-5.9c.4-.3.9-.1.5.2l-7.8 7-.3 3.3Z') },
  whatsapp: { name: 'WhatsApp', url: 'https://wa.me/{}', ...S('<path d="M3.2 20.8 4.7 16A9 9 0 1 1 8 19.4Z"/><path d="M9 8.3c-.2 3.6 3.1 6.9 6.7 6.7l.8-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2Z"/>') },
  snapchat: { name: 'Snapchat', url: 'https://snapchat.com/add/{}', ...S('<path d="M12 3c3 0 5 2.2 5 5.2v2.3l1.8-.5c.6 0 .8.7.3 1l-2 1c.6 1.8 2 3 3.6 3.4.4.1.4.6 0 .8-.9.4-2 .5-2.4.8-.2.4-.1 1-.6 1.1-1 .1-1.8-.3-2.9.4-.8.5-1.6 1.2-2.8 1.2s-2-.7-2.8-1.2c-1.1-.7-1.9-.3-2.9-.4-.5-.1-.4-.7-.6-1.1-.4-.3-1.5-.4-2.4-.8-.4-.2-.4-.7 0-.8 1.6-.4 3-1.6 3.6-3.4l-2-1c-.5-.3-.3-1 .3-1l1.8.5V8.2C7 5.2 9 3 12 3Z"/>') },
  pinterest: { name: 'Pinterest', url: 'https://pinterest.com/{}', ...S('<circle cx="12" cy="12" r="10"/><path d="M10.6 20.6 12.3 13M9.6 10.2c.4-2.6 5-3.4 6.1-.6.9 2.4-.7 5.2-3 5.2-1.3 0-2-.9-1.7-2"/>') },
  bluesky: { name: 'Bluesky', url: 'https://bsky.app/profile/{}', ...F('M5.2 3.6C7.9 5.6 10.8 9.7 12 12c1.2-2.3 4.1-6.4 6.8-8.4 1.9-1.4 5.1-2.6 5.1 1 0 .7-.4 6-.7 6.8-.9 3-4 3.8-6.7 3.3 4.8.8 6 3.5 3.4 6.2-5 5.1-7.1-1.3-7.7-2.9l-.2-.6-.2.6c-.6 1.6-2.7 8-7.7 2.9-2.6-2.7-1.4-5.4 3.4-6.2-2.7.5-5.8-.3-6.7-3.3C.5 10.6.1 5.3.1 4.6c0-3.6 3.2-2.4 5.1-1Z') },
  threads: { name: 'Threads', url: 'https://threads.net/@{}', ...S('<path d="M16.8 11.3c-.6-2.7-2.5-4-4.9-4-3 0-5 2.2-5 5s2 5 5 5c2 0 3.3-1.1 3.6-2.7.4-2.2-1.5-3.3-4-3-1.8.2-2.8 1.2-2.6 2.4.2 1.3 1.8 1.9 3.3 1.5 2.4-.6 3.3-3.5 2.6-6.4"/><path d="M20.5 8.4C19.3 4.8 16.2 2.5 12 2.5 6.5 2.5 3 6.1 3 12s3.5 9.5 9 9.5c3.3 0 5.7-1.3 7-3.6"/>') },
  facebook: { name: 'Facebook', url: 'https://facebook.com/{}', ...F('M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z') },
  dribbble: { name: 'Dribbble', url: 'https://dribbble.com/{}', ...S('<circle cx="12" cy="12" r="10"/><path d="M7.5 3.2c4 4.6 7.2 11 8.6 17.8M2.3 10.2c6.3.4 12.3-.9 17.1-5.3M4.8 18.7c3.6-4.4 9.5-6.2 17-4.5"/>') },
  patreon: { name: 'Patreon', url: 'https://patreon.com/{}', ...F('M15.4 2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2ZM2 22h3.6V2H2Z') },
  kofi: { name: 'Ko-fi', url: 'https://ko-fi.com/{}', ...S('<path d="M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z"/><path d="M17 9.5h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M10 11.2c-.6-.9-2.3-.6-2 .7.2.8 2 2.1 2 2.1s1.8-1.3 2-2.1c.3-1.3-1.4-1.6-2-.7Z"/>') },
  paypal: { name: 'PayPal', url: 'https://paypal.me/{}', ...F('M7.1 21.3H3.7L6.8 2.7h7c3.6 0 5.5 2 4.9 5.2-.7 4-3.5 5.6-7.2 5.6H9.4Zm3.4-15.3-.9 5h1.6c1.9 0 3.2-.8 3.5-2.7.2-1.5-.7-2.3-2.4-2.3Z') },
  letterboxd: { name: 'Letterboxd', url: 'https://letterboxd.com/{}', ...F('M6 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Zm6 0a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Zm6 0a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z') },
  email: { name: 'E-mail', url: 'mailto:{}', ...S('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>') },
  website: { name: 'Website', url: 'https://{}', ...S('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c2.8 3 4 6.4 4 10s-1.2 7-4 10c-2.8-3-4-6.4-4-10s1.2-7 4-10Z"/>') },
};

export const LINK_ICONS = {
  link: S('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>'),
  globe: APPS.website,
  mail: APPS.email,
  heart: S('<path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.3 12 20 12 20Z"/>'),
  star: S('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z"/>'),
  sparkle: S('<path d="M12 3c.6 4.5 2.4 6.3 7 7-4.6.7-6.4 2.5-7 7-.6-4.5-2.4-6.3-7-7 4.6-.7 6.4-2.5 7-7ZM19 16c.3 1.8 1 2.6 2.5 3-1.5.4-2.2 1.2-2.5 3-.3-1.8-1-2.6-2.5-3 1.5-.4 2.2-1.2 2.5-3Z"/>'),
  music: S('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  play: S('<circle cx="12" cy="12" r="10"/><path d="m10 8.5 5.5 3.5-5.5 3.5Z"/>'),
  cart: S('<path d="M3 4h2.5l2 11h11l2-8H7"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
  code: S('<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>'),
  camera: S('<path d="M3 8h4l2-3h6l2 3h4v11H3Z"/><circle cx="12" cy="13" r="3.5"/>'),
  book: S('<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5Zm0 15A1.5 1.5 0 0 0 5.5 21H20"/>'),
  chat: S('<path d="M4 5h16v11H9l-5 4Z"/>'),
  phone: S('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  pin: S('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  gift: S('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1-3-5-4-5-1.5S12 8 12 8Zm0 0c1-3 5-4 5-1.5S12 8 12 8Z"/>'),
  coffee: S('<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>'),
  game: S('<path d="M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-3a4 4 0 0 1 4-4Z"/><path d="M7 10.5v3.5M5.3 12.2h3.4"/><circle cx="16.5" cy="12" r=".9" fill="currentColor"/>'),
};

export const BADGE_ICONS = {
  code: LINK_ICONS.code,
  design: S('<path d="m12 3 7 7-7 11-7-11Z"/><circle cx="12" cy="11" r="1.6"/><path d="M12 12.6V21"/>'),
  music: LINK_ICONS.music,
  art: S('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.2-1.7-.4-1 .3-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5-4-10-9-10Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15.5" cy="7.5" r="1"/>'),
  game: LINK_ICONS.game,
  photo: LINK_ICONS.camera,
  video: S('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>'),
  stream: S('<circle cx="12" cy="12" r="2"/><path d="M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>'),
  write: S('<path d="m4 20 4-1 11-11-3-3L5 16Z"/><path d="m14 7 3 3"/>'),
  study: S('<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>'),
  cube: S('<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5M12 12v10"/>'),
  book: LINK_ICONS.book,
  coffee: LINK_ICONS.coffee,
  heart: LINK_ICONS.heart,
  star: LINK_ICONS.star,
  cat: S('<path d="M4 4l4 3h8l4-3v9a8 8 0 0 1-16 0Z"/><path d="M9 12v.5M15 12v.5M10.500 16q1.500 1.200 3 0"/>'),
  plane: S('<path d="M21 3 3 10.500l6.500 3L13 21Z"/><path d="M9.500 13.500 21 3"/>'),
  chef: S('<path d="M7 13a4 4 0 1 1 1-7.700 4.500 4.500 0 0 1 8 0A4 4 0 1 1 17 13v7H7Z"/><path d="M7 16.500h10"/>'),
  anime: S('<circle cx="12" cy="12" r="9"/><path d="M7 11q1.500-2 3 0M14 11q1.500-2 3 0M9 15q3 2.500 6 0"/>'),
  shield: S('<path d="M12 3 4 6v6c0 5 3.500 7.500 8 9 4.500-1.500 8-4 8-9V6Z"/><path d="m9 12 2 2 4-4"/>'),
  bot: S('<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4M9 13v1M15 13v1M2 12v3M22 12v3"/>'),
  server: S('<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.500h.01M8 16.500h.01"/>'),
  mic: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  sport: S('<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>'),
};

export const UI = {
  play: F('M7 4.5v15l12.5-7.5Z'),
  pause: F('M6 4h4.5v16H6Zm7.5 0H18v16h-4.5Z'),
  prev: F('M6 5h2.5v14H6Zm3.5 7L19 5v14Z'),
  next: F('M15.5 5H18v14h-2.5ZM14.5 12 5 19V5Z'),
  volume: S('<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: S('<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="m17 9.5 5 5M22 9.5l-5 5"/>'),
  down: S('<path d="m6 9 6 6 6-6"/>'),
  up: S('<path d="m6 15 6-6 6 6"/>'),
  grip: F('M9 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM9 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM9 16a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z'),
  trash: S('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  plus: S('<path d="M12 5v14M5 12h14"/>'),
  close: S('<path d="m6 6 12 12M18 6 6 18"/>'),
  check: S('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  upload: S('<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>'),
  external: S('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),
  desktop: S('<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  mobile: S('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  replay: S('<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7"/>'),
  copy: S('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  logout: S('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'),
  home: S('<rect x="3" y="3" width="7.5" height="9" rx="2"/><rect x="13.5" y="3" width="7.5" height="5" rx="2"/><rect x="3" y="15" width="7.5" height="6" rx="2"/><rect x="13.5" y="11" width="7.5" height="10" rx="2"/>'),
  layers: S('<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>'),
  user: S('<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.4-3.6 4.4-5.5 8-5.5s6.6 1.9 8 5.5"/>'),
  image: S('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  door: S('<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18"/><circle cx="15" cy="12.5" r="1" fill="currentColor"/>'),
  card: S('<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="9" r="2.5"/><path d="M8.5 15h7M9.5 18h5"/>'),
  drop: S('<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12Z"/>'),
  wave: S('<path d="M3 12c2.5-5 5.5-5 8 0s5.5 5 8 0M3 18c2.5-3 5.5-3 8 0s5.5 3 8 0"/>'),
  pointer: S('<path d="m5 3 14 7-6 2-2 6Z"/>'),
  page: S('<path d="M6 3h9l4 4v14H6Z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>'),
  cog: S('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'),
  arrow: S('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  eye: S('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  undo: S('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  redo: S('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
  spotify: S('<circle cx="12" cy="12" r="9.5"/><path d="M7.5 9.5c3.2-1 6.6-.7 9.5.9M8 12.8c2.6-.8 5.3-.5 7.6.8M8.6 15.8c2-.6 4-.4 5.8.6"/>'),
};

export function svg(def, cls = 'ico') {
  if (!def) return '';
  if (def.f) return `<svg class="${cls}" viewBox="${def.vb || '0 0 24 24'}" aria-hidden="true" fill="currentColor"><path d="${def.f}"/></svg>`;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${def.s}</svg>`;
}

// Returns markup for a link's icon (app glyph, chosen glyph, or uploaded image).
export function linkIconHtml(l) {
  if (l.iconMedia) return `<img class="ico ico-img" src="/m/${l.iconMedia}" alt="" loading="lazy">`;
  if (l.kind === 'app' && APPS[l.app]) return svg(APPS[l.app]);
  return svg(LINK_ICONS[l.icon] || LINK_ICONS.link);
}
