import { Command as CmdIcon, Keyboard, PanelRight, RotateCcw, Sigma, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, type ReactNode } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { Drawer } from 'vaul';
import { CommandPalette } from '../app/CommandPalette';
import { HelpDialog } from '../app/HelpDialog';
import { useShortcuts } from '../app/useShortcuts';
import { useMediaQuery, useThrottled } from '../components/adapters/hooks';
import { IconButton } from '../components/ui/primitives';
import { ControlsPane } from '../features/controls/ControlsPane';
import { PresetSwitch } from '../features/presets/PresetSwitch';
import { ReadoutPane } from '../features/readout/ReadoutPane';
import { StageSwitch } from '../features/views/StageSwitch';
import { ViewBar } from '../features/views/ViewBar';
import { StatusBar } from '../features/lab/StatusBar';
import { ValidationPane } from '../features/validation/ValidationPane';
import { useLab } from '../state/store';
import { useLabResult } from '../state/useLabResult';

const MethodDrawer = lazy(() => import('../features/method/MethodDrawer'));

function Handle({ dir }: { dir: 'h' | 'v' }) {
  return (
    <Separator
      className={
        dir === 'h'
          ? 'group relative w-[6px] shrink-0 outline-none after:absolute after:inset-y-1 after:left-[2px] after:w-[2px] after:rounded after:bg-transparent hover:after:bg-psi-re/50 data-[separator=active]:after:bg-psi-re'
          : 'group relative h-[6px] shrink-0 outline-none after:absolute after:inset-x-1 after:top-[2px] after:h-[2px] after:rounded after:bg-transparent hover:after:bg-psi-re/50 data-[separator=active]:after:bg-psi-re'
      }
    />
  );
}

function TopBar() {
  const toggle = useLab((s) => s.toggle);
  const validationOpen = useLab((s) => s.validationOpen);
  const methodOpen = useLab((s) => s.methodOpen);
  const reset = useLab((s) => s.reset);
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-line px-2 sm:px-3">
      <a href="/" className="mr-1 flex items-baseline gap-2 no-underline" aria-label="Quantum Tunneling Simulator home">
        <span className="font-semibold tracking-tight text-psi-re">qts</span>
        <span className="hidden shrink-0 text-[11px] text-dim lg:inline">quantum tunneling simulator · 1D TISE · FDM</span>
      </a>
      <PresetSwitch />
      <nav aria-label="Lab actions" className="ml-auto flex items-center gap-0.5">
        <IconButton label="Command palette" shortcut="⌘K" onClick={() => toggle('paletteOpen', true)}>
          <CmdIcon size={13} />
        </IconButton>
        <IconButton label="Validation pane" shortcut="V" pressed={validationOpen} onClick={() => toggle('validationOpen')}>
          <PanelRight size={13} />
        </IconButton>
        <IconButton label="Method drawer" shortcut="M" pressed={methodOpen} onClick={() => toggle('methodOpen')}>
          <Sigma size={13} />
        </IconButton>
        <span className="hidden sm:inline-flex">
          <IconButton label="Reset preset" shortcut="R" onClick={reset}>
            <RotateCcw size={13} />
          </IconButton>
        </span>
        <span className="hidden sm:inline-flex">
          <IconButton label="Keyboard shortcuts" shortcut="?" onClick={() => toggle('helpOpen', true)}>
            <Keyboard size={13} />
          </IconButton>
        </span>
      </nav>
    </header>
  );
}

