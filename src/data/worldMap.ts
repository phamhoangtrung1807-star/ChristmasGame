export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldProp {
  id:
    | 'gatekeeper'
    | 'ornament-shelf'
    | 'eggnog-table'
    | 'sticky-monitor'
    | 'brass-locker'
    | 'laser-terminal'
    | 'voice-console'
    | 'chrono-core';
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  interactRadius: number;
  zone: 'outside' | 'desk' | 'security' | 'core';
  allowedRole?: 'P1' | 'P2' | 'ANY';
  color: string;
}

export interface LaserBeam {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  phaseOffset: number;
  isMasterBeam?: boolean;
}

export interface PatrolDroneConfig {
  id: string;
  waypoints: { x: number; y: number }[];
  speed: number;
  visionRange: number;
  visionHalfAngle: number;
}

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 820;

export const STATIC_WALLS: Rect[] = [
  // Outer perimeter
  { x: 0, y: 0, w: 1280, h: 24 },
  { x: 0, y: 796, w: 1280, h: 24 },
  { x: 0, y: 0, w: 24, h: 820 },
  { x: 1256, y: 0, w: 24, h: 820 },

  // South Facility Facade Wall (Doorway gap at x: 560..720)
  { x: 24, y: 536, w: 536, h: 24 },
  { x: 720, y: 536, w: 536, h: 24 },

  // Center Divider Wall between Lounge (left) and Security Hall (right)
  // Hallway gap at y: 310..420
  { x: 580, y: 184, w: 24, h: 126 },
  { x: 580, y: 420, w: 24, h: 116 },

  // North Chronosphere Chamber Wall (Doorway gap at x: 560..720)
  { x: 24, y: 160, w: 536, h: 24 },
  { x: 720, y: 160, w: 536, h: 24 },
];

export const GATE_FACILITY_ENTRANCE: Rect = { x: 560, y: 536, w: 160, h: 24 };
export const GATE_CORE_CHAMBER: Rect = { x: 560, y: 160, w: 160, h: 24 };

// Fast cycling lasers + a solid Master Beam that requires hacking the Laser Terminal!
export const SECURITY_LASERS: LaserBeam[] = [
  { id: 'laser-1', x1: 760, y1: 188, x2: 760, y2: 532, phaseOffset: 0 },
  { id: 'laser-2', x1: 935, y1: 188, x2: 935, y2: 532, phaseOffset: 0, isMasterBeam: true },
  { id: 'laser-3', x1: 1095, y1: 188, x2: 1095, y2: 532, phaseOffset: 1.0 },
];

export const PATROL_DRONES: PatrolDroneConfig[] = [
  {
    id: 'lounge-drone',
    waypoints: [
      { x: 145, y: 300 },
      { x: 470, y: 300 },
      { x: 470, y: 475 },
      { x: 145, y: 475 },
    ],
    speed: 98,
    visionRange: 108,
    visionHalfAngle: 0.42,
  },
  {
    id: 'corridor-drone',
    waypoints: [
      { x: 845, y: 235 },
      { x: 1020, y: 235 },
      { x: 1020, y: 475 },
      { x: 845, y: 475 },
    ],
    speed: 118,
    visionRange: 115,
    visionHalfAngle: 0.44,
  },
];

export const CORE_PAD_P1: Rect = { x: 420, y: 74, w: 68, h: 68 };
export const CORE_PAD_P2: Rect = { x: 792, y: 74, w: 68, h: 68 };
export const PORTAL_ZONE: Rect = { x: 590, y: 48, w: 100, h: 92 };

