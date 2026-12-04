/** A view of the app (Table, Cast, ...). Each lives in its own folder and is listed in `modules/index.ts`. */
export interface Module {
  /** Route id: the view opens at `#/<id>`. */
  readonly id: string;
  /** Tab label. */
  readonly label: string;
  /** Not shown as a tab (reached by a link instead). */
  readonly hidden?: boolean;
  /** Draws the view into `root`. `rest` holds the route parts after the id. */
  render(root: HTMLElement, rest: readonly string[]): void;
}

/**
 * A view that isn't built yet: a short note on what it will hold. It gets no tab, so the bar
 * only offers what works; the route still opens it, for a look ahead.
 */
export function placeholder(id: string, label: string, note: string): Module {
  return {
    id,
    label,
    hidden: true,
    render(root) {
      root.innerHTML = `<section class="glass panel placeholder"><h1>${label}</h1><p>${note}</p></section>`;
    },
  };
}