function DesktopWorkspace() {
  const validationOpen = useLab((s) => s.validationOpen);
  return (
    <Group orientation="horizontal" className="min-h-0 flex-1 p-[6px]">
      <Panel id="main" defaultSize="74%" minSize="45%">
        <Group orientation="vertical">
          <Panel id="stage" defaultSize="70%" minSize="40%">
            <StageSwitch />
          </Panel>
          <Handle dir="v" />
          <Panel id="controls" defaultSize="30%" minSize="16%">
            <ControlsPane />
          </Panel>
        </Group>
      </Panel>
      <Handle dir="h" />
      <Panel id="side" defaultSize="26%" minSize="20%">
        <Group orientation="vertical">
          <Panel id="readout" defaultSize={validationOpen ? '50%' : '100%'} minSize="30%">
            <ReadoutPane />
          </Panel>
          {validationOpen ? (
            <>
              <Handle dir="v" />
              <Panel id="validation" defaultSize="50%" minSize="25%">
                <ValidationPane />
              </Panel>
            </>
          ) : null}
        </Group>
      </Panel>
    </Group>
  );
}

function TabletWorkspace() {
  const validationOpen = useLab((s) => s.validationOpen);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[6px] overflow-auto p-[6px]">
      <div className="h-[58vh] min-h-[340px] shrink-0">
        <StageSwitch />
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-[6px]">
        <ReadoutPane />
        {validationOpen ? <ValidationPane /> : <ControlsPane />}
      </div>
      {validationOpen ? (
        <div className="shrink-0">
          <ControlsPane />
        </div>
      ) : null}
    </div>
  );
}

function PhoneWorkspace() {
  const open = useLab((s) => s.controlsSheetOpen);
  const toggle = useLab((s) => s.toggle);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[6px] overflow-auto p-[6px] pb-20">
      <div className="h-[55vh] min-h-[320px] shrink-0">
        <StageSwitch />
      </div>
      <div className="shrink-0">
        <ReadoutPane compact />
      </div>
      <div className="shrink-0">
        <ValidationPane />
      </div>
      <Drawer.Root open={open} onOpenChange={(v) => toggle('controlsSheetOpen', v)}>
        <Drawer.Trigger className="fixed inset-x-3 bottom-9 z-30 flex h-11 items-center justify-center gap-2 rounded-qt border border-line-strong bg-pane-2 text-[12px] text-fg shadow-lg">
          <SlidersHorizontal size={14} /> controls
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/50" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] rounded-t-[10px] border-t border-line-strong bg-pane outline-none">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line-strong" />
            <Drawer.Title className="qt-label px-3 pt-2">controls</Drawer.Title>
            <Drawer.Description className="sr-only">Barrier and energy parameters</Drawer.Description>
            <div className="max-h-[75vh] overflow-auto p-1">
              <ControlsPane bare />
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}

/** Live screen-reader summary of the key result, updated at most once per second. */
function LiveSummary(): ReactNode {
  const { outcome } = useLabResult();
  const text =
    outcome.status === 'ok'
      ? `Transmission ${(outcome.run.solution.transmission * 100).toPrecision(3)} percent, ${outcome.classical.regime.replace('_', ' ')} regime`
      : `Error: ${outcome.message}`;
  return <ThrottledLive text={text} />;
}

function ThrottledLive({ text }: { text: string }) {
  const t = useThrottledText(text);
  return (
    <div id="qts-live" aria-live="polite" className="sr-only">
      {t}
    </div>
  );
}

const useThrottledText = (t: string) => useThrottled(t, 1000);

/** workspace-split shell: top bar, resizable tiling panes, status bar, palette, method drawer. */
export function Shell() {
  useShortcuts();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const tablet = useMediaQuery('(min-width: 640px)');
  const methodOpen = useLab((s) => s.methodOpen);
  return (
    <div className="flex h-full flex-col">
      <a href="#stage" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-pane focus:p-2">
        skip to plots
      </a>
      <TopBar />
      <ViewBar />
      <main className="flex min-h-0 flex-1 flex-col" aria-describedby="qts-live">
        {desktop ? <DesktopWorkspace /> : tablet ? <TabletWorkspace /> : <PhoneWorkspace />}
      </main>
      <StatusBar />
      <LiveSummary />
      <CommandPalette />
      <HelpDialog />
      {methodOpen ? (
        <Suspense fallback={null}>
          <MethodDrawer />
        </Suspense>
      ) : null}
    </div>
  );
}
