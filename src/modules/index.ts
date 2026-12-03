import { campaigns } from './campaigns';
import { placeholder, type Module } from './module';

/**
 * Every view, in tab order. The first one is home; hidden views get no tab.
 * Adding, removing or reordering a view means editing this list, and nothing else.
 */
export const modules: readonly Module[] = [
  {
    ...placeholder('table', 'Table', ''),
    render(root) {
      root.innerHTML = `<section class="glass panel placeholder"><h1>Table</h1>
<p>The current scene: Fear, the roll log, the consequence guide, countdowns and the party. It's being built now.</p>
<p>Until then, try the <a class="click" href="mockups/table.html">Table view mockup</a> or the <a class="click" href="mockups/portraits.html">portraits</a>.</p></section>`;
    },
  },
  placeholder('cast', 'Cast', 'NPC cards, with placeholder portraits. Coming after the Table view.'),
  placeholder('places', 'Places', 'Location cards. Coming later.'),
  placeholder('fights', 'Fights', 'The fight builder, with the adversary types explained plainly. Coming later.'),
  placeholder('threads', 'Threads', 'Story threads. Coming later.'),
  placeholder('reference', 'Reference', 'Tiers, adversary types and conditions at a glance. Part of this step.'),
  placeholder('print', 'Print', 'Choose what to print for a paper campaign. Coming later.'),
  campaigns,
];
