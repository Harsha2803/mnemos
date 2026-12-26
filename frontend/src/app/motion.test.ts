import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import compiledCss from "./globals.css?inline";

const frontendRoot = resolve(process.cwd());
const source = readFileSync(join(frontendRoot, "src/app/globals.css"), "utf8");

/** The body of every `@keyframes` in the stylesheet, by name. */
function keyframes(): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of source.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?)\n\}/g)) {
    found.set(match[1] as string, match[2] as string);
  }
  return found;
}

describe("the motion layer", () => {
  it("test_every_keyframe_moves_only_opacity_transform_or_a_background_position", () => {
    // DesignSystem §2.5: a motion that animates layout (width, height, margin,
    // top) costs a reflow per frame and leaves a jump when reduced motion
    // collapses it. Opacity and transform do neither; `background-position` is
    // the one addition, for the shimmer, and it repaints one element only.
    const allowed = new Set(["opacity", "transform", "background-position"]);
    const offenders: string[] = [];
    for (const [name, body] of keyframes()) {
      for (const declaration of body.matchAll(/([a-z-]+)\s*:/g)) {
        const property = declaration[1] as string;
        if (!allowed.has(property)) offenders.push(`${name}: ${property}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("test_every_animation_and_transition_runs_on_a_motion_token", () => {
    // A literal `200ms` in one rule is a motion nobody can retune from §2.5.
    // The reduced-motion block is the one place a literal duration belongs.
    const withoutReducedMotion = source.replace(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/,
      "",
    );
    const offenders: string[] = [];
    for (const match of withoutReducedMotion.matchAll(/^\s*(animation|transition)[\w-]*:\s*([^;]+);/gm)) {
      const value = match[2] as string;
      if (/(?<![\w-])\d*\.?\d+m?s\b/.test(value)) offenders.push(`${match[1]}: ${value.trim()}`);
    }
    expect(offenders).toEqual([]);
  });

  it("test_a_sheet_leaves_by_its_own_keyframes_not_its_entrance_reversed", () => {
    // Radix's `Presence` waits for an exit only when the animation *name*
    // changes on close. An entrance played in reverse keeps its name, so the
    // node is removed at once and the exit never shows.
    for (const side of ["left", "right"]) {
      const closed = new RegExp(
        `\\.sheet-${side}\\[data-state="?closed"?\\]\\s*\\{[^}]*animation:\\s*sheet-out-${side}\\b`,
      );
      expect(compiledCss).toMatch(closed);
    }
    expect(compiledCss).toMatch(
      /\.sheet-overlay\[data-state="?closed"?\]\s*\{[^}]*animation:\s*dialog-overlay-out\b/,
    );
  });

  it("test_the_scroll_progress_line_is_absent_where_scroll_timelines_are_not_supported", () => {
    // Without a timeline the animation would run once on a clock and leave a
    // full bar on every page, which says "you are at the end" to everyone.
    expect(compiledCss).toMatch(/\.scroll-progress\s*\{[^}]*display:\s*none/);
    expect(compiledCss).toMatch(
      /@supports \(animation-timeline: scroll\(\)\)\s*\{\s*\.scroll-progress\s*\{[^}]*animation-timeline:\s*scroll\(nearest block\)/,
    );
  });

  it("test_only_a_hovering_pointer_lifts_the_primary_button", () => {
    // On touch, :hover sticks after a tap and the button would stay raised.
    expect(compiledCss).toMatch(
      /@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*?\.btn-filled:hover\s*\{[^}]*translateY\(-1px\)/,
    );
    const outsideMedia = compiledCss.replace(/@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*?\n {2}\}/g, "");
    expect(outsideMedia).not.toMatch(/\.btn-filled:hover/);
  });
});
