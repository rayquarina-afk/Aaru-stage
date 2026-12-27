import { useReducer } from 'react';
import {
  AttendantId,
  AttendantMode,
  LocationMode,
  StageState,
  WindowSightline,
} from './types';

const MODE_ORDER: AttendantMode[] = [
  'teasing',
  'devotion-resonance',
  'ambush-ready',
  'mid-act',
  'clingy-aftercare',
  'feline-snap-back',
];

const MAX_UNDO_DEPTH = 25;

export const INITIAL_STAGE_STATE: StageState = {
  location: 'apartment-4f',
  windowSightline: 'open-midrise',
  relaySwaps: 0,
  tagOuts: 0,
  rivalryLeader: 'tied',
  pharaoh: {
    stamina: 100,
    composure: 100,
    postureAlerts: 0,
    essencesReceived: 0,
  },
  attendants: {
    nefret: { id: 'nefret', name: 'Nefret', role: 'Attendant', tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    kaia: { id: 'kaia', name: 'Kaia', role: 'Steward', tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    ankha: { id: 'ankha', name: 'Ankha', role: 'Advisor', tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    merit: { id: 'merit', name: 'Merit', role: 'Engineer', tributes: 0, rivalryPoints: 0, mode: 'teasing' },
  },
};

interface StageHistoryState {
  present: StageState;
  past: StageState[];
}

type Action =
  | { type: 'LOG_TRIBUTE'; id: AttendantId }
  | { type: 'TAG_SWAP'; id: AttendantId }
  | { type: 'TAG_OUT'; id: AttendantId }
  | { type: 'POSTURE_ALERT' }
  | { type: 'CYCLE_MODE'; id: AttendantId }
  | { type: 'SET_LOCATION'; location: LocationMode }
  | { type: 'SET_SIGHTLINE'; sightline: WindowSightline }
  | { type: 'RECOVER' }
  | { type: 'RESET_DAY' }
  | { type: 'UNDO' };

function computeLeader(attendants: StageState['attendants']): StageState['rivalryLeader'] {
  const entries = Object.values(attendants);
  const max = Math.max(...entries.map((e) => e.rivalryPoints));
  if (max === 0) return 'tied';
  const top = entries.filter((e) => e.rivalryPoints === max);
  return top.length === 1 ? top[0].id : 'tied';
}

function resetAttendantsForNewDay(
  attendants: StageState['attendants']
): StageState['attendants'] {
  return {
    nefret: { ...attendants.nefret, tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    kaia: { ...attendants.kaia, tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    ankha: { ...attendants.ankha, tributes: 0, rivalryPoints: 0, mode: 'teasing' },
    merit: { ...attendants.merit, tributes: 0, rivalryPoints: 0, mode: 'teasing' },
  };
}

function applyAction(state: StageState, action: Action): StageState {
  switch (action.type) {
    case 'LOG_TRIBUTE': {
      const target = state.attendants[action.id];
      const attendants = {
        ...state.attendants,
        [action.id]: {
          ...target,
          tributes: target.tributes + 1,
          rivalryPoints: target.rivalryPoints + 2,
          mode: 'clingy-aftercare' as AttendantMode,
        },
      };
      return {
        ...state,
        attendants,
        rivalryLeader: computeLeader(attendants),
        pharaoh: {
          ...state.pharaoh,
          essencesReceived: state.pharaoh.essencesReceived + 1,
          stamina: Math.max(0, state.pharaoh.stamina - 12),
          composure: Math.max(0, state.pharaoh.composure - 8),
        },
      };
    }
    case 'TAG_SWAP': {
      const target = state.attendants[action.id];
      const attendants = {
        ...state.attendants,
        [action.id]: {
          ...target,
          rivalryPoints: target.rivalryPoints + 1,
          mode: 'mid-act' as AttendantMode,
        },
      };
      return {
        ...state,
        attendants,
        rivalryLeader: computeLeader(attendants),
        relaySwaps: state.relaySwaps + 1,
      };
    }
    case 'TAG_OUT': {
      const target = state.attendants[action.id];
      const attendants = {
        ...state.attendants,
        [action.id]: {
          ...target,
          rivalryPoints: target.rivalryPoints + 2,
          mode: 'mid-act' as AttendantMode,
        },
      };
      return {
        ...state,
        attendants,
        rivalryLeader: computeLeader(attendants),
        relaySwaps: state.relaySwaps + 1,
        tagOuts: state.tagOuts + 1,
      };
    }
    case 'POSTURE_ALERT':
      return {
        ...state,
        pharaoh: {
          ...state.pharaoh,
          postureAlerts: state.pharaoh.postureAlerts + 1,
          composure: Math.max(0, state.pharaoh.composure - 5),
        },
      };
    case 'CYCLE_MODE': {
      const target = state.attendants[action.id];
      const nextMode = MODE_ORDER[(MODE_ORDER.indexOf(target.mode) + 1) % MODE_ORDER.length];
      return {
        ...state,
        attendants: {
          ...state.attendants,
          [action.id]: { ...target, mode: nextMode },
        },
      };
    }
    case 'SET_LOCATION':
      return { ...state, location: action.location };
    case 'SET_SIGHTLINE':
      return { ...state, windowSightline: action.sightline };
    case 'RECOVER':
      return {
        ...state,
        pharaoh: {
          ...state.pharaoh,
          stamina: Math.min(100, state.pharaoh.stamina + 25),
          composure: Math.min(100, state.pharaoh.composure + 20),
        },
      };
    case 'RESET_DAY':
      return {
        ...INITIAL_STAGE_STATE,
        location: state.location,
        windowSightline: state.windowSightline,
        attendants: resetAttendantsForNewDay(state.attendants),
      };
    case 'UNDO':
    default:
      return state;
  }
}

function historyReducer(history: StageHistoryState, action: Action): StageHistoryState {
  if (action.type === 'UNDO') {
    if (history.past.length === 0) return history;
    const previous = history.past[history.past.length - 1];
    return {
      present: previous,
      past: history.past.slice(0, -1),
    };
  }

  const nextPresent = applyAction(history.present, action);
  if (nextPresent === history.present) return history;

  const recordable =
    action.type !== 'SET_LOCATION' && action.type !== 'SET_SIGHTLINE';

  const past = recordable
    ? [...history.past.slice(-(MAX_UNDO_DEPTH - 1)), history.present]
    : history.past;

  return { present: nextPresent, past };
}

export function usePharaohStage() {
  const [history, dispatch] = useReducer(historyReducer, {
    present: INITIAL_STAGE_STATE,
    past: [],
  });

  return {
    state: history.present,
    canUndo: history.past.length > 0,
    dispatch,
  };
}
