/**
 * An opaque strip pinned to the top edge, in the page's colour, so it disappears into it.
 *
 * Since iOS 26/27 an installed web app gets a system blur painted over the top of the page, deep
 * enough to soften whatever sits there. WebKit drops that blur and paints a solid status bar instead
 * when an opaque `position: fixed` element sits at the very top (at least ~6px tall, across most of
 * the width, within a few px of the edge); it looks for one by hit-testing there, so the strip must
 * stay hit-testable (no `pointer-events: none`). The shell has no fixed header (the tab bar sits at
 * the bottom), so the strip is that element. It covers only the safe-area padding, never a control.
 */
export function StatusBarCap() {
  return <div aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-2 bg-surface" />;
}
