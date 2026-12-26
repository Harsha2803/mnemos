"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { ArrowUp, PanelLeft, PanelRight, PanelRightOpen, X } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { CHAT_SESSIONS_QUERY_KEY } from "@/components/chat/ChatSessionList";
import { Button } from "@/components/ui/Button";
import { Truncate } from "@/components/ui/Truncate";
import { fetchSessions } from "@/lib/chat/api";
import { readLayoutPreferences, writeLayoutPreferences } from "@/lib/layoutPreferences";
import { useInspectorSelection } from "@/lib/inspector/SelectionProvider";

import { destinationFor } from "./destinations";
import { InspectorContent } from "./InspectorContent";
import { Shortcuts } from "./Shortcuts";
import { SidebarContent } from "./SidebarContent";
import { INSPECTOR_INLINE, SIDEBAR_INLINE, useMediaQuery } from "./useMediaQuery";

const SIDEBAR_ID = "workspace-sidebar";
const INSPECTOR_ID = "context-inspector";

// The default width every session starts at — `--sidebar-width` /
// `--inspector-width` (globals.css §3), read once rather than kept in sync
// with the token at every render, since a drag immediately owns the number
// from here on.
const DEFAULT_SIDEBAR_WIDTH = 260;
const DEFAULT_INSPECTOR_WIDTH = 320;

