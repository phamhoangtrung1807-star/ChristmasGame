export type PlayerRole = 'P1' | 'P2';

export interface ChoiceOption {
  number: 1 | 2 | 3;
  text: string;
  isCorrect: boolean;
  reaction: string;
}

export interface ChallengeStep {
  id: string;
  stageNumber: 1 | 2 | 3 | 4;
  role: PlayerRole;
  speaker: string;
  title: string;
  prompt: string;
  hint?: string;
  options: ChoiceOption[];
  successFeedback: string;
}

export interface CircuitNode {
  id: string;
  code: string;
  label: string;
  clueHint: string;
  isTarget: boolean;
  failReaction: string;
}

export interface DeskHotspot {
  id: 'figurines' | 'eggnog' | 'notes';
  title: string;
  xPercent: number;
  yPercent: number;
  clueText: string;
  decodedDigitLabel: string;
  decodedDigitValue: string;
  bonusTip?: string;
}

export interface GestureMove {
  id: 'fingerguns' | 'scarf' | 'catchphrase' | 'bow' | 'dab';
  label: string;
  sublabel: string;
}

export const ROLE_INFO: Record<
  PlayerRole,
  {
    name: string;
    badge: string;
    summary: string;
  }
> = {
  P1: {
    name: 'Player 1 · The Impersonator',
    badge: 'Bluffs & Mimicry',
    summary: 'Fools the Security AI, delivers secret gestures, and speaks voice overrides.',
  },
  P2: {
    name: 'Player 2 · The Hacker',
    badge: 'Circuits & Locks',
    summary: 'Cuts firewall nodes, searches the desk for codes, tunes waveforms, and dials coordinates.',
  },
};

export const STAGE_METADATA: Record<
  1 | 2 | 3 | 4,
  {
    title: string;
    subtitle: string;
    location: string;
  }
> = {
  1: {
    title: 'Stage 1: The Outer Firewall',
    subtitle: 'Identity Bluff & Circuit Bypass',
    location: 'Time Machine Gatehouse',
  },
  2: {
    title: 'Stage 2: The Traitor Elf’s Desk',
    subtitle: 'Crime-Scene Search & Brass Lock',
    location: 'Elf’s Secret Workbench',
  },
  3: {
    title: 'Stage 3: Mimicry & Voice Sync',
    subtitle: 'Handshake Combo & Waveform Tuner',
    location: 'Inner Vault Corridor',
  },
  4: {
    title: 'Stage 4: The Chronosphere Core',
    subtitle: 'Coordinate Dials & Dual Ignition',
    location: 'Time Machine Chamber',
  },
};

export const STAGE_1_BLUFF_STEP: ChallengeStep = {
  id: 's1-bluff',
  stageNumber: 1,
  role: 'P1',
  speaker: 'Mistletoe Sentry AI',
  title: 'Best-Friend Alibi Check',
  prompt:
    '“Halt! Only the Traitor Elf’s closest friend knows his holiday watchlist. Which classic anime has his favorite Christmas Eve episode—the one with Taiga in a bear suit—and which action villain did he compare Santa to?”',
  hint: 'Think of the rom-com anime with Episode 19’s snowy confession + the skyscraper action movie debated as a Christmas film.',
  options: [
    {
      number: 1,
      text: 'Toradora! (Ep 19) & Hans Gruber from Die Hard',
      isCorrect: true,
      reaction: '“Dead on! Both his top tearjerker and his favorite skyscraper-chimney debate.”',
    },
    {
      number: 2,
      text: 'Attack on Titan & The Wet Bandits from Home Alone',
      isCorrect: false,
      reaction:
        'The Sentry narrows its laser lens: “Titans at Christmas? Nice guess, stranger.”',
    },
    {
      number: 3,
      text: 'One Piece & Oogie Boogie from Nightmare Before Christmas',
      isCorrect: false,
      reaction:
        'A frosty buzzer blares: “Wrong anime, wrong villain. Are you even his friend?”',
    },
  ],
  successFeedback: 'Bluff accepted! The outer panel opens so Player 2 can bypass the 3-Node Circuit.',
};

export const STAGE_1_CIRCUIT_NODES: CircuitNode[] = [
  {
    id: 'n-nicholas',
    code: 'NODE 03',
    label: '4th-Century Bishop Saint Nicholas',
    clueHint: 'P1 Intel: The Traitor Elf set his Era Lock to the real historical figure who inspired Santa.',
    isTarget: true,
    failReaction: '',
  },
  {
    id: 'n-toradora',
    code: 'NODE 19',
    label: 'Christmas Eve Bear-Suit Protocol',
    clueHint: 'P1 Intel: Named after his favorite anime Christmas episode number.',
    isTarget: true,
    failReaction: '',
  },
  {
    id: 'n-nakatomi',
    code: 'NODE 88',
    label: 'Nakatomi Tower Frequency (1988)',
    clueHint: 'P1 Intel: Release year of Die Hard, his favorite “Christmas” movie.',
    isTarget: true,
    failReaction: '',
  },
  {
    id: 'n-camelot',
    code: 'NODE 09',
    label: 'Round Table Knights Subroutine',
    clueHint: 'Arthurian legend decoy—not part of his holiday obsession.',
    isTarget: false,
    failReaction: 'Zap! Wrong node—King Arthur has nothing to do with Christmas or anime!',
  },
  {
    id: 'n-summer',
    code: 'NODE 75',
    label: 'Jaws Beach Shark Firewall',
    clueHint: 'Summer blockbuster decoy—wrong holiday entirely.',
    isTarget: false,
    failReaction: 'Alarm chirp! “Why are you routing power to a shark movie in December?”',
  },
  {
    id: 'n-halloween',
    code: 'NODE 31',
    label: 'October Pumpkin Patch Bus',
    clueHint: 'Spooky season decoy—wrong month.',
    isTarget: false,
    failReaction: 'Sentry sparks: “October 31st?! Check your holiday calendar, hacker!”',
  },
];

