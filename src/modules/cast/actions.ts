import * as active from '../../campaign/active';
import { updateNpc } from '../../campaign/campaign';
import { ATTITUDES, withAttitude, withVariant, type Attitude } from '../../campaign/npcs';
import { lookCount, shownVariant } from '../../ui/portraits';

/**
 * Taps that work the same on an NPC card wherever it's open (Cast or Table): an attitude chip,
 * or Another look. Returns whether it handled the tap.
 */
export function handleCardTap(button: HTMLElement): boolean {
  const { act, id, attitude } = button.dataset;
  if (attitude && id && (ATTITUDES as readonly string[]).includes(attitude)) {
    active.change((c, now) => updateNpc(c, id, (n) => withAttitude(n, attitude as Attitude), now));
    return true;
  }
  if (act === 'another-look' && id) {
    active.change((c, now) => updateNpc(c, id, (n) => withVariant(n, (shownVariant(n.name, n.look, n.variant) + 1) % lookCount(n.look)), now));
    return true;
  }
  return false;
}
