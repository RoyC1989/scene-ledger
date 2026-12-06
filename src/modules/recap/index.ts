import * as active from '../../campaign/active';
import { deletePastScene, notePastScene, startNextSession } from '../../campaign/campaign';
import { lockedData, tableRules } from '../../locked/state';
import { downloadExport } from '../../ui/export-file';
import { esc } from '../../ui/html';
import type { Module } from '../module';
import { hrefFor } from '../../shell/router';
import { recapMarkdown, recapOf, sessionMarkdown, sessionsOf, type Recap, type SessionGroup } from './model';

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
/** Which sessions and scenes are open, so a redraw (after a note, say) keeps them open. */
const opened = new Set<string>();
const seen = new Set<string>();
/** Short feedback after copying, by button key. */
let copied: { key: string; text: string } | undefined;
/** Text the browser wouldn't copy, shown for the GM to copy by hand, by button key. */
let byHand: { key: string; text: string } | undefined;
/** Whether the wrap-up box is open. */
let wrapping = false;

const recapFor = (group: SessionGroup) => group.scenes.map((s) => recapOf(s, tableRules(), lockedData()));

function factsHtml(r: Recap): string {
  const fear = `gained ${r.fear.gained}, spent ${r.fear.spent}${r.fear.budget ? ` <span class="muted">(budget ${r.fear.budget[0]}–${r.fear.budget[1]})</span>` : ''}`;
  const facts: [string, string][] = [
    ...(r.rolls ? ([['Rolls', esc(r.rolls)]] as [string, string][]) : []),
    ['Fear', fear],
    ...(r.countdownsDone.length ? ([['Reached 0', esc(r.countdownsDone.join(', '))]] as [string, string][]) : []),
    ...(r.party.length ? ([[r.ongoing ? 'Party now' : 'Party at the end', r.party.map(esc).join('<br>')]] as [string, string][]) : []),
    ...(r.cast.length ? ([['Who was there', esc(r.cast.join(', '))]] as [string, string][]) : []),
  ];
  return `<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

function copyButton(key: string, label: string): string {
  const done = copied?.key === key ? `<span class="muted small" role="status">${esc(copied.text)}</span>` : '';
  return `<button class="ghost" data-copy="${esc(key)}">${label}</button>${done}`;
}

/** Where the browser blocked copying: the text, selected, to copy by hand. */
function byHandHtml(key: string): string {
  return byHand?.key === key ? `<textarea class="copy-by-hand" rows="10" readonly>${esc(byHand.text)}</textarea>` : '';
}

/** The end of a game night: copy the session recap, maybe export, start the next session. */
function wrapUpHtml(session: number): string {
  if (!wrapping) return `<button class="ghost" data-act="wrap-open">Wrap up session ${session}…</button>`;
  const c = active.campaign();
  const exportedToday = c.lastExportAt && Date.now() - Date.parse(c.lastExportAt) < 12 * 3600_000;
  return `<form class="wrap-up stack" data-form="wrap">
  <h3>Wrap up session ${session}</h3>
  <ol>
    <li>Copies this session's recap, to paste into your notes.</li>
    <li>Starts session ${session + 1}. A scene still going on carries over (it shows in both sessions).</li>
  </ol>
  <label class="check"><input type="checkbox" name="export"${exportedToday ? '' : ' checked'}> Also save a backup (export file)</label>
  <p class="row"><button>Wrap up</button><button type="button" class="ghost" data-act="wrap-cancel">Cancel</button></p>
</form>`;
}

function sceneHtml(r: Recap): string {
  const key = `scene:${r.id}`;
  // The scene still going on starts open, like its session; after that, the GM's choice sticks.
  if (r.ongoing && !seen.has(key)) opened.add(key);
  seen.add(key);
  const lines = r.happened
    .map((l) => `<li><span class="dot tone-${l.tone}"></span><span>${esc(l.title)}${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</span></li>`)
    .join('');
  const when = r.ongoing ? 'Still going on' : `Ended ${timeFormat.format(new Date(r.endedAt!))}`;
  const tools = r.ongoing
    ? `<p class="row">${copyButton(key, 'Copy as Markdown')}<a class="click ghost" href="${hrefFor('table')}">Back to the table</a></p>${byHandHtml(key)}`
    : `<form class="stack" data-form="note" data-id="${esc(r.id)}">
    <label class="field">Your note <span class="muted small" data-saved></span><textarea name="note" rows="2" maxlength="600" placeholder="What mattered in this scene? (optional)">${esc(r.note ?? '')}</textarea></label>
    <p class="row">${copyButton(key, 'Copy as Markdown')}<button class="ghost" data-delete="${esc(r.id)}">Delete scene</button></p>
  </form>${byHandHtml(key)}`;
  return `<details class="scene-recap" data-key="${esc(key)}"${opened.has(key) ? ' open' : ''}>
  <summary><b>${esc(r.title)}</b>${r.ongoing ? ' <span class="live">now</span>' : ''}<small>${esc(r.summary)}</small></summary>
  <div class="stack">
    <p class="muted small">${when}</p>
    ${factsHtml(r)}
    ${r.note ? `<blockquote>${esc(r.note)}</blockquote>` : ''}
    ${lines ? `<h3>What happened</h3><ul class="entries">${lines}</ul>` : ''}
    ${tools}
  </div>
</details>`;
}

function sessionHtml(group: SessionGroup, current: number): string {
  const key = `session:${group.session}`;
  // The session being played starts open; after that, the GM's choice sticks.
  if (group.session === current && !seen.has(key)) opened.add(key);
  seen.add(key);
  const isOpen = opened.has(key);
  const count = group.scenes.length === 1 ? '1 scene' : `${group.scenes.length} scenes`;
  const body = group.scenes.length
    ? recapFor(group).map(sceneHtml).join('')
    : `<p class="muted">Nothing logged yet. Scenes show up here once something happens in them.</p>`;
  return `<details class="glass panel session" data-key="${key}"${isOpen ? ' open' : ''}>
  <summary><h2>Session ${group.session}</h2><span class="muted small">${group.session === current ? 'this session · ' : ''}${count}</span></summary>
  <div class="stack">
    ${body}
    ${group.scenes.length || group.session === current ? `<p class="row">${group.scenes.length ? copyButton(key, 'Copy session recap') : ''}${group.session === current && !wrapping ? wrapUpHtml(current) : ''}</p>${byHandHtml(key)}` : ''}
    ${group.session === current && wrapping ? wrapUpHtml(current) : ''}
  </div>
</details>`;
}

function draw(root: HTMLElement): void {
  const c = active.campaign();
  root.innerHTML = `
<section class="glass panel stack">
  <h1>Recap</h1>
  <p class="muted">Every scene is kept once you start the next one. Open a scene to read what happened, add a note, or copy it as Markdown for your session notes. At the end of the night, <b>Wrap up</b> the session.</p>
</section>
${sessionsOf(c).map((g) => sessionHtml(g, c.session)).join('')}`;
}

function markdownFor(key: string): string {
  const c = active.campaign();
  const groups = sessionsOf(c);
  if (key.startsWith('session:')) {
    const group = groups.find((g) => `session:${g.session}` === key);
    return group ? sessionMarkdown(c.name, group.session, recapFor(group)) : '';
  }
  for (const group of groups) {
    const scene = recapFor(group).find((r) => `scene:${r.id}` === key);
    if (scene) return recapMarkdown(scene) + '\n';
  }
  return '';
}

/** Copies to the clipboard; where the browser won't, shows the text to copy by hand. */
async function copyText(root: HTMLElement, key: string, text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    copied = { key, text: 'Copied.' };
    byHand = undefined;
  } catch {
    copied = { key, text: 'This browser blocked copying: select the text below and copy it.' };
    byHand = { key, text };
  }
  draw(root);
  root.querySelector<HTMLTextAreaElement>('.copy-by-hand')?.select();
  setTimeout(() => {
    if (copied?.key !== key) return;
    copied = undefined;
    root.querySelector(`[data-copy="${CSS.escape(key)}"] + [role="status"]`)?.remove();
  }, 2500);
  return byHand === undefined;
}

const copy = (root: HTMLElement, key: string) => copyText(root, key, markdownFor(key));

/** Copies the session recap first (while the session is still the current one), then moves on. */
async function wrapUp(root: HTMLElement, alsoExport: boolean): Promise<void> {
  const session = active.campaign().session;
  const key = `session:${session}`;
  wrapping = false;
  const ok = await copyText(root, key, markdownFor(key));
  if (alsoExport) downloadExport(active.campaign());
  const copiedText = ok ? 'The recap is copied' : 'Copy the recap from the box below';
  active.changeUndoable(`Session ${session} wrapped up. ${copiedText}; session ${session + 1} starts.`, (c, now) => startNextSession(c, now, tableRules()));
}

export const recap: Module = {
  id: 'recap',
  label: 'Recap',
  render(root) {
    draw(root);

    // `toggle` doesn't bubble, so listen while it travels down.
    root.addEventListener(
      'toggle',
      (event) => {
        const details = event.target as HTMLDetailsElement;
        const key = details.dataset.key;
        if (!key) return;
        if (details.open) opened.add(key);
        else opened.delete(key);
      },
      true,
    );

    // A note saves when the GM leaves the field, without a redraw: that would swallow the click
    // that took them out of it (on Copy, say).
    root.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      if (form.dataset.form === 'wrap') void wrapUp(root, new FormData(form).has('export'));
    });
    root.addEventListener('change', (event) => {
      const area = event.target as HTMLTextAreaElement;
      const form = area.closest<HTMLFormElement>('form[data-form="note"]');
      if (!form || area.name !== 'note') return;
      const id = form.dataset.id ?? '';
      active.changeQuietly((c, now) => notePastScene(c, id, area.value, now));
      const saved = form.querySelector<HTMLElement>('[data-saved]');
      if (saved) saved.textContent = '· saved';
    });

    root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      if (button.dataset.act === 'wrap-open' || button.dataset.act === 'wrap-cancel') {
        wrapping = button.dataset.act === 'wrap-open';
        draw(root);
      }
      if (button.dataset.copy) {
        event.preventDefault();
        void copy(root, button.dataset.copy);
      }
      const id = button.dataset.delete;
      if (id) {
        event.preventDefault();
        active.changeUndoable('Scene deleted from the recap.', (c, now) => deletePastScene(c, id, now));
      }
    });
  },
};
