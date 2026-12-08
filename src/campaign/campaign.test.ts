import { describe, expect, it } from 'vitest';
import {
  addPlace,
  updatePlace,
  addEncounter,
  updateEncounter,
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
  deletePastScene,
  notePastScene,
  toggleSpotlight,
  updateParty,
  type Campaign,
  asCopy,
  deleteEvent,
  editEvent,
  importChoice,
  logRoll,
  addNpc,
  updateNpc,
  joinScene,
  leaveScene,
  presentNpcs,
  startNextSession as nextSession,
} from './campaign';
import { createPlace, type Place } from './places';
import { createNpc, type Npc } from './npcs';
import { firstScene } from './campaign';
import { createCountdown } from '../core/countdowns';
import type { TableEvent } from '../core/scene';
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
  const gorge = { ...firstScene, name: 'The gorge' };
  const played = () => addEvent(fresh(), { type: 'roll', outcome: 'failureFear' }, t0);

  it('given Fear in the scene, when the next scene starts, then the Fear carries over and the events are cleared', () => {
    const c = startNextScene(played(), gorge, t0);
    expect([c.sceneStart.fear.value, c.events.length, c.sceneStart.scene.name]).toEqual([1, 0, 'The gorge']);
  });

  it('given a scene with events, when the next scene starts, then the finished scene is kept with its start and events', () => {
    const before = played();
    const [kept] = startNextScene(before, gorge, later(1)).scenes;
    expect(kept).toMatchObject({ session: 1, start: before.sceneStart, events: before.events, endedAt: later(1).toISOString() });
  });

  it('given a party, when the next scene starts, then the kept scene remembers the party as it was', () => {
    const pc = createPc('a', { name: 'Mira', ancestry: 'human', hpMax: 6, stressMax: 6, hopeMax: 6, major: 3, severe: 6 }) as Pc;
    const before = addPc(played(), pc, t0);
    expect(startNextScene(before, gorge, t0).scenes[0]?.party).toEqual([pc]);
  });

  it('given a scene where nothing was logged, when the next scene starts, then it is not kept', () => {
    expect(startNextScene(fresh(), gorge, t0).scenes).toEqual([]);
  });

  it('given two scenes ended at the same moment, when kept, then they get different ids', () => {
    const once = startNextScene(played(), gorge, t0);
    const twice = startNextScene(addEvent(once, { type: 'rest' }, t0), gorge, t0);
    expect(new Set(twice.scenes.map((s) => s.id)).size).toBe(2);
  });
});

describe('past scenes', () => {
  const withPast = () => startNextScene(addEvent(fresh(), { type: 'rest' }, t0), firstScene, t0);

  it('given a past scene, when a note is written, then it is kept trimmed', () => {
    const c = withPast();
    expect(notePastScene(c, c.scenes[0]!.id, '  The bridge fell. ', t0).scenes[0]?.note).toBe('The bridge fell.');
  });

  it('given a past scene with a note, when the note is cleared, then the note is gone', () => {
    const c = withPast();
    const noted = notePastScene(c, c.scenes[0]!.id, 'x', t0);
    expect(notePastScene(noted, c.scenes[0]!.id, ' ', t0).scenes[0]).not.toHaveProperty('note');
  });

  it('given a past scene, when deleted, then the history no longer has it', () => {
    const c = withPast();
    expect(deletePastScene(c, c.scenes[0]!.id, t0).scenes).toEqual([]);
  });
});

