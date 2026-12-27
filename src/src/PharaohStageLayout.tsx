import React, { useEffect, useState } from 'react';
import {
  AttendantId,
  AttendantMode,
  LocationMode,
  StageState,
  WindowSightline,
} from './types';

interface PharaohStageLayoutProps {
  state: StageState;
  canUndo: boolean;
  onLogTribute: (id: AttendantId) => void;
  onTagSwap: (id: AttendantId) => void;
  onTagOut: (id: AttendantId) => void;
  onPostureAlert: () => void;
  onCycleMode: (id: AttendantId) => void;
  onSetLocation: (loc: LocationMode) => void;
  onSetSightline: (sightline: WindowSightline) => void;
  onRecover: () => void;
  onUndo: () => void;
  onResetDay: () => void;
  onSyncSnapshot: (snapshotText: string) => void;
  children: React.ReactNode;
}

const MODE_LABELS: Record<AttendantMode, string> = {
  teasing: 'Teasing',
  'devotion-resonance': 'Devotion Resonance',
  'ambush-ready': 'Ambush Ready',
  'mid-act': 'Mid-Act',
  'clingy-aftercare': 'Clingy',
  'feline-snap-back': 'Snap-Back',
};

const LOCATION_LABELS: Record<LocationMode, string> = {
  'apartment-4f': '4th-Fl Apt',
  'aaru-prime': 'Aaru-Prime',
  'public-earth': 'Earth Public',
  'diner-restroom': 'Diner / Stall',
};

