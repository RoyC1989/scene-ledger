import { appTitle } from '../app';
import * as active from '../campaign/active';
import { isBackupDue } from '../campaign/campaign';
import type { Module } from '../modules/module';
import { lockStatus, onLockChange } from '../locked/state';
import { esc } from '../ui/html';
import { d12Symbol } from './d12';
import { navHtml } from './nav';
import { hrefFor, parseRoute } from './router';

/**
 * Draws the frame (backdrop, top bar, tabs) once, then the open view on every hash change
 * and every change to the campaign. Each draw gets a fresh element, so a view's listeners
 * never pile up.
 */
export function startShell(body: HTMLElement, modules: readonly Module[]): void {
  body.innerHTML = `${d12Symbol}
<svg class="die hope" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<svg class="die fear" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<header class="bar">
  <a class="brand" href="#/" title="${appTitle}: a GM companion, compatible with Daggerheart">
    <svg class="logo" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
    <span>${appTitle}</span>
  </a>
  <span class="campaign-bar"></span>
  <nav class="tabs" aria-label="Views"></nav>
</header>
<main class="page" id="view"></main>
<footer class="attribution" hidden>This product includes materials from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at <a href="https://www.daggerheart.com">daggerheart.com</a>. There are no previous modifications by others.</footer>`;

  const nav = body.querySelector<HTMLElement>('.tabs')!;
  const campaignBar = body.querySelector<HTMLElement>('.campaign-bar')!;
  const view = body.querySelector<HTMLElement>('#view')!;
  const attribution = body.querySelector<HTMLElement>('.attribution')!;
  const ids = modules.map((m) => m.id);
  const tabs = modules.filter((m) => !m.hidden);

  const drawCampaignBar = () => {
    const c = active.campaign();
    const backup = !active.savesOnDevice()
      ? `<a class="click backup" href="${hrefFor('campaigns')}" title="This browser won't let Scene Ledger save">Not saving</a>`
      : isBackupDue(c, new Date())
      ? `<a class="click backup" href="${hrefFor('campaigns')}" title="Last export over a week ago">Back up</a>`
      : '';
    campaignBar.innerHTML = `<a class="click ghost" href="${hrefFor('campaigns')}">${esc(c.name)} · session ${c.session}</a>${backup}`;
  };

  const show = () => {
    const route = parseRoute(location.hash, ids);
    const module = modules.find((m) => m.id === route.id)!;
    nav.innerHTML = navHtml(tabs, module.id);
    document.title = module.id === ids[0] ? appTitle : `${module.label} · ${appTitle}`;
    const fresh = document.createElement('div');
    fresh.className = 'view';
    view.replaceChildren(fresh);
    module.render(fresh, route.rest);
    drawCampaignBar();
    // The DPCGL notice shows wherever unlocked SRD numbers can appear.
    attribution.hidden = lockStatus() !== 'unlocked';
  };

  window.addEventListener('hashchange', show);
  active.onChange(show);
  onLockChange(show);
  show();
}