export const WORLD_PROPS: WorldProp[] = [
  {
    id: 'gatekeeper',
    label: 'Gatekeeper Sentry',
    x: 492,
    y: 590,
    w: 48,
    h: 48,
    interactRadius: 88,
    zone: 'outside',
    allowedRole: 'P1',
    color: '#F59E0B',
  },
  {
    id: 'ornament-shelf',
    label: 'Toy & Ornament Shelf',
    x: 80,
    y: 215,
    w: 120,
    h: 52,
    interactRadius: 86,
    zone: 'desk',
    allowedRole: 'ANY',
    color: '#EF4444',
  },
  {
    id: 'eggnog-table',
    label: 'Eggnog & Cookie Table',
    x: 190,
    y: 372,
    w: 104,
    h: 64,
    interactRadius: 86,
    zone: 'desk',
    allowedRole: 'ANY',
    color: '#F59E0B',
  },
  {
    id: 'sticky-monitor',
    label: 'Monitor Sticky Notes',
    x: 340,
    y: 215,
    w: 112,
    h: 54,
    interactRadius: 86,
    zone: 'desk',
    allowedRole: 'ANY',
    color: '#38BDF8',
  },
  {
    id: 'brass-locker',
    label: 'Brass Override Locker',
    x: 430,
    y: 438,
    w: 72,
    h: 58,
    interactRadius: 86,
    zone: 'desk',
    allowedRole: 'P2',
    color: '#10B981',
  },
  {
    id: 'laser-terminal',
    label: 'Laser Override Terminal',
    x: 656,
    y: 452,
    w: 72,
    h: 54,
    interactRadius: 88,
    zone: 'security',
    allowedRole: 'P2',
    color: '#10B981',
  },
  {
    id: 'voice-console',
    label: 'Voice Mimicry Console',
    x: 1146,
    y: 328,
    w: 74,
    h: 72,
    interactRadius: 90,
    zone: 'security',
    allowedRole: 'P1',
    color: '#F59E0B',
  },
  {
    id: 'chrono-core',
    label: 'Time Machine Chronosphere',
    x: 590,
    y: 52,
    w: 100,
    h: 84,
    interactRadius: 110,
    zone: 'core',
    allowedRole: 'ANY',
    color: '#FBBF24',
  },
];

export interface QuickChoice {
  num: 1 | 2 | 3 | 4;
  text: string;
  correct: boolean;
  quip: string;
}

export const GATEKEEPER_TRUST_QUESTION = {
  speaker: 'Gatekeeper Sentry',
  title: 'Earn the Sentry’s Trust to Enter',
  prompt:
    '“Halt! Only a true holiday expert gets past this gate. In the 1994 smash hit ‘All I Want for Christmas Is You’, who sang it—and what year did the movie Home Alone come out?”',
  choices: [
    {
      num: 1,
      text: 'Whitney Houston · 1988',
      correct: false,
      quip: 'Sentry narrows its visor: “Wrong singer, wrong year! Try again!”',
    },
    {
      num: 2,
      text: 'Mariah Carey · 1990',
      correct: true,
      quip: '“Spot on! Welcome inside—watch out for the patrol drones!”',
    },
    {
      num: 3,
      text: 'Celine Dion · 1992',
      correct: false,
      quip: '“Nope! Kevin McCallister would be disappointed. Suspicion rising!”',
    },
    {
      num: 4,
      text: 'Ariana Grande · 1995',
      correct: false,
      quip: '“Way off on the release year! Focus!”',
    },
  ] as QuickChoice[],
};

export const LASER_TERMINAL_CHALLENGE = {
  speaker: 'Laser Grid Firewall',
  title: 'Override the Master Laser Beam',
  prompt:
    '“Security Lock! Answer fast to cut the corridor lasers for 6 seconds: In the movie ‘Elf’, what does Buddy say is the best way to spread Christmas cheer?”',
  choices: [
    {
      num: 1,
      text: 'Eating syrup on spaghetti',
      correct: false,
      quip: 'Firewall sparks: “That’s Buddy’s breakfast, not his motto!”',
    },
    {
      num: 2,
      text: 'Throwing snowballs in Central Park',
      correct: false,
      quip: '“Nope! That’s how he fights bullies, not spreads cheer!”',
    },
    {
      num: 3,
      text: 'Singing loud for all to hear',
      correct: true,
      quip: '“Override accepted! Master Laser offline for 6 seconds—RUN!”',
    },
    {
      num: 4,
      text: 'Wrapping gifts at midnight',
      correct: false,
      quip: '“Wrong quote! Think of Gimbel’s Department Store!”',
    },
  ] as QuickChoice[],
};

export const VOICE_CONSOLE_CHALLENGE = {
  speaker: 'Vault Voice Scanner',
  title: 'Infiltrate the Inner Mainframe',
  prompt:
    '“Final Security Check! Complete this iconic line from Wham!’s ‘Last Christmas’: ‘Once bitten and twice shy, I keep my distance…’”',
  choices: [
    {
      num: 1,
      text: '“…but you still catch my eye”',
      correct: true,
      quip: '“Tell me, baby, do you recognize me?! Core Vault doors opening—45s lockdown started!”',
    },
    {
      num: 2,
      text: '“…underneath the Christmas lights”',
      correct: false,
      quip: 'Scanner buzzes: “Wrong verse! Sing the second verse carefully!”',
    },
    {
      num: 3,
      text: '“…while the snow is falling down”',
      correct: false,
      quip: '“Made-up lyric detected! Suspicion rising!”',
    },
    {
      num: 4,
      text: '“…till next December comes around”',
      correct: false,
      quip: '“Not the real Wham! lyric—watch out for the patrol drone!”',
    },
  ] as QuickChoice[],
};
