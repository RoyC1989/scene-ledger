import { describe, expect, it } from 'vitest';
import {
  addEvent,
  currentTable,
  exportCampaign,
  exportFileName,
  importCampaign,
  isBackupDue,
  markExported,
  newCampaign,
  renameCampaign,
  startNextScene,
  startNextSession,
  undo,
  addPc,
  toggleSpotlight,
  updateParty,
  type Campaign,
} from './campaign';
import { firstScene } from './campaign';
import { createPc, type Pc } from './party';

const day = 24 * 60 * 60 * 1000;
const t0 = new Date('2026-12-01T19:00:00Z');
const later = (days: number) => new Date(t0.getTime() + days * day);
const fresh = () => newCampaign('c1', 'The Salt Roads', t0);

describe('newCampaign', () => {
  it('given a name, when a campaign starts, then it is at session 1 with no Fear and no events', () => {
    const c = fresh();
    expect([c.session, c.sceneStart.fear.value, c.events.length]).toEqual([1, 0, 0]);
  });

  it('given a blank name, when a campaign starts, then it gets a default name', () => {
    expect(newCampaign('c1', '  ', t0).name).toBe('New campaign');
  });
});

describe('events and undo', () => {
  it('given a roll with Fear, when added, then the current table gains a Fear', () => {
    const c = addEvent(fresh(), { type: 'roll', outcome: 'failureFear' }, t0);
    expect(currentTable(c).fear.value).toBe(1);
  });

  it('given two events, when undone once, then only the last one is dropped', () => {
    let c = addEvent(fresh(), { type: 'roll', outcome: 'failureFear' }, t0);
    c = addEvent(c, { type: 'roll', outcome: 'successFear' }, t0);
    expect(currentTable(undo(c, t0)).fear.value).toBe(1);
  });

  it('given no events, when undone, then nothing changes', () => {
    const c = fresh();
    expect(undo(c, later(1))).toBe(c);
  });

  it('given a change, when saved, then the update time moves on', () => {
    expect(addEvent(fresh(), { type: 'rest' }, later(2)).updatedAt).toBe(later(2).toISOString());
  });
});

describe('startNextScene', () => {
  it('given Fear in the scene, when the next scene starts, then the Fear carries over and the events are cleared', () => {
    const c = startNextScene(addEvent(fresh(), { type: 'roll', outcome: 'failureFear' }, t0), { ...firstScene, name: 'The gorge' }, t0);
    expect([c.sceneStart.fear.value, c.events.length, c.sceneStart.scene.name]).toEqual([1, 0, 'The gorge']);
  });
});

describe('rename and session', () => {
  it('given a blank new name, when renamed, then the old name stays', () => {
    expect(renameCampaign(fresh(), ' ', t0).name).toBe('The Salt Roads');
  });

  it('given session 1, when the next session starts, then it is session 2', () => {
    expect(startNextSession(fresh(), t0).session).toBe(2);
  });
});

describe('isBackupDue', () => {
  it('given a campaign changed after its last export a week ago, when checked, then a backup is due', () => {
    const c: Campaign = { ...addEvent(fresh(), { type: 'rest' }, later(3)), lastExportAt: t0.toISOString() };
    expect(isBackupDue(c, later(7))).toBe(true);
  });

  it('given an export six days ago, when checked, then no backup is due yet', () => {
    const c: Campaign = { ...addEvent(fresh(), { type: 'rest' }, later(3)), lastExportAt: t0.toISOString() };
    expect(isBackupDue(c, later(6))).toBe(false);
  });

  it('given a due backup, when the campaign is exported, then no backup is due any more', () => {
    const c = addEvent(fresh(), { type: 'rest' }, later(3));
    expect(isBackupDue(markExported(c, later(8)), later(8))).toBe(false);
  });

  it('given nothing changed since the last export, when checked weeks later, then no backup is due', () => {
    const c: Campaign = { ...fresh(), lastExportAt: later(1).toISOString() };
    expect(isBackupDue(c, later(30))).toBe(false);
  });
});

describe('export and import', () => {
  it('given a campaign with events, when exported and imported, then it comes back the same', () => {
    const c = addEvent(fresh(), { type: 'roll', outcome: 'critical', note: 'Mira leaps' }, t0);
    expect(importCampaign(exportCampaign(c))).toEqual(c);
  });

  it('given a name with spaces and symbols, when exported, then the file name is plain and dated', () => {
    expect(exportFileName(newCampaign('c', 'The Salt Roads!', t0), later(2))).toBe('scene-ledger-the-salt-roads-2026-12-03.json');
  });

  it('given text that is not JSON, when imported, then it fails with a plain message', () => {
    expect(() => importCampaign('hello')).toThrow("isn't JSON");
  });

  it('given JSON from another app, when imported, then it fails with a plain message', () => {
    expect(() => importCampaign('{"name":"x"}')).toThrow("isn't a Scene Ledger campaign");
  });

  it('given an export from a newer version, when imported, then it asks for a reload', () => {
    expect(() => importCampaign('{"format":"scene-ledger/campaign","version":99,"campaign":{}}')).toThrow('newer version');
  });

  it('given an export with parts missing, when imported, then it says the file is damaged', () => {
    expect(() => importCampaign('{"format":"scene-ledger/campaign","version":1,"campaign":{"id":"x"}}')).toThrow('damaged');
  });
});

describe('party', () => {
  const pc = (id: string) => createPc(id, { name: id, ancestry: 'human', hpMax: 3, stressMax: 3, hopeMax: 3, major: 2, severe: 4 }) as Pc;

  it('given a PC in the spotlight, when they are removed, then nobody has the spotlight', () => {
    const c = toggleSpotlight(addPc(fresh(), pc('a'), t0), 'a', t0);
    expect(updateParty(c, 'a', () => undefined, t0).spotlightId).toBeUndefined();
  });

  it('given a PC in the spotlight, when tapped again, then the spotlight goes off', () => {
    const c = toggleSpotlight(addPc(fresh(), pc('a'), t0), 'a', t0);
    expect(toggleSpotlight(c, 'a', t0).spotlightId).toBeUndefined();
  });

  it('given one PC in the spotlight, when another is picked, then only the new one has it', () => {
    const c = toggleSpotlight(addPc(addPc(fresh(), pc('a'), t0), pc('b'), t0), 'a', t0);
    expect(toggleSpotlight(c, 'b', t0).spotlightId).toBe('b');
  });

  it('given an export from version 1 without a party, when imported, then it gets an empty party', () => {
    const { party: _, ...old } = fresh();
    const file = JSON.stringify({ format: 'scene-ledger/campaign', version: 1, campaign: old });
    expect(importCampaign(file).party).toEqual([]);
  });
});