export const PharaohStageLayout: React.FC<PharaohStageLayoutProps> = ({
  state,
  canUndo,
  onLogTribute,
  onTagSwap,
  onTagOut,
  onPostureAlert,
  onCycleMode,
  onSetLocation,
  onSetSightline,
  onRecover,
  onUndo,
  onResetDay,
  onSyncSnapshot,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!confirmingReset) return;
    const timer = window.setTimeout(() => setConfirmingReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmingReset]);

  const buildSnapshot = () => {
    const t = state.attendants;
    return `[Stage Sync | Spot: ${LOCATION_LABELS[state.location]} (${state.windowSightline}) | Essence: ${state.pharaoh.essencesReceived} | Stamina: ${state.pharaoh.stamina}% | Tributes: N:${t.nefret.tributes} K:${t.kaia.tributes} A:${t.ankha.tributes} M:${t.merit.tributes} | Swaps: ${state.relaySwaps} (Outs: ${state.tagOuts}) | Alerts: ${state.pharaoh.postureAlerts} | Lead: ${state.rivalryLeader}]`;
  };

  const renderTrackerBody = () => {
    const list = Object.values(state.attendants);

    return (
      <div className="flex flex-col gap-2.5 text-xs">
        {/* Location & Sightline Bar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-amber-500/20 bg-neutral-900/80 p-2">
          <select
            aria-label="Current Location"
            value={state.location}
            onChange={(e) => onSetLocation(e.target.value as LocationMode)}
            className="rounded bg-neutral-800 px-2 py-1 text-amber-200 outline-none ring-1 ring-amber-500/30"
          >
            {Object.entries(LOCATION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Window Sightline"
            value={state.windowSightline}
            onChange={(e) =>
              onSetSightline(e.target.value as WindowSightline)
            }
            className="rounded bg-neutral-800 px-2 py-1 text-neutral-200 outline-none ring-1 ring-white/10"
          >
            <option value="closed-blinds">Blinds Closed</option>
            <option value="open-midrise">4th-Fl Mid-Rise Open</option>
            <option value="night-alley">Night Alley</option>
          </select>
        </div>

        {/* Pharaoh Compact Meters */}
        <div className="rounded-lg border border-white/10 bg-neutral-900/70 p-2">
          <div className="mb-1 flex items-center justify-between text-[11px] text-neutral-300">
            <span>Pharaoh Stamina</span>
            <span className="font-semibold text-amber-300">
              {state.pharaoh.stamina}%
            </span>
          </div>
          <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: `${state.pharaoh.stamina}%` }}
            />
          </div>

          <div className="mb-1 flex items-center justify-between text-[11px] text-neutral-300">
            <span>Composure</span>
            <span className="font-semibold text-sky-300">
              {state.pharaoh.composure}%
            </span>
          </div>
          <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
            <div
              className="h-full bg-sky-400 transition-all"
              style={{ width: `${state.pharaoh.composure}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[11px] text-neutral-400">
            <span>Essence: {state.pharaoh.essencesReceived}</span>
            <span>Alerts: {state.pharaoh.postureAlerts}</span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onPostureAlert}
                title="Log a posture or routine lecture"
                className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200 hover:bg-amber-500/25"
              >
                +Alert
              </button>
              <button
                type="button"
                onClick={onRecover}
                className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-200 hover:bg-neutral-700"
              >
                +Rest
              </button>
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-200 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Undo
              </button>
              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-200 hover:bg-rose-500/25"
                >
                  Reset Day
                </button>
              ) : (
                <div className="flex items-center gap-1" role="group" aria-label="Confirm day reset">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingReset(false);
                      onResetDay();
                    }}
                    className="rounded bg-rose-600 px-2 py-0.5 font-medium text-white hover:bg-rose-500"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="rounded bg-neutral-800 px-1.5 py-0.5 text-neutral-300 hover:bg-neutral-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4 Attendants Compact Rows */}
        <div className="flex flex-col gap-1.5">
          {list.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-neutral-900/75 px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-neutral-100">
                    {att.name}
                  </span>
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                    {att.tributes}t · {att.rivalryPoints}p
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCycleMode(att.id)}
                  title="Click to cycle mode"
                  className="mt-0.5 text-[10px] text-neutral-400 underline decoration-dotted hover:text-amber-200"
                >
                  {MODE_LABELS[att.mode]}
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onLogTribute(att.id)}
                  className="rounded bg-amber-500/20 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/30"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => onTagSwap(att.id)}
                  className="rounded bg-neutral-800 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-700"
                >
                  Tag
                </button>
                <button
                  type="button"
                  onClick={() => onTagOut(att.id)}
                  title="Request a tag-out relay"
                  className="rounded bg-sky-500/15 px-1.5 py-1 text-[11px] text-sky-200 hover:bg-sky-500/25"
                >
                  Out
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Rivalry, Relay & Sync Footer */}
        <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-neutral-900/80 px-2.5 py-2 text-[11px]">
          <div className="text-neutral-300">
            <span>Lead: </span>
            <strong className="capitalize text-amber-300">
              {state.rivalryLeader}
            </strong>
            <span className="text-neutral-500">
              {' '}· Swaps {state.relaySwaps} (Outs {state.tagOuts})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSyncSnapshot(buildSnapshot())}
            className="rounded bg-amber-400 px-2.5 py-1 font-semibold text-neutral-950 hover:bg-amber-300"
          >
            Sync
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-neutral-950 text-neutral-100 md:flex-row">
      {/* Mobile Compact Strip + Expandable Sheet */}
      <div className="border-b border-white/10 bg-neutral-900/95 md:hidden">
        <div className="flex items-center justify-between px-3 py-2 text-xs">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="truncate font-semibold text-amber-300">
              {LOCATION_LABELS[state.location]}
            </span>
            <span className="text-neutral-400">
              Stam {state.pharaoh.stamina}% · Ess {state.pharaoh.essencesReceived}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSyncSnapshot(buildSnapshot())}
              className="rounded bg-amber-400/20 px-2 py-0.5 text-[11px] text-amber-200"
            >
              Sync
            </button>
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => !prev)}
              className="rounded bg-neutral-800 px-2 py-0.5 text-[11px] text-neutral-200"
            >
              {mobileExpanded ? 'Hide' : 'Stats'}
            </button>
          </div>
        </div>
        {mobileExpanded && (
          <div className="max-h-[55vh] overflow-y-auto border-t border-white/10 px-3 py-2.5">
            {renderTrackerBody()}
          </div>
        )}
      </div>

      {/* Main Chat Column */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {!sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="fixed right-3 top-3 z-20 hidden rounded-lg border border-amber-500/30 bg-neutral-900/90 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur hover:bg-neutral-800 md:inline-flex"
          >
            Stage ({state.pharaoh.essencesReceived})
          </button>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-6">
          {children}
        </div>
      </main>

      {/* Desktop Collapsible Right Sidebar */}
      {sidebarOpen && (
        <aside className="hidden w-72 shrink-0 flex-col border-l border-white/10 bg-neutral-950/95 p-3 md:flex lg:w-80">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-amber-300">
              PHARAOH STAGE
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded px-2 py-0.5 text-[11px] text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
            >
              Collapse
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {renderTrackerBody()}
          </div>
        </aside>
      )}
    </div>
  );
};