export const DESK_HOTSPOTS: DeskHotspot[] = [
  {
    id: 'figurines',
    title: 'Anime Figurine Shelf',
    xPercent: 28,
    yPercent: 25,
    clueText:
      'Behind a Dragon Ball Z Scouter prop, the Traitor Elf taped a tag: “Digit 2 = Single front digit of Vegeta’s famous meme: Over ___ thousand!”',
    decodedDigitLabel: 'Digit 2',
    decodedDigitValue: '9',
  },
  {
    id: 'eggnog',
    title: 'Half-Drunk Eggnog Mug',
    xPercent: 22,
    yPercent: 78,
    clueText:
      'Scrawled under the coaster: “Digit 3 = Exact number of Spirits of Christmas (Past, Present, Yet to Come) who visit Scrooge.”',
    decodedDigitLabel: 'Digit 3',
    decodedDigitValue: '3',
    bonusTip:
      'Back of coaster note: “Secret Handshake Order: 1. Finger-Guns -> 2. Scarf Flip -> 3. Shout ‘Yare yare… Merry Crisis!’”',
  },
  {
    id: 'notes',
    title: 'Monitor Sticky Notes',
    xPercent: 73,
    yPercent: 41,
    clueText:
      'Yellow note: “Digit 1 = Santa’s original reindeer WITHOUT Rudolph.” Pink note: “Digit 4 = Number of Golden Rings in The Twelve Days of Christmas.”',
    decodedDigitLabel: 'Digits 1 & 4',
    decodedDigitValue: '8 & 5',
  },
];

export const STAGE_2_INTERCOM_STEP: ChallengeStep = {
  id: 's2-intercom',
  stageNumber: 2,
  role: 'P1',
  speaker: 'Desk Security Camera',
  title: 'Cover Story Under Pressure',
  prompt:
    'The workbench camera zooms in on you! “Hey! Someone’s touching the Traitor Elf’s desk! Quick—what animated Christmas Eve movie did you two watch every December 24th?”',
  options: [
    {
      number: 1,
      text: 'Tokyo Godfathers (Satoshi Kon’s Christmas anime film)',
      isCorrect: true,
      reaction: '“Oh! The one with the three friends in snowy Tokyo. Carry on then!”',
    },
    {
      number: 2,
      text: 'The Fast and the Furious: Tokyo Drift',
      isCorrect: false,
      reaction:
        'Camera lens narrows: “Street racing isn’t a Christmas Eve anime tradition!”',
    },
    {
      number: 3,
      text: 'Spirited Away (Halloween Bathhouse Special)',
      isCorrect: false,
      reaction:
        'Alarm chirp! “That’s not even a Christmas movie—try harder, impostor!”',
    },
  ],
  successFeedback: 'Camera turns away! Player 2 can now dial the 4-digit brass lock on the drawer.',
};

export const STAGE_3_GESTURES: GestureMove[] = [
  { id: 'fingerguns', label: 'Double Finger-Guns', sublabel: 'Classic anime wink & point' },
  { id: 'scarf', label: 'Dramatic Scarf Flip', sublabel: 'Winter hero wind-swept pose' },
  { id: 'catchphrase', label: 'Shout “Yare yare… Merry Crisis!”', sublabel: 'Deadpan voice delivery' },
  { id: 'bow', label: 'Formal Ninja Bow', sublabel: 'Shinobi academy style' },
  { id: 'dab', label: 'Festive Reindeer Dab', sublabel: 'Outdated 2016 meme move' },
];

export const STAGE_3_COMBO_SEQUENCE: GestureMove['id'][] = ['fingerguns', 'scarf', 'catchphrase'];

export const STAGE_3_SLEIGH_OPTIONS: ChoiceOption[] = [
  {
    number: 1,
    text: 'A one-horse open sleigh',
    isCorrect: true,
    reaction: 'Harmonic frequency matches the opening line of Jingle Bells!',
  },
  {
    number: 2,
    text: 'A four-reindeer golden sleigh',
    isCorrect: false,
    reaction: 'Audio filter rejects: “Check the classic opening lyric—no golden sleighs!”',
  },
  {
    number: 3,
    text: 'A two-horse covered sleigh',
    isCorrect: false,
    reaction: 'Audio filter rejects: “A covered sleigh ruins the wind in your face!”',
  },
];

export const STAGE_4_MOTIVES: ChoiceOption[] = [
  {
    number: 1,
    text: 'Seek God Nicolas to dismantle his device and restore every Christmas present',
    isCorrect: true,
    reaction: 'Chronosphere accepts your noble mission!',
  },
  {
    number: 2,
    text: 'Find the Traitor Elf’s anime figurine supplier in ancient Rome',
    isCorrect: false,
    reaction: 'Core sputters: “Not the time for collectible shopping!”',
  },
  {
    number: 3,
    text: 'Steal Nicolas’s merit ledger to erase New Year’s Eve too',
    isCorrect: false,
    reaction: 'Warning chime: “Hostile intent detected! Remember why you came!”',
  },
];