// Narrow enough to still read as a sidebar, wide enough that a session title
// is not all ellipsis; wide enough on the inspector's end that a quoted
// passage has room to breathe, capped so it cannot crowd out the conversation.
const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_MAX_WIDTH = 420;
const INSPECTOR_MIN_WIDTH = 260;
const INSPECTOR_MAX_WIDTH = 480;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * The three-column shell from DesignSystem §1: sidebar, content at a readable
 * measure, inspector. The arrangement is not a stylistic borrowing — it is this
 * product's information architecture, and the inspector is the feature.
 *
 * Below 1280px the inspector stops being a column and becomes a modal sheet;
 * below 768px the sidebar does too. That is a change of *component*, not of
 * width — a sheet traps focus, closes on Esc and restores focus to its trigger,
 * none of which a narrower column does — which is why the breakpoints are read
 * in JavaScript rather than left to CSS.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inspectorIsInline = useMediaQuery(INSPECTOR_INLINE, false);
  const sidebarIsInline = useMediaQuery(SIDEBAR_INLINE, false);
  const { selection, select } = useInspectorSelection();
  const navigationTrigger = useRef<HTMLButtonElement>(null);
  const inspectorTrigger = useRef<HTMLButtonElement>(null);
  const inspectorReturnFocus = useRef<HTMLElement | null>(null);
  const previousSelection = useRef(selection);
  const contentColumn = useRef<HTMLDivElement>(null);

  // An open conversation is chrome as much as it is prose (the composer, its
  // flow annotations, `SqlPanel`), so it gets the wider `measure-chat` column and
  // a tighter gutter rather than the `measure`/`px-6 py-8` every other route
  // reads at a document's pace. `/chat` with nothing selected is still the
  // narrow `EmptyState`, hence the trailing slash.
  const isChatSession = pathname?.startsWith("/chat/") === true;

  // Two states, not one, per panel. Pinning a panel open is a desktop layout
  // preference; opening the sheet is a transient action. Sharing one flag makes
  // the sheet spring open the moment a desktop user narrows their window.
  const [sidebarPinned, setSidebarPinned] = useState(true);
  const [sidebarSheetOpen, setSidebarSheetOpen] = useState(false);
  const [inspectorPinned, setInspectorPinned] = useState(true);
  const [inspectorSheetOpen, setInspectorSheetOpen] = useState(false);
  // With nothing selected, the inline inspector is a slim rail rather than an
  // empty 320px column. A person can still open it to read what it is for.
  const [emptyInspectorExpanded, setEmptyInspectorExpanded] = useState(false);

  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [inspectorWidth, setInspectorWidth] = useState(DEFAULT_INSPECTOR_WIDTH);
  const [preferencesHydrated, setPreferencesHydrated] = useState(false);

  // A citation or Inspect action opens its result. Resizing alone must never
  // reopen a dismissed sheet or resurrect an old selection.
  useEffect(() => {
    if (selection !== previousSelection.current && selection !== null) {
      // A real selection supersedes "opened while empty": when it is cleared
      // again the inspector goes back to being a rail.
      setEmptyInspectorExpanded(false);
      if (inspectorIsInline) setInspectorPinned(true);
      else {
        if (!inspectorSheetOpen) {
          inspectorReturnFocus.current = document.activeElement as HTMLElement;
        }
        setInspectorSheetOpen(true);
      }
    }
    previousSelection.current = selection;
  }, [selection, inspectorIsInline, inspectorSheetOpen]);

  // A selection belongs to the conversation it was made in; carrying one
  // message's evidence onto the next page would describe the wrong thing.
  useEffect(() => {
    setSidebarSheetOpen(false);
    setInspectorSheetOpen(false);
    select(null);
  }, [pathname, select]);

  useEffect(() => {
    if (sidebarIsInline) setSidebarSheetOpen(false);
    if (inspectorIsInline) setInspectorSheetOpen(false);
  }, [sidebarIsInline, inspectorIsInline]);

  useEffect(() => {
    const saved = readLayoutPreferences();
    if (saved.sidebarPinned !== undefined) setSidebarPinned(saved.sidebarPinned);
    if (saved.inspectorPinned !== undefined) setInspectorPinned(saved.inspectorPinned);
    if (saved.sidebarWidth !== undefined) {
      setSidebarWidth(clamp(saved.sidebarWidth, SIDEBAR_MIN_WIDTH, SIDEBAR_MAX_WIDTH));
    }
    if (saved.inspectorWidth !== undefined) {
      setInspectorWidth(clamp(saved.inspectorWidth, INSPECTOR_MIN_WIDTH, INSPECTOR_MAX_WIDTH));
    }
    setPreferencesHydrated(true);
  }, []);

  useEffect(() => {
    if (!preferencesHydrated) return;
    writeLayoutPreferences({ sidebarPinned, inspectorPinned, sidebarWidth, inspectorWidth });
  }, [preferencesHydrated, sidebarPinned, inspectorPinned, sidebarWidth, inspectorWidth]);

  const sidebarShowing = sidebarIsInline ? sidebarPinned : sidebarSheetOpen;
  const inspectorShowing = inspectorIsInline ? inspectorPinned : inspectorSheetOpen;
  const inspectorIsRail = inspectorPinned && selection === null && !emptyInspectorExpanded;

  // The `i` shortcut and the palette: the same thing the toolbar button does.
  const toggleInspector = useCallback(() => {
    if (inspectorIsInline) setInspectorPinned((open) => !open);
    else {
      inspectorReturnFocus.current = document.activeElement as HTMLElement | null;
      setInspectorSheetOpen((open) => !open);
    }
  }, [inspectorIsInline]);

  return (
    // `relative` here and on the content column: an absolutely positioned
    // descendant (every `sr-only` label) needs a positioned ancestor inside
    // the shell, or it is laid out against the document and makes the page
    // itself scroll past the shell — found on /memory by the screenshot run.
    <div className="workspace-shell relative flex h-dvh overflow-hidden bg-bg text-label">
      <Shortcuts onToggleInspector={toggleInspector} />
      {sidebarIsInline && (
        <nav
          id={SIDEBAR_ID}
          aria-label="Workspace"
          style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}
          className={[
            "shrink-0 overflow-hidden border-separator bg-bg-secondary",
            "transition-[width] duration-250 ease-spring",
            sidebarPinned ? "sidebar-column w-[var(--sidebar-width)] border-r" : "w-0",
          ].join(" ")}
        >
          {sidebarPinned && (
            <div className="h-full overflow-y-auto">
              <SidebarContent />
            </div>
          )}
        </nav>
      )}

      {sidebarIsInline && sidebarPinned && (
        <ResizeHandle
          label="Resize the workspace sidebar"
          width={sidebarWidth}
          min={SIDEBAR_MIN_WIDTH}
          max={SIDEBAR_MAX_WIDTH}
          onChange={setSidebarWidth}
        />
      )}

      {/* The scroll container is this column, so the toolbar can be sticky
          inside it and content genuinely passes *under* the material. A toolbar
          that is a flex sibling of a separately scrolling pane is translucent
          over nothing, which is a blur filter costing frames for no effect. */}
      <div
        ref={contentColumn}
        className={`relative flex min-w-0 flex-1 flex-col ${isChatSession ? "overflow-hidden" : "scrollbar-thin overflow-y-auto"}`}
      >
        <header className="workspace-toolbar material-chrome sticky top-0 z-20 flex min-h-14 shrink-0 items-center gap-2 border-b border-separator px-3">
          <Button
            ref={navigationTrigger}
            aria-label={sidebarShowing ? "Hide navigation" : "Show navigation"}
            aria-expanded={sidebarShowing}
            aria-controls={sidebarIsInline ? SIDEBAR_ID : undefined}
            onClick={() => {
              if (sidebarIsInline) setSidebarPinned((open) => !open);
              else setSidebarSheetOpen(true);
            }}
          >
            <PanelLeft className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
          </Button>

          <ToolbarTitle pathname={pathname} />

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              ref={inspectorTrigger}
              aria-label={inspectorShowing ? "Hide context inspector" : "Show context inspector"}
              aria-expanded={inspectorShowing}
              aria-controls={inspectorIsInline ? INSPECTOR_ID : undefined}
              onClick={() => {
                if (inspectorIsInline) setInspectorPinned((open) => !open);
                else {
                  inspectorReturnFocus.current = inspectorTrigger.current;
                  setInspectorSheetOpen(true);
                }
              }}
            >
              <PanelRight className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </div>
          {/* How far down the page the reader is, on the toolbar's own edge.
              An open conversation scrolls in its own pane and draws its own
              (`chat/[sessionId]/page.tsx`). */}
          {!isChatSession && (
            <span aria-hidden="true" className="scroll-progress absolute inset-x-0 top-full" />
          )}
        </header>

        <main className={`min-w-0 flex-1 ${isChatSession ? "flex min-h-0 flex-col" : ""}`}>
          {/* The 46rem measure (DesignSystem §2.2). Past ~75 characters the eye
              loses its place on the return sweep. An open conversation reads
              at `measure-chat` instead, with a tighter gutter — see the
              `isChatSession` comment above. */}
          <div
            // Keyed by section, not by path: moving between sections replays
            // the settle-in, moving between two conversations does not (and
            // does not remount the conversation page either).
            key={destinationFor(pathname)?.href ?? "none"}
            className={
              isChatSession
                ? "@container/content measure-chat animate-page-in mx-auto flex min-h-0 w-full flex-1 flex-col"
                : "@container/content measure animate-page-in mx-auto w-full px-4 py-4 sm:px-6 sm:py-8"
            }
          >
            {children}
          </div>
        </main>
        {!isChatSession && <BackToTop pane={contentColumn} resetKey={pathname} />}
      </div>

      {inspectorIsInline && inspectorPinned && !inspectorIsRail && (
        <ResizeHandle
          label="Resize the context inspector"
          width={inspectorWidth}
          min={INSPECTOR_MIN_WIDTH}
          max={INSPECTOR_MAX_WIDTH}
          onChange={setInspectorWidth}
          invert
        />
      )}

      {inspectorIsInline && (
        <aside
          id={INSPECTOR_ID}
          aria-label="Context inspector"
          style={{ "--inspector-width": `${inspectorWidth}px` } as CSSProperties}
          className={[
            "shrink-0 overflow-hidden border-separator bg-bg-secondary",
            "transition-[width] duration-250 ease-out",
            !inspectorPinned
              ? "w-0"
              : inspectorIsRail
                ? "w-12 border-l"
                : "inspector-column w-[var(--inspector-width)] border-l",
          ].join(" ")}
        >
          {inspectorPinned && inspectorIsRail && (
            <InspectorRail onExpand={() => setEmptyInspectorExpanded(true)} />
          )}
          {inspectorPinned && !inspectorIsRail && (
            <div className="h-full">
              <InspectorContent
                focusOnMount={selection === null}
                headerAction={
                  selection === null ? (
                    <Button
                      aria-label="Collapse context inspector to a rail"
                      className="!px-0"
                      onClick={() => setEmptyInspectorExpanded(false)}
                    >
                      <X className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                  ) : undefined
                }
              />
            </div>
          )}
        </aside>
      )}

      {!inspectorIsInline && (
        <Sheet
          side="right"
          title="Context inspector"
          open={inspectorSheetOpen}
          onOpenChange={setInspectorSheetOpen}
          returnFocus={() => inspectorReturnFocus.current ?? inspectorTrigger.current}
        >
          <InspectorContent headerAction={<SheetClose label="Close context inspector" />} />
        </Sheet>
      )}

      {!sidebarIsInline && (
        <Sheet
          side="left"
          title="Workspace"
          open={sidebarSheetOpen}
          onOpenChange={setSidebarSheetOpen}
          returnFocus={() => navigationTrigger.current}
        >
          <div
            className="h-full"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a[href]")) {
                setSidebarSheetOpen(false);
              }
            }}
          >
            <SidebarContent mobile headerAction={<SheetClose label="Close navigation" />} />
          </div>
        </Sheet>
      )}
    </div>
  );
}

