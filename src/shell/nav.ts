import type { Module } from '../modules/module';
import { hrefFor } from './router';

/** The view tabs, with the open one marked for screen readers and styling. */
export function navHtml(modules: readonly Pick<Module, 'id' | 'label'>[], activeId: string): string {
  return modules
    .map(({ id, label }) => {
      const on = id === activeId ? ' class="on" aria-current="page"' : '';
      return `<a href="${hrefFor(id)}"${on}>${label}</a>`;
    })
    .join('');
}
