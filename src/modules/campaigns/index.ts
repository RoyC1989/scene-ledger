import * as active from '../../campaign/active';
import {
  exportCampaign,
  exportFileName,
  markExported,
  renameCampaign,
  startNextSession,
  type Campaign,
} from '../../campaign/campaign';
import { isKept } from '../../campaign/store';
import { lockAgain, lockStatus, tableRules, unlock } from '../../locked/state';
import { esc } from '../../ui/html';
import type { Module } from '../module';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const shortDate = (iso?: string) => (iso ? dateFormat.format(new Date(iso)) : 'never');

function download(campaign: Campaign): void {
  const url = URL.createObjectURL(new Blob([exportCampaign(campaign)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: exportFileName(campaign, new Date()) });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  active.change(markExported);
}

const keptLine = (n: number) =>
  n === 0 ? 'Finished scenes are kept here for the recap once you start the next one.' : `${n === 1 ? '1 finished scene is' : `${n} finished scenes are`} kept for the recap.`;

let unlockError: string | undefined;

function numbersHtml(): string {
  const status = lockStatus();
  const body =
    status === 'unlocked'
      ? `<p>Unlocked on this device: damage dice, Fear budgets, the countdown chart and tier details are on.</p>
  <p class="row"><button class="ghost" data-action="lock">Lock again on this device</button></p>`
      : status === 'locked'
        ? `<p class="muted">The benchmark numbers from the SRD are in this copy, encrypted. Type the passphrase once on each device to switch them on.
  The passphrase isn't stored; this device keeps a key that only opens this copy.</p>
  <form class="row" data-form="unlock">
    <label class="field">Passphrase <input name="passphrase" type="password" autocomplete="current-password" required></label>
    <button>Unlock</button>
  </form>${unlockError ? `<p class="warn">${esc(unlockError)}</p>` : ''}`
        : `<p class="muted">This copy of the app has no rules numbers (previews never do). Everything else works; damage dice and Fear budgets stay hidden.</p>`;
  return `<section class="glass panel stack"><h2>Rules numbers</h2>${body}</section>`;
}

function storageNote(kept: boolean): string {
  if (!active.savesOnDevice()) {
    return `<p class="warn">This browser won't let Scene Ledger save (a private window?). The campaign lives in this tab only: export it before you close the tab.</p>`;
  }
  return kept
    ? '<p class="muted small">This browser has agreed to keep the save.</p>'
    : '<p class="muted small">This browser may clear the save if the site goes unused for a while. On a tablet, add Scene Ledger to the home screen, and export now and then.</p>';
}

function campaignRow(c: Campaign, openId: string): string {
  const actions =
    c.id === openId
      ? '<span class="muted">Open now</span>'
      : `<button data-open="${esc(c.id)}">Open</button><button class="ghost" data-delete="${esc(c.id)}">Delete</button>`;
  return `<li><span><b>${esc(c.name)}</b><small>Session ${c.session} · changed ${shortDate(c.updatedAt)}</small></span><span class="row">${actions}</span></li>`;
}

async function draw(root: HTMLElement): Promise<void> {
  const c = active.campaign();
  const all = (await active.allCampaigns()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const kept = await isKept();
  root.innerHTML = `
<section class="glass panel stack">
  <h1>${esc(c.name)}</h1>
  <form class="row" data-form="rename">
    <label class="field">Name <input name="name" value="${esc(c.name)}" maxlength="80" required></label>
    <button>Rename</button>
  </form>
  <p class="row">Session ${c.session} <button data-action="next-session">Start session ${c.session + 1}</button></p>
  <p class="muted small">${keptLine(c.scenes.length)} A scene that's still going on when you start a new session is kept in two parts, one per session.</p>
</section>

<section class="glass panel stack">
  <h2>Back up</h2>
  <p class="muted">Campaigns are saved in this browser, on this device only. To move one to another device or keep a copy,
  export it and import the file there. Last export: <b>${shortDate(c.lastExportAt)}</b>.</p>
  <p class="row">
    <button data-action="export">Export campaign</button>
    <label class="click">Import a campaign…<input type="file" accept=".json,application/json" data-action="import" hidden></label>
  </p>
  ${storageNote(kept)}
</section>

${numbersHtml()}

<section class="glass panel stack">
  <h2>Campaigns on this device</h2>
  <ul class="list">${all.map((x) => campaignRow(x, c.id)).join('')}</ul>
  <form class="row" data-form="new">
    <label class="field">New campaign <input name="name" placeholder="Name" maxlength="80" required></label>
    <button>Create and open</button>
  </form>
</section>`;
}

export const campaigns: Module = {
  id: 'campaigns',
  label: 'Campaign',
  hidden: true,
  render(root) {
    void draw(root);

    root.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      const name = String(new FormData(form).get('name') ?? '');
      if (form.dataset.form === 'rename') active.change((c, now) => renameCampaign(c, name, now));
      if (form.dataset.form === 'new') void active.createCampaign(name);
      if (form.dataset.form === 'unlock') {
        const passphrase = String(new FormData(form).get('passphrase') ?? '');
        const button = form.querySelector('button');
        if (button) button.disabled = true;
        unlock(passphrase).then(
          () => (unlockError = undefined),
          (error: Error) => {
            unlockError = error.message;
            void draw(root);
          },
        );
      }
    });

    root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      const c = active.campaign();
      if (button.dataset.action === 'export') download(c);
      if (button.dataset.action === 'next-session') active.changeUndoable(`Session ${c.session + 1} started.`, (c, now) => startNextSession(c, now, tableRules()));
      if (button.dataset.action === 'lock') void lockAgain();
      if (button.dataset.open) void active.switchTo(button.dataset.open);
      if (button.dataset.delete) void active.deleteCampaign(button.dataset.delete);
    });

    root.addEventListener('change', async (event) => {
      const input = event.target as HTMLInputElement;
      const file = input.files?.[0];
      if (input.dataset.action !== 'import' || !file) return;
      try {
        await active.importFile(await file.text(), (onDevice, fromFile) =>
          confirm(
            `This device has a newer copy of "${onDevice.name}" (changed ${shortDate(onDevice.updatedAt)}) than the file (changed ${shortDate(fromFile.updatedAt)}).\n\nImport the file as a separate copy? The device copy stays as it is.`,
          ),
        );
      } catch (error) {
        alert((error as Error).message);
      }
      input.value = '';
    });
  },
};