/**
 * Where you are, in words: the section, and inside a conversation, which one.
 * Read from the same list the sidebar renders, so the bar and the nav cannot
 * disagree, and from the same cached session list, so naming the conversation
 * costs no request of its own.
 */
function ToolbarTitle({ pathname }: { pathname: string | null }) {
  const section = destinationFor(pathname)?.label ?? "Mnemos";
  const sessionId = pathname?.startsWith("/chat/") === true ? pathname.slice("/chat/".length) : null;
  const sessions = useQuery({
    queryKey: CHAT_SESSIONS_QUERY_KEY,
    queryFn: ({ signal }) => fetchSessions(signal),
    enabled: sessionId !== null,
  });
  const title = sessions.data?.sessions?.find((session) => session.id === sessionId)?.title;

  if (title === undefined) {
    return (
      <span className="min-w-0 flex-1 truncate text-subheadline font-semibold text-label">{section}</span>
    );
  }
  return (
    <span className="group/truncate flex min-w-0 flex-1 items-baseline gap-2 text-subheadline">
      <span className="shrink-0 text-label-secondary">{section}</span>
      <span aria-hidden="true" className="shrink-0 text-label-tertiary">/</span>
      <Truncate text={title} className="flex-1 font-semibold text-label" />
    </span>
  );
}

