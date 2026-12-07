import type { TypeCard } from '../guidance';
import { esc } from './html';

/** An adversary type's card text (without its name): what it is, how to use it, when not to, an example. */
export function typeCardHtml(card: TypeCard): string {
  return `${esc(card.gist)} <span class="muted">${esc(card.atTable)}</span>
<span class="type-more"><b>Not a good fit when</b> ${esc(card.notWhen)}</span>
<span class="type-more"><b>For example</b> ${esc(card.example)}</span>`;
}