describe('rename and session', () => {
  it('given a blank new name, when renamed, then the old name stays', () => {
    expect(renameCampaign(fresh(), ' ', t0).name).toBe('The Salt Roads');
  });

  it('given session 1, when the next session starts, then it is session 2', () => {
    expect(startNextSession(fresh(), t0).session).toBe(2);
  });

  it('given a scene with events, when the next session starts, then its part so far is kept under the old session', () => {
    const c = startNextSession(addEvent(fresh(), { type: 'rest' }, t0), t0);
    expect(c.scenes.map((s) => s.session)).toEqual([1]);
  });

  it('given a scene with Fear and a countdown, when the next session starts, then the scene goes on with both and an empty log', () => {
    const ropes = createCountdown({ id: 'r', name: 'Ropes', kind: 'standard', start: 4 });
    let c = addEvent(fresh(), { type: 'countdownAdded', countdowns: [ropes] }, t0);
    c = startNextSession(addEvent(c, { type: 'roll', outcome: 'failureFear' }, t0), t0);
    expect([c.sceneStart.fear.value, c.sceneStart.countdowns.length, c.sceneStart.log.length, c.events.length]).toEqual([1, 1, 0, 0]);
  });

  it('given a scene where nothing was logged, when the next session starts, then nothing is kept', () => {
    expect(startNextSession(fresh(), t0).scenes).toEqual([]);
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

  it('given an export from version 2 without scene history, when imported, then the history is empty', () => {
    const { scenes: _, ...old } = fresh();
    const file = JSON.stringify({ format: 'scene-ledger/campaign', version: 2, campaign: old });
    expect(importCampaign(file).scenes).toEqual([]);
  });

  it('given an export from version 1 without a party, when imported, then it gets an empty party', () => {
    const { party: _, ...old } = fresh();
    const file = JSON.stringify({ format: 'scene-ledger/campaign', version: 1, campaign: old });
    expect(importCampaign(file).party).toEqual([]);
  });
});

describe('importChoice', () => {
  const older = newCampaign('c', 'Salt', new Date('2026-12-01T00:00:00Z'));
  const newer = { ...older, updatedAt: '2026-12-04T00:00:00.000Z' };

  it('given a campaign the device does not have, when imported, then it is new', () => {
    expect(importChoice(undefined, older)).toBe('new');
  });

  it('given an older copy on the device, when a newer file is imported, then the file replaces it', () => {
    expect(importChoice(older, newer)).toBe('replacesOlder');
  });

  it('given a newer copy on the device, when an older file is imported, then the GM has to decide', () => {
    expect(importChoice(newer, older)).toBe('deviceIsNewer');
  });
});

describe('asCopy', () => {
  it('given a file kept next to the device copy, when copied, then it gets its own id and a telling name', () => {
    const copy = asCopy(newCampaign('c', 'Salt', new Date()), 'c2', new Date());
    expect([copy.id, copy.name]).toEqual(['c2', 'Salt (from file)']);
  });
});

describe('log lines', () => {
  const t = new Date('2026-12-04T20:00:00Z');
  const played = () => [{ type: 'roll', outcome: 'failureFear', note: 'Bram slipz' }, { type: 'rest' }].reduce((c, e) => addEvent(c, e as TableEvent, t), newCampaign('c', 'Salt', t));

  it('given a typo in a roll note, when edited, then the scene has the new note', () => {
    expect(editEvent(played(), 0, 'Bram slips', t).events[0]).toMatchObject({ note: 'Bram slips' });
  });

  it('given a line in the middle, when deleted, then the scene is replayed without it', () => {
    const c = deleteEvent(played(), 0, t);
    expect([c.events.length, currentTable(c).fear.value]).toEqual([1, 0]);
  });

  it('given an index past the end, when edited, then nothing changes', () => {
    const c = played();
    expect(editEvent(c, 5, 'x', t)).toBe(c);
  });
});

describe('logRoll', () => {
  const t = new Date('2026-12-04T20:00:00Z');
  const withMira = () => toggleSpotlight(addPc(newCampaign('c', 'Salt', t), createPc('m', { name: 'Mira', ancestry: 'elf', hpMax: 6, stressMax: 6, hopeMax: 6, major: 7, severe: 14 }) as Pc, t), 'm', t);

  it('given a PC in the spotlight, when a roll is logged, then it is theirs', () => {
    expect(logRoll(withMira(), 'failureFear', '', t).events.at(-1)).toEqual({ type: 'roll', outcome: 'failureFear', who: 'Mira' });
  });

  const mira = (c: Campaign) => c.party[0]!;
  const stressed = () => updateParty(withMira(), 'm', (p) => ({ ...p, stress: { ...p.stress, marked: 2 } }), t);

  it('given a PC in the spotlight, when they roll with Hope, then they gain a Hope', () => {
    expect(mira(logRoll(withMira(), 'failureHope', '', t)).hope.marked).toBe(1);
  });

  it('given a PC in the spotlight, when they roll with Fear, then their Hope stays', () => {
    expect(mira(logRoll(withMira(), 'successFear', '', t)).hope.marked).toBe(0);
  });

  it('given a stressed PC in the spotlight, when they roll a Critical, then they gain a Hope and clear a Stress', () => {
    const c = logRoll(stressed(), 'critical', '', t);
    expect([mira(c).hope.marked, mira(c).stress.marked]).toEqual([1, 1]);
  });

  it('given a PC at full Hope, when they roll with Hope, then the roll records no effect', () => {
    const full = updateParty(withMira(), 'm', (p) => ({ ...p, hope: { ...p.hope, marked: 6 } }), t);
    expect(logRoll(full, 'successHope', '', t).events.at(-1)).not.toHaveProperty('effects');
  });

  it('given a Critical that helped a PC, when undone, then their Hope and Stress are as before', () => {
    const c = undo(logRoll(stressed(), 'critical', '', t), t);
    expect([mira(c).hope.marked, mira(c).stress.marked]).toEqual([0, 2]);
  });

  it('given a roll with Hope earlier in the log, when that line is taken out, then the Hope goes too', () => {
    const c = addEvent(logRoll(withMira(), 'successHope', '', t), { type: 'rest' }, t);
    expect(mira(deleteEvent(c, 0, t)).hope.marked).toBe(0);
  });

  it('given nobody in the spotlight, when a roll is logged with a note, then only the note is kept', () => {
    expect(logRoll(newCampaign('c', 'Salt', t), 'failureFear', ' jumps ', t).events.at(-1)).toEqual({ type: 'roll', outcome: 'failureFear', note: 'jumps' });
  });
});

describe('cast', () => {
  const hesk = createNpc('n1', { name: 'Hesk', look: 'dwarf', attitude: 'wary' }) as Npc;
  const withHesk = () => addNpc(fresh(), hesk, t0);

  it('given a new campaign, when opened, then the cast is empty', () => {
    expect(fresh().npcs).toEqual([]);
  });

  it('given an NPC, when added, then the cast holds them', () => {
    expect(withHesk().npcs.map((n) => n.name)).toEqual(['Hesk']);
  });

  it('given an NPC, when updated, then only that NPC changes', () => {
    expect(updateNpc(withHesk(), 'n1', (n) => ({ ...n, attitude: 'friendly' }), t0).npcs[0]?.attitude).toBe('friendly');
  });

  it('given an NPC, when removed, then the cast no longer has them', () => {
    expect(updateNpc(withHesk(), 'n1', () => undefined, t0).npcs).toEqual([]);
  });

  it('given a save from before the cast existed, when upgraded on import, then it gets an empty cast', () => {
    const { npcs: _gone, ...old } = fresh();
    expect(importCampaign(JSON.stringify({ format: 'scene-ledger/campaign', version: 3, campaign: old })).npcs).toEqual([]);
  });

  it('given a campaign with a cast, when exported and imported, then the NPCs come back', () => {
    expect(importCampaign(exportCampaign(withHesk())).npcs).toEqual([hesk]);
  });
});

describe('fights in the campaign', () => {
  const ambush = { id: 'e1', name: 'Ambush', tier: 1 as const, npcIds: [] };

  it('given a fight, when added, then the campaign keeps it', () => {
    expect(addEncounter(fresh(), ambush, t0).encounters).toEqual([ambush]);
  });

  it('given a fight, when removed, then the campaign no longer has it', () => {
    expect(updateEncounter(addEncounter(fresh(), ambush, t0), 'e1', () => undefined, t0).encounters).toEqual([]);
  });

  it('given a save from before fights existed, when upgraded on import, then it gets no fights', () => {
    const { encounters: _gone, ...old } = fresh();
    expect(importCampaign(JSON.stringify({ format: 'scene-ledger/campaign', version: 4, campaign: old })).encounters).toEqual([]);
  });
});

describe('places', () => {
  const mill = createPlace('p1', { name: 'The old mill', terrain: 'hills' }) as Place;
  const withMill = () => addPlace(fresh(), mill, t0);

  it('given a new place, when added, then the campaign has it', () => {
    expect(withMill().places).toEqual([mill]);
  });

  it('given a place, when changed, then the campaign has the new version', () => {
    expect(updatePlace(withMill(), 'p1', (p) => ({ ...p, mood: 'eerie' }), t0).places[0]).toHaveProperty('mood', 'eerie');
  });

  it('given a place, when removed, then the campaign no longer has it', () => {
    expect(updatePlace(withMill(), 'p1', () => undefined, t0).places).toEqual([]);
  });

  it('given a save from before places existed, when upgraded on import, then it gets no places', () => {
    const { places: _gone, ...old } = fresh();
    expect(importCampaign(JSON.stringify({ format: 'scene-ledger/campaign', version: 5, campaign: old })).places).toEqual([]);
  });
});

describe('NPCs in the scene', () => {
  const hesk = createNpc('n1', { name: 'Hesk', look: 'dwarf', attitude: 'wary' }) as Npc;
  const inScene = () => joinScene(addNpc(fresh(), hesk, t0), hesk, t0);

  it('given an NPC joins, when read, then they are present by id and name', () => {
    expect(presentNpcs(inScene())).toEqual([{ id: 'n1', name: 'Hesk' }]);
  });

  it('given an NPC already here, when they join again, then nothing is logged', () => {
    const c = inScene();
    expect(joinScene(c, hesk, t0)).toBe(c);
  });

  it('given an NPC joined, when undone, then they are out of the scene again', () => {
    expect(presentNpcs(undo(inScene(), t0))).toEqual([]);
  });

  it('given an NPC leaves, when read, then the scene is empty and the log says who left', () => {
    const c = leaveScene(inScene(), 'n1', t0);
    expect([presentNpcs(c), c.events.at(-1)]).toEqual([[], { type: 'npcLeft', id: 'n1', name: 'Hesk' }]);
  });

  it('given an NPC who is not here, when they leave, then nothing changes', () => {
    const c = fresh();
    expect(leaveScene(c, 'n1', t0)).toBe(c);
  });

  it('given an NPC in the scene, when the next session starts mid-scene, then they are still here', () => {
    expect(presentNpcs(nextSession(inScene(), t0))).toEqual([{ id: 'n1', name: 'Hesk' }]);
  });
});
