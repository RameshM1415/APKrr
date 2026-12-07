import type {AppItem} from '../types';

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makeVectorAppIcon(bgFrom: string, bgTo: string, accent: string, innerPaths: string): string {
  return svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgFrom}"/>
          <stop offset="100%" stop-color="${bgTo}"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="56" fill="url(#g)"/>
      <rect x="6" y="6" width="244" height="244" rx="50" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="4"/>
      <g stroke="${accent}" fill="none" stroke-linecap="round" stroke-linejoin="round">${innerPaths}</g>
    </svg>
  `);
}

function makePhoneScreenshot(
  title: string,
  subtitle: string,
  accent: string,
  bgTop: string,
  bgBottom: string,
  cards: [string, string, string]
): string {
  return svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bgTop}"/>
          <stop offset="100%" stop-color="${bgBottom}"/>
        </linearGradient>
      </defs>
      <rect width="360" height="640" fill="url(#bg)"/>
      <rect x="130" y="16" width="100" height="6" rx="3" fill="rgba(255,255,255,0.16)"/>
      <text x="28" y="76" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${title}</text>
      <text x="28" y="102" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="13">${subtitle}</text>
      <rect x="28" y="128" width="304" height="148" rx="20" fill="#131B2E" stroke="rgba(255,255,255,0.09)"/>
      <rect x="48" y="152" width="110" height="12" rx="6" fill="${accent}" opacity="0.9"/>
      <rect x="48" y="176" width="220" height="10" rx="5" fill="rgba(241,245,249,0.22)"/>
      <rect x="48" y="198" width="168" height="10" rx="5" fill="rgba(148,163,184,0.18)"/>
      <rect x="48" y="228" width="128" height="30" rx="10" fill="${accent}"/>
      <text x="112" y="248" text-anchor="middle" fill="#06281E" font-family="system-ui, sans-serif" font-size="12" font-weight="700">Active</text>

      <rect x="28" y="298" width="304" height="84" rx="16" fill="#131B2E" stroke="rgba(255,255,255,0.07)"/>
      <circle cx="64" cy="340" r="18" fill="${accent}" opacity="0.18"/>
      <circle cx="64" cy="340" r="7" fill="${accent}"/>
      <text x="98" y="334" fill="#F1F5F9" font-family="system-ui, sans-serif" font-size="15" font-weight="600">${cards[0]}</text>
      <text x="98" y="355" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="12">Optimized for Android 15</text>

      <rect x="28" y="396" width="304" height="84" rx="16" fill="#131B2E" stroke="rgba(255,255,255,0.07)"/>
      <circle cx="64" cy="438" r="18" fill="#38BDF8" opacity="0.18"/>
      <circle cx="64" cy="438" r="7" fill="#38BDF8"/>
      <text x="98" y="432" fill="#F1F5F9" font-family="system-ui, sans-serif" font-size="15" font-weight="600">${cards[1]}</text>
      <text x="98" y="453" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="12">Low battery footprint</text>

      <rect x="28" y="494" width="304" height="84" rx="16" fill="#131B2E" stroke="rgba(255,255,255,0.07)"/>
      <circle cx="64" cy="536" r="18" fill="#A78BFA" opacity="0.18"/>
      <circle cx="64" cy="536" r="7" fill="#A78BFA"/>
      <text x="98" y="530" fill="#F1F5F9" font-family="system-ui, sans-serif" font-size="15" font-weight="600">${cards[2]}</text>
      <text x="98" y="551" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="12">Offline cache ready</text>

      <rect x="120" y="616" width="120" height="5" rx="2.5" fill="rgba(255,255,255,0.25)"/>
    </svg>
  `);
}

const FILEVAULT_ICON = makeVectorAppIcon(
  '#132136',
  '#0B1322',
  '#10B981',
  `
    <path d="M58 92a16 16 0 0 1 16-16h38l16 18h54a16 16 0 0 1 16 16v68a16 16 0 0 1-16 16H74a16 16 0 0 1-16-16V92z" stroke-width="14"/>
    <circle cx="128" cy="142" r="16" stroke-width="12" fill="#10B981" fill-opacity="0.22"/>
    <path d="M128 126v-12" stroke-width="12"/>
  `
);

