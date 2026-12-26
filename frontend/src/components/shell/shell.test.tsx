import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

// The App Router double lives in `vitest.setup.ts` from A0, because the shell
// now contains components that *navigate* — `useRouter` throws outside a router,
// where `usePathname` merely returned `null`. A file-local `vi.mock` here would
// replace the global one wholesale rather than extend it, and the shell would
// lose the router it needs.

import compiledCss from "@/app/globals.css?inline";
import { LAYOUT_STORAGE_KEY } from "@/lib/layoutPreferences";
import { resolvedPx, setMediaQueries } from "@/test/harness";
import { renderWithProviders, stubJsonResponse } from "@/test/render";

import { AppShell } from "./AppShell";
import { INSPECTOR_INLINE, SIDEBAR_INLINE } from "./useMediaQuery";

const INTERACTIVE = 'button, a[href], input, select, textarea, [role="button"]';

function viewport(width: number): void {
  setMediaQueries({
    [INSPECTOR_INLINE]: width >= 1280,
    [SIDEBAR_INLINE]: width >= 768,
  });
}

function renderShell() {
  return renderWithProviders(
    <AppShell>
      <h1>Overview</h1>
    </AppShell>,
  );
}

beforeEach(() => {
  window.localStorage.removeItem(LAYOUT_STORAGE_KEY);
  // The sidebar footer calls /readyz for real. A healthy answer keeps these
  // tests about layout rather than about what a failed probe looks like — that
  // is `health.test.tsx`'s job.
  stubJsonResponse(200, { status: "ready", checks: { postgres: "ok", redis: "ok" } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the three-column shell", () => {
  it("test_the_desktop_shell_has_all_three_columns", () => {
    viewport(1440);
    renderShell();

    // Landmarks, not divs. Each is reachable by role and name, which is how a
    // screen-reader user skips between the three regions at all.
    expect(screen.getByRole("navigation", { name: "Workspace" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Context inspector" })).toBeInTheDocument();

    // With nothing selected the inspector is a slim rail, not an empty 320px
    // column: present (so it stays in the reader's mental model) but quiet.
    const inspector = screen.getByRole("complementary", { name: "Context inspector" });
    expect(inspector).toHaveClass("w-12");
    expect(screen.getByRole("button", { name: "Expand context inspector" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "No message selected" })).toBeNull();
  });

  it("test_the_empty_inspector_rail_opens_to_explain_itself_and_collapses_back", async () => {
    viewport(1440);
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "Expand context inspector" }));

    // Opened on request: the panel explains what it will show, and focus lands
    // inside it rather than on the rail control that just disappeared.
    expect(screen.getByRole("heading", { level: 3, name: "No message selected" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Context" })).toHaveFocus();
    expect(screen.getByRole("complementary", { name: "Context inspector" })).toHaveClass("inspector-column");

    await userEvent.click(screen.getByRole("button", { name: "Collapse context inspector to a rail" }));
    expect(screen.getByRole("button", { name: "Expand context inspector" })).toBeInTheDocument();
  });

  it("test_appearance_is_not_in_the_toolbar", () => {
    viewport(1440);
    renderShell();

    // Set once, rarely revisited: it lives in the account menu now, and the
    // toolbar keeps only navigation, location and inspection.
    expect(screen.getByRole("banner")).not.toContainElement(
      screen.queryByRole("radiogroup", { name: "Appearance" }),
    );
    expect(screen.queryByRole("radiogroup", { name: "Appearance" })).toBeNull();
  });

  it("test_the_inspector_collapses_and_reopens_on_the_desktop", async () => {
    viewport(1440);
    renderShell();

    const toggle = screen.getByRole("button", { name: "Hide context inspector" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAttribute("aria-controls", "context-inspector");

    await userEvent.click(toggle);

    // Collapsed, not removed: it keeps its place in the layout and in the
    // user's mental model (DesignSystem §1).
    const collapsed = screen.getByRole("complementary", { name: "Context inspector" });
    expect(collapsed).toHaveClass("w-0");
    expect(screen.queryByRole("button", { name: "Expand context inspector" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Show context inspector" }));
    expect(screen.getByRole("button", { name: "Expand context inspector" })).toBeInTheDocument();
  });

  it("test_the_sidebar_collapses_and_reopens_on_the_desktop", async () => {
    viewport(1440);
    renderShell();

    const toggle = screen.getByRole("button", { name: "Hide navigation" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAttribute("aria-controls", "workspace-sidebar");

    await userEvent.click(toggle);

    // Collapsed, not removed — the same DesignSystem §1 rule the inspector's
    // own collapse follows.
    const collapsed = screen.getByRole("navigation", { name: "Workspace" });
    expect(collapsed).toHaveClass("w-0");
    expect(screen.queryByRole("list", { name: "Sections" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Show navigation" }));
    expect(screen.getByRole("list", { name: "Sections" })).toBeInTheDocument();
  });

  it("test_saved_shell_preferences_are_restored_before_new_values_are_persisted", async () => {
    viewport(1440);
    window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify({
        sidebarPinned: false,
        inspectorPinned: true,
        sidebarWidth: 340,
        inspectorWidth: 384,
      }),
    );

    renderShell();

    await waitFor(() =>
      expect(screen.getByRole("navigation", { name: "Workspace" })).toHaveClass("w-0"),
    );
    // The rail has no width to resize; open the panel to reach its handle.
    await userEvent.click(screen.getByRole("button", { name: "Expand context inspector" }));
    expect(screen.getByRole("separator", { name: "Resize the context inspector" })).toHaveAttribute(
      "aria-valuenow",
      "384",
    );
    expect(JSON.parse(window.localStorage.getItem(LAYOUT_STORAGE_KEY) ?? "{}")).toEqual({
      sidebarPinned: false,
      inspectorPinned: true,
      sidebarWidth: 340,
      inspectorWidth: 384,
    });
  });

  it("test_dragging_the_sidebar_boundary_resizes_it", async () => {
    viewport(1440);
    renderShell();

    const handle = screen.getByRole("separator", { name: "Resize the workspace sidebar" });
    expect(handle).toHaveAttribute("aria-valuenow", "260");

    fireEvent.pointerDown(handle, { clientX: 260 });
    fireEvent.pointerMove(handle, { clientX: 340 });
    fireEvent.pointerUp(handle, { clientX: 340 });

    expect(handle).toHaveAttribute("aria-valuenow", "340");
    expect(screen.getByRole("navigation", { name: "Workspace" })).toHaveStyle({
      "--sidebar-width": "340px",
    });
  });

  it("test_the_sidebar_boundary_does_not_resize_past_its_floor_or_ceiling", async () => {
    viewport(1440);
    renderShell();

    const handle = screen.getByRole("separator", { name: "Resize the workspace sidebar" });

    fireEvent.pointerDown(handle, { clientX: 0 });
    fireEvent.pointerMove(handle, { clientX: -1000 });
    fireEvent.pointerUp(handle, { clientX: -1000 });
    expect(handle).toHaveAttribute("aria-valuenow", "200");

    fireEvent.pointerDown(handle, { clientX: 0 });
    fireEvent.pointerMove(handle, { clientX: 1000 });
    fireEvent.pointerUp(handle, { clientX: 1000 });
    expect(handle).toHaveAttribute("aria-valuenow", "420");
  });

  it("test_the_arrow_keys_resize_the_inspector_boundary_inverted", async () => {
    viewport(1440);
    renderShell();
    await userEvent.click(screen.getByRole("button", { name: "Expand context inspector" }));

    // The inspector sits on the right, so its handle is on its *leading*
    // edge — the same rightward motion that grows the sidebar has to shrink
    // the inspector, which is what `invert` on this call site is for.
    const handle = screen.getByRole("separator", { name: "Resize the context inspector" });
    expect(handle).toHaveAttribute("aria-valuenow", "320");

    handle.focus();
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "304");

    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(handle).toHaveAttribute("aria-valuenow", "336");
  });

  it("test_below_1280px_the_inspector_becomes_an_overlay_sheet", async () => {
    viewport(900);
    renderShell();

    // The sidebar is still a column at 900px — only the inspector has moved.
    expect(screen.getByRole("navigation", { name: "Workspace" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Context inspector" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Show context inspector" }));

    // A dialog, not a narrower column: focus is trapped and Esc closes it,
    // which is the behaviour a column cannot provide.
    const sheet = screen.getByRole("dialog", { name: "Context inspector" });
    expect(sheet).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "No message selected" }),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("test_below_768px_the_sidebar_becomes_an_overlay_sheet_too", async () => {
    viewport(600);
    renderShell();

    expect(screen.queryByRole("navigation", { name: "Workspace" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Show navigation" }));

    const sheet = screen.getByRole("dialog", { name: "Workspace" });
    expect(sheet).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Sections" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("test_each_sheet_slides_from_the_edge_it_lives_on", async () => {
    viewport(600);
    renderShell();

    await userEvent.click(screen.getByRole("button", { name: "Show navigation" }));
    expect(screen.getByRole("dialog", { name: "Workspace" })).toHaveClass("sheet-left");
    await userEvent.keyboard("{Escape}");

    await userEvent.click(screen.getByRole("button", { name: "Show context inspector" }));
    expect(screen.getByRole("dialog", { name: "Context inspector" })).toHaveClass("sheet-right");
  });

  it("test_back_to_top_appears_only_well_down_a_long_page_and_returns_focus_to_the_toolbar", async () => {
    viewport(1440);
    renderShell();
    const column = screen.getByRole("main").parentElement as HTMLElement;
    const scrollTo = vi.fn();
    column.scrollTo = scrollTo;

    expect(screen.queryByRole("button", { name: "Back to top" })).toBeNull();

    column.scrollTop = 200;
    fireEvent.scroll(column);
    expect(screen.queryByRole("button", { name: "Back to top" })).toBeNull();

    column.scrollTop = 900;
    fireEvent.scroll(column);
    await userEvent.click(screen.getByRole("button", { name: "Back to top" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(screen.getByRole("button", { name: "Hide navigation" })).toHaveFocus();
  });

  it("mobile navigation closes by touch and returns focus to its opener", async () => {
    viewport(320);
    renderShell();
    const opener = screen.getByRole("button", { name: "Show navigation" });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });

  it("following even the current navigation link dismisses the mobile sheet", async () => {
    viewport(320);
    renderShell();
    await userEvent.click(screen.getByRole("button", { name: "Show navigation" }));
    await userEvent.click(screen.getByRole("link", { name: "Overview" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("test_the_shell_has_no_axe_violations", async () => {
    viewport(1440);
    const { container } = renderShell();

    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it("test_every_interactive_target_is_at_least_44px", async () => {
    viewport(1440);
    renderShell();

    const targets = Array.from(document.body.querySelectorAll(INTERACTIVE));
    expect(targets.length).toBeGreaterThanOrEqual(5);

    for (const target of targets) {
      const label = target.getAttribute("aria-label") ?? target.textContent ?? "(unnamed)";
      const minHeight = resolvedPx(target, "min-height");
      const minWidth = resolvedPx(target, "min-width");

      expect(minHeight, `${label}: no resolvable min-height`).not.toBeNull();
      expect(minWidth, `${label}: no resolvable min-width`).not.toBeNull();
      expect(minHeight as number, `${label}: min-height`).toBeGreaterThanOrEqual(44);
      expect(minWidth as number, `${label}: min-width`).toBeGreaterThanOrEqual(44);
    }
  });

  it("test_only_the_toolbar_is_translucent_and_it_has_an_opaque_fallback", () => {
    viewport(1440);
    renderShell();

    // One material, for one job (DesignSystem §2.4): content scrolls under the
    // sticky toolbar, so it is translucent paper; nothing scrolls under the
    // sidebar, so it is opaque. The material carries its fallback — a browser
    // without backdrop-filter must get an opaque bar, not a see-through one.
    const sidebar = screen.getByRole("navigation", { name: "Workspace" });
    expect(sidebar).not.toHaveClass("material-chrome");
    expect(sidebar).toHaveClass("bg-bg-secondary");
    expect(screen.getByRole("banner")).toHaveClass("material-chrome");
    expect(compiledCss).toMatch(
      /@supports not \(backdrop-filter: blur\(1px\)\)[\s\S]{0,200}background-color:\s*var\(--bg-secondary\)/,
    );
  });

  it("test_the_content_column_is_capped_at_the_readable_measure", () => {
    viewport(1440);
    renderShell();

    const heading = screen.getByRole("heading", { name: "Overview" });
    const measured = heading.closest(".measure");
    expect(measured, "content is not inside a .measure container").not.toBeNull();

    // 46rem at the 16px root the tokens assume. Line length is a legibility
    // control, not a layout preference (DesignSystem §2.2).
    expect(window.getComputedStyle(measured as Element).maxWidth).toBe("var(--measure)");
    expect(compiledCss).toMatch(/--measure:\s*46rem/);
  });
});