/**
 * The inspector with nothing to show: a 48px rail on the edge it lives on,
 * rather than 320px saying "nothing here". One control — the whole rail — opens
 * it, for anyone who wants to read what it will show.
 */
function InspectorRail({ onExpand }: { onExpand: () => void }) {
  return (
    <button
      type="button"
      onClick={onExpand}
      aria-label="Expand context inspector"
      aria-expanded={false}
      className={[
        "hit-target group flex h-full w-full flex-col items-center gap-3 pt-4",
        "text-label-secondary transition-colors duration-150 ease-standard hover:bg-fill-tertiary hover:text-label",
      ].join(" ")}
    >
      <PanelRightOpen className="size-4" strokeWidth={1.5} aria-hidden="true" />
      <span className="font-mono text-caption uppercase tracking-caps [writing-mode:vertical-rl]">
        Context
      </span>
    </button>
  );
}

/** Past this much scrolling, the top of the page is worth a control. */
const BACK_TO_TOP_AFTER_PX = 600;

/**
 * "Back to top" for a long page: it appears once the reader is well down the
 * content column and takes them to the start of it. It sits in the column's
 * own flow (`sticky`), so it scrolls with nothing and covers no toolbar.
 *
 * Focus goes with the scroll, to the first control in the toolbar. A control
 * that moves the view and then disappears from under the keyboard has helped
 * the eye and stranded everyone else.
 */