const CHATWAVE_ICON = makeVectorAppIcon(
  '#112438',
  '#0C1627',
  '#34D399',
  `
    <path d="M64 88a20 20 0 0 1 20-20h88a20 20 0 0 1 20 20v62a20 20 0 0 1-20 20h-54l-34 26v-26H84a20 20 0 0 1-20-20V88z" stroke-width="14"/>
    <path d="M98 118h60M98 142h38" stroke-width="13"/>
  `
);

const NETGUARD_ICON = makeVectorAppIcon(
  '#17233A',
  '#0D1526',
  '#10B981',
  `
    <path d="M128 52l68 26v54c0 44-29 73-68 86-39-13-68-42-68-86V78l68-26z" stroke-width="14"/>
    <path d="M100 130l20 20 38-42" stroke-width="15"/>
  `
);

const PIXELFORGE_ICON = makeVectorAppIcon(
  '#1D1B38',
  '#101324',
  '#34D399',
  `
    <rect x="64" y="64" width="54" height="54" rx="12" stroke-width="13"/>
    <rect x="138" y="64" width="54" height="54" rx="12" stroke-width="13" fill="#10B981" fill-opacity="0.25"/>
    <rect x="64" y="138" width="54" height="54" rx="12" stroke-width="13" fill="#10B981" fill-opacity="0.25"/>
    <rect x="138" y="138" width="54" height="54" rx="12" stroke-width="13"/>
  `
);

const SOUNDLOOM_ICON = makeVectorAppIcon(
  '#12262E',
  '#0B141E',
  '#10B981',
  `
    <path d="M72 140v-24M100 166V90M128 184V72M156 160V96M184 142v-28" stroke-width="16"/>
  `
);

