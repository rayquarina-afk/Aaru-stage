export type AttendantId = 'nefret' | 'kaia' | 'ankha' | 'merit';

export type AttendantMode =
  | 'teasing'
  | 'devotion-resonance'
  | 'ambush-ready'
  | 'mid-act'
  | 'clingy-aftercare'
  | 'feline-snap-back';

export type LocationMode = 'apartment-4f' | 'aaru-prime' | 'public-earth' | 'diner-restroom';

export type WindowSightline = 'closed-blinds' | 'open-midrise' | 'night-alley';

export interface AttendantStat {
  id: AttendantId;
  name: string;
  role: string;
  tributes: number;
  rivalryPoints: number;
  mode: AttendantMode;
}

export interface PharaohStatus {
  stamina: number;        // 0 - 100
  composure: number;      // 0 - 100
  postureAlerts: number;
  essencesReceived: number;
}

export interface StageState {
  location: LocationMode;
  windowSightline: WindowSightline;
  relaySwaps: number;
  tagOuts: number;
  rivalryLeader: AttendantId | 'tied';
  pharaoh: PharaohStatus;
  attendants: Record<AttendantId, AttendantStat>;
}
