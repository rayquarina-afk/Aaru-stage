import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { StageBase } from './StageBase';
import { PharaohStageLayout } from './PharaohStageLayout';
import { INITIAL_STAGE_STATE, usePharaohStage } from './usePharaohStage';
import { StageState } from './types';

interface StageHostBridge {
  getMessages?: () => React.ReactNode;
  setDraftInput?: (text: string) => void;
  sendSystemNote?: (text: string) => void;
  getState?: () => { stageState?: StageState } | undefined;
  setState?: (patch: { stageState: StageState }) => void;
}

const STORAGE_KEY = 'aaru_pharaoh_stage_v1';

function loadPersistedState(): StageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STAGE_STATE;
    const parsed = JSON.parse(raw) as Partial<StageState>;
    return {
      ...INITIAL_STAGE_STATE,
      ...parsed,
      pharaoh: {
        ...INITIAL_STAGE_STATE.pharaoh,
        ...(parsed.pharaoh ?? {}),
      },
      attendants: {
        ...INITIAL_STAGE_STATE.attendants,
        ...(parsed.attendants ?? {}),
      },
    };
  } catch {
    return INITIAL_STAGE_STATE;
  }
}

interface PharaohStageViewProps {
  host: StageHostBridge;
  initialState: StageState;
}

const PharaohStageView: React.FC<PharaohStageViewProps> = ({ host, initialState }) => {
  const { state, canUndo, dispatch } = usePharaohStage();
  const hydratedRef = React.useRef(false);

  React.useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const hostState = host.getState?.()?.stageState ?? initialState;
    if (hostState && hostState !== state) {
      dispatch({ type: 'RESET_DAY' });
    }
  }, [host, initialState, state, dispatch]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted webviews
    }
    host.setState?.({ stageState: state });
  }, [host, state]);

  const handleSyncSnapshot = (snapshotText: string) => {
    if (host.setDraftInput) {
      host.setDraftInput(snapshotText);
      return;
    }
    if (host.sendSystemNote) {
      host.sendSystemNote(snapshotText);
      return;
    }
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(snapshotText);
    }
  };

  const messages = host.getMessages?.() ?? (
    <div className="rounded-lg border border-amber-500/20 bg-neutral-900/60 p-4 text-xs text-neutral-300">
      <p className="font-semibold text-amber-200">Aaru-Prime Stage Active</p>
      <p className="mt-1 text-neutral-400">
        Use the sidebar or top drawer to log tributes, tag-swaps, tag-outs, posture alerts,
        and press Sync to copy or inject the live state snapshot.
      </p>
    </div>
  );

  return (
    <PharaohStageLayout
      state={state}
      canUndo={canUndo}
      onLogTribute={(id) => dispatch({ type: 'LOG_TRIBUTE', id })}
      onTagSwap={(id) => dispatch({ type: 'TAG_SWAP', id })}
      onTagOut={(id) => dispatch({ type: 'TAG_OUT', id })}
      onPostureAlert={() => dispatch({ type: 'POSTURE_ALERT' })}
      onCycleMode={(id) => dispatch({ type: 'CYCLE_MODE', id })}
      onSetLocation={(location) => dispatch({ type: 'SET_LOCATION', location })}
      onSetSightline={(sightline) => dispatch({ type: 'SET_SIGHTLINE', sightline })}
      onRecover={() => dispatch({ type: 'RECOVER' })}
      onUndo={() => dispatch({ type: 'UNDO' })}
      onResetDay={() => dispatch({ type: 'RESET_DAY' })}
      onSyncSnapshot={handleSyncSnapshot}
    >
      {messages}
    </PharaohStageLayout>
  );
};

export class Stage extends StageBase {
  private root: Root | null = null;
  private container: HTMLElement | null = null;

  private getHostBridge(): StageHostBridge {
    const self = this as unknown as StageHostBridge & {
      context?: StageHostBridge;
      api?: StageHostBridge;
    };
    return {
      ...(self.context ?? {}),
      ...(self.api ?? {}),
      getMessages: self.getMessages ?? self.context?.getMessages ?? self.api?.getMessages,
      setDraftInput:
        self.setDraftInput ?? self.context?.setDraftInput ?? self.api?.setDraftInput,
      sendSystemNote:
        self.sendSystemNote ?? self.context?.sendSystemNote ?? self.api?.sendSystemNote,
      getState: self.getState ?? self.context?.getState ?? self.api?.getState,
      setState: self.setState ?? self.context?.setState ?? self.api?.setState,
    };
  }

  public render(container?: HTMLElement): HTMLElement | void {
    const target = container ?? this.container ?? document.getElementById('stage-root');
    if (!target) return;

    this.container = target;
    if (!this.root) {
      this.root = createRoot(target);
    }

    const host = this.getHostBridge();
    const initialState = loadPersistedState();

    this.root.render(
      <React.StrictMode>
        <PharaohStageView host={host} initialState={initialState} />
      </React.StrictMode>
    );

    return target;
  }

  public unmount(): void {
    this.root?.unmount();
    this.root = null;
    this.container = null;
  }
}

export default Stage;