export const DEMO_APPS: AppItem[] = [
  {
    id: 'demo-pulsebeat',
    name: 'PulseBeat Studio',
    developer: 'Kestrel Audio Labs',
    category: 'Music & Audio',
    version: '4.8.2',
    size: '34.6 MB',
    rating: 4.9,
    downloads: '2.4M+',
    release_date: '2026-11-28',
    description:
      'PulseBeat Studio is a hi-res lossless audio player engineered for Android audiophiles. Enjoy bit-perfect USB-DAC output, a 31-band parametric equalizer, automatic replay gain, gapless FLAC/ALAC/DSD playback, and custom headphone frequency profiles with zero background telemetry.',
    icon_url: '/src/assets/images/icon_pulsebeat_app_1796657788504.jpg',
    banner_url: '/src/assets/images/featured_pulsebeat_banner_1796657787082.jpg',
    screenshots: [
      '/src/assets/images/featured_pulsebeat_banner_1796657787082.jpg',
      makePhoneScreenshot('31-Band Parametric EQ', 'Bit-perfect USB DAC routing', '#10B981', '#0B1220', '#0B0F19', [
        'FLAC 24-bit / 192 kHz',
        'Headphone AutoEQ Profiles',
        'Gapless Queue Engine',
      ]),
      makePhoneScreenshot('Library & Folders', 'Direct SD card & SMB browsing', '#34D399', '#0F182B', '#0B0F19', [
        'Smart Tag Editor',
        'Synced Lyrics Overlay',
        'Sleep Timer & Crossfade',
      ]),
    ],
    apk_url: '#demo-apk-pulsebeat',
    featured: true,
  },
  {
    id: 'demo-veloce-drift',
    name: 'Veloce Drift: Touge',
    developer: 'Northline Interactive',
    category: 'Games',
    version: '2.4.0',
    size: '418.2 MB',
    rating: 4.8,
    downloads: '5.1M+',
    release_date: '2026-12-01',
    description:
      'Carve wet mountain switchbacks at 120 FPS in Veloce Drift: Touge. Built around a tactile tire-slip physics model, full Bluetooth controller mapping, offline time-attack seasons, and deep suspension & gear-ratio tuning across 28 Japanese-inspired alpine routes.',
    icon_url: '/src/assets/images/icon_veloce_app_1796657790661.jpg',
    banner_url: '/src/assets/images/featured_veloce_banner_1796657789359.jpg',
    screenshots: [
      '/src/assets/images/featured_veloce_banner_1796657789359.jpg',
      makePhoneScreenshot('Alpine Night Runs', 'Vulkan 120 FPS renderer', '#10B981', '#101625', '#0B0F19', [
        '28 Wet & Dry Touge Stages',
        'Dynamic Tire Wear Model',
        'Full Gamepad Mapping',
      ]),
      makePhoneScreenshot('Garage & Telemetry', 'Fine-tune camber & boost', '#34D399', '#121A2B', '#0B0F19', [
        'Live Dyno Curve Tuner',
        'Ghost Replay Exports',
        'Offline Career Mode',
      ]),
    ],
    apk_url: '#demo-apk-veloce',
    featured: true,
  },
  {
    id: 'demo-filevault-pro',
    name: 'FileVault Pro',
    developer: 'Nordic Byte Tools',
    category: 'Tools',
    version: '6.1.4',
    size: '19.8 MB',
    rating: 4.9,
    downloads: '3.8M+',
    release_date: '2026-11-21',
    description:
      'A fast, dual-pane local file explorer and encrypted vault for power users. Browse root directories, extract 7z/RAR/TAR archives, inspect APK packages, and beam large files over local Wi-Fi at gigabit speeds using built-in WebDAV and SFTP servers.',
    icon_url: FILEVAULT_ICON,
    banner_url: '/src/assets/images/featured_filevault_banner_1796657788419.jpg',
    screenshots: [
      '/src/assets/images/featured_filevault_banner_1796657788419.jpg',
      makePhoneScreenshot('Dual-Pane Explorer', 'Instant local & SMB transfers', '#10B981', '#0F192A', '#0B0F19', [
        'AES-256 Encrypted Vault',
        'Built-in SFTP & WebDAV',
        'Storage Analyzer Map',
      ]),
      makePhoneScreenshot('Archive & APK Inspector', 'Batch rename & hash check', '#34D399', '#0D1525', '#0B0F19', [
        'SHA-256 Checksum Verifier',
        'Split APK Installer',
        'Zero Ads or Trackers',
      ]),
    ],
    apk_url: '#demo-apk-filevault',
    featured: true,
  },
  {
    id: 'demo-cinemastream',
    name: 'CinemaStream X',
    developer: 'Aperture Media Corp',
    category: 'Entertainment',
    version: '3.9.1',
    size: '47.5 MB',
    rating: 4.7,
    downloads: '4.2M+',
    release_date: '2026-11-16',
    description:
      'Hardware-accelerated 4K HDR media player supporting MKV, HEVC, AV1, and multi-track ASS/SRT subtitles. Stream effortlessly from your home Jellyfin, Plex, or local NAS library with gesture-based brightness, volume, and frame-accurate scrubbing.',
    icon_url: '/src/assets/images/icon_cinemastream_app_1796657791928.jpg',
    screenshots: [
      makePhoneScreenshot('4K HDR Playback', 'Hardware AV1 & HEVC decode', '#10B981', '#0D1529', '#0B0F19', [
        'Picture-in-Picture Mode',
        'Multi-Track Subtitle Sync',
        'Direct DLNA & NAS Stream',
      ]),
      makePhoneScreenshot('Gesture Controls', 'Precision scrubbing & speed', '#34D399', '#111A2E', '#0B0F19', [
        'Night Volume Booster',
        'Chapter Thumbnails',
        'Background Audio Mode',
      ]),
    ],
    apk_url: '#demo-apk-cinemastream',
    featured: false,
  },
  {
    id: 'demo-chatwave',
    name: 'ChatWave Lite',
    developer: 'SignalBridge Collective',
    category: 'Social',
    version: '5.2.7',
    size: '26.3 MB',
    rating: 4.6,
    downloads: '1.9M+',
    release_date: '2026-11-12',
    description:
      'Lightweight, privacy-respecting community messenger with end-to-end encrypted group rooms, crisp voice channels, uncompressed photo sharing, and ultra-low mobile data consumption built specifically for older and mid-range Android hardware.',
    icon_url: CHATWAVE_ICON,
    screenshots: [
      makePhoneScreenshot('Encrypted Rooms', 'Fast messaging under 25 MB', '#10B981', '#0E1929', '#0B0F19', [
        'Zero-Compression Media',
        'Crystal Opus Voice Rooms',
        'Custom AMOLED Themes',
      ]),
      makePhoneScreenshot('Smart Channels', 'Threaded topics & polls', '#34D399', '#101D31', '#0B0F19', [
        'Per-Channel Mute Rules',
        'Local Encrypted Backups',
        'Multi-Account Switching',
      ]),
    ],
    apk_url: '#demo-apk-chatwave',
    featured: false,
  },
  {
    id: 'demo-netguard',
    name: 'NetShield Firewall',
    developer: 'Ironclad Mobile',
    category: 'Tools',
    version: '2.19.0',
    size: '12.4 MB',
    rating: 4.8,
    downloads: '1.6M+',
    release_date: '2026-11-30',
    description:
      'Take control of every outgoing connection on your Android device without root access. Block per-app background mobile data, inspect live DNS queries, enforce custom DoH resolvers, and cut idle battery drain from noisy apps.',
    icon_url: NETGUARD_ICON,
    screenshots: [
      makePhoneScreenshot('Per-App Rules', 'No-root local VPN firewall', '#10B981', '#0F182A', '#0B0F19', [
        'Wi-Fi vs Cellular Toggles',
        'Real-Time Connection Log',
        'Custom DNS-over-HTTPS',
      ]),
      makePhoneScreenshot('Traffic Insights', 'Spot background trackers', '#34D399', '#0D1526', '#0B0F19', [
        'Battery Saving Profiles',
        'Export Rule Backups',
        'Open Protocol Filters',
      ]),
    ],
    apk_url: '#demo-apk-netguard',
    featured: false,
  },
  {
    id: 'demo-pixelforge',
    name: 'PixelForge Tactics',
    developer: 'Cinderblock Games',
    category: 'Games',
    version: '1.7.3',
    size: '164.0 MB',
    rating: 4.7,
    downloads: '940K+',
    release_date: '2026-11-05',
    description:
      'Turn-based roguelike squad tactics playable completely offline in portrait or landscape. Assemble a four-unit mech team, chain environmental terrain combos, and battle through procedurally generated orbital stations with zero pay-to-win timers.',
    icon_url: PIXELFORGE_ICON,
    screenshots: [
      makePhoneScreenshot('Tactical Grid', 'One-handed portrait play', '#10B981', '#14172C', '#0B0F19', [
        '48 Unlockable Squad Units',
        'Procedural Campaign Maps',
        'Instant Cloudless Saves',
      ]),
      makePhoneScreenshot('Loadout Lab', 'Craft modular gear sets', '#34D399', '#111629', '#0B0F19', [
        'Daily Seed Challenges',
        'Zero Stamina Timers',
        '60 FPS Smooth Animations',
      ]),
    ],
    apk_url: '#demo-apk-pixelforge',
    featured: false,
  },
  {
    id: 'demo-soundloom',
    name: 'SoundLoom Podcast',
    developer: 'Kestrel Audio Labs',
    category: 'Music & Audio',
    version: '3.1.8',
    size: '21.9 MB',
    rating: 4.8,
    downloads: '1.2M+',
    release_date: '2026-11-24',
    description:
      'An independent RSS podcast player with smart silence trimming, voice boost EQ, automatic chapter markers, OPML import/export, and background Wi-Fi episode downloading so your commute queue is always cached offline.',
    icon_url: SOUNDLOOM_ICON,
    screenshots: [
      makePhoneScreenshot('Smart Queue', 'Silence trim & voice boost', '#10B981', '#0D1B24', '#0B0F19', [
        'Auto Wi-Fi Downloads',
        'Chapter Jump Support',
        'Full OPML Sync & Backup',
      ]),
      makePhoneScreenshot('Offline Discovery', 'Subscribe via any RSS URL', '#34D399', '#0F1A26', '#0B0F19', [
        'Variable 0.5x–3.0x Speed',
        'Sleep Timer Shake-Reset',
        'Android Auto Ready',
      ]),
    ],
    apk_url: '#demo-apk-soundloom',
    featured: false,
  },
];