function BackToTop({
  pane,
  resetKey,
}: {
  pane: { current: HTMLDivElement | null };
  resetKey: string | null;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const element = pane.current;
    if (element === null) return;
    const onScroll = () => setShow(element.scrollTop > BACK_TO_TOP_AFTER_PX);
    onScroll();
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => element.removeEventListener("scroll", onScroll);
    // A new page starts at its own scroll position, so it is measured again.
  }, [pane, resetKey]);

  if (!show) return null;

  return (
    <div className="pointer-events-none sticky bottom-4 z-10 flex justify-end px-4">
      <button
        type="button"
        onClick={() => {
          const element = pane.current;
          // jsdom has no layout, so `scrollTo` does not exist there.
          element?.scrollTo?.({ top: 0, behavior: "smooth" });
          // This button unmounts once the page is back at the top; the
          // toolbar's first control is where a keyboard user lands instead.
          element?.querySelector<HTMLElement>("header button")?.focus({ preventScroll: true });
        }}
        className={[
          "nudge-up hit-target pointer-events-auto inline-flex items-center gap-2 rounded-full border border-separator",
          "bg-bg-tertiary px-4 text-footnote font-semibold text-label shadow-md animate-fade-in-up",
          "transition-colors duration-150 ease-standard hover:bg-fill-secondary",
        ].join(" ")}
      >
        <ArrowUp className="size-4" strokeWidth={1.5} aria-hidden="true" />
        Back to top
      </button>
    </div>
  );
}

type ResizeHandleProps = {
  /** Accessible name — there is no visible label, only a cursor affordance. */
  label: string;
  width: number;
  min: number;
  max: number;
  onChange: (width: number) => void;
  /**
   * The sidebar's handle sits on its trailing edge: dragging right grows it.
   * The inspector's handle sits on its *leading* edge, so the same rightward
   * drag has to shrink it — `invert` is that one sign flip, kept in one place
   * rather than duplicated arithmetic at each call site.
   */
  invert?: boolean;
};

/**
 * A draggable column boundary — the ARIA "window splitter" pattern: a
 * focusable `separator` with `aria-value*` describing the width it controls,
 * so a screen reader announces it as a slider rather than a decorative line.
 * Pointer drag and the arrow keys drive the same `onChange`, clamped the same
 * way, so neither path can push a panel past what the other allows.
 *
 * Not a `<button>`: nothing here is activated, only continuously adjusted,
 * which is exactly what `role="separator"` plus `aria-valuenow` is for.
 */
function ResizeHandle({ label, width, min, max, onChange, invert = false }: ResizeHandleProps) {
  const dragRef = useRef<{ x: number; width: number } | null>(null);

  function apply(delta: number, from: number): void {
    onChange(clamp(from + (invert ? -delta : delta), min, max));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
    dragRef.current = { x: event.clientX, width };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;
    if (drag === null) return;
    apply(event.clientX - drag.x, drag.width);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>): void {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const STEP = 16;
    if (event.key === "ArrowLeft") apply(-STEP, width);
    else if (event.key === "ArrowRight") apply(STEP, width);
    else return;
    event.preventDefault();
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(width)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
      className={[
        "w-1 shrink-0 cursor-col-resize touch-none select-none",
        "transition-colors duration-150 ease-standard",
        "hover:bg-accent-tint focus-visible:bg-accent-tint-hover active:bg-accent-tint-hover",
      ].join(" ")}
    />
  );
}

type SheetProps = {
  side: "left" | "right";
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: () => HTMLElement | null;
  children: ReactNode;
};

/**
 * An overlay panel on Radix's Dialog, which brings the parts most likely to be
 * got wrong by hand: focus trapping, Esc, scroll locking, and focus restored to
 * the control that opened it.
 *
 * The title is visually hidden rather than absent. Radix requires one, and the
 * requirement is right — an unnamed dialog is announced as "dialog" and nothing
 * else — but the panel already carries its own visible heading.
 */
function Sheet({ side, title, open, onOpenChange, returnFocus, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-30 bg-label-quaternary" />
        <Dialog.Content
          aria-label={title}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = returnFocus();
            if (target?.isConnected) target.focus();
          }}
          className={[
            "workspace-sheet fixed inset-y-0 z-40 w-full overflow-y-auto bg-bg-secondary shadow-lg",
            side === "right" ? "max-w-md" : "max-w-sm",
            // It slides from the edge it lives on (globals.css, `sheet-*`).
            side === "right"
              ? "sheet-right right-0 border-l border-separator"
              : "sheet-left left-0 border-r border-separator",
          ].join(" ")}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SheetClose({ label }: { label: string }) {
  return (
    <Dialog.Close asChild>
      <Button aria-label={label} className="!px-2">
        <X className="size-5" aria-hidden="true" />
      </Button>
    </Dialog.Close>
  );
}
