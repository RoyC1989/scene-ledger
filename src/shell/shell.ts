import { appTitle } from '../app';
import type { Module } from '../modules/module';
import { d12Symbol } from './d12';
import { navHtml } from './nav';
import { parseRoute } from './router';

/** Draws the frame (backdrop, top bar, tabs) once, then the open view on every hash change. */
export function startShell(body: HTMLElement, modules: readonly Module[]): void {
  body.innerHTML = `${d12Symbol}
<svg class="die hope" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<svg class="die fear" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<header class="bar">
  <a class="brand" href="#/">
    <svg class="logo" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
    <span>${appTitle}<small>A GM companion, compatible with Daggerheart</small></span>
  </a>
  <nav class="tabs" aria-label="Views"></nav>
</header>
<main class="page" id="view"></main>`;

  const nav = body.querySelector<HTMLElement>('.tabs')!;
  const view = body.querySelector<HTMLElement>('#view')!;
  const ids = modules.map((m) => m.id);

  const show = () => {
    const route = parseRoute(location.hash, ids);
    const module = modules.find((m) => m.id === route.id)!;
    nav.innerHTML = navHtml(modules, module.id);
    document.title = module.id === ids[0] ? appTitle : `${module.label} · ${appTitle}`;
    module.render(view, route.rest);
  };

  window.addEventListener('hashchange', show);
  show();
}
