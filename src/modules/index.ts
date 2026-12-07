import { campaigns } from './campaigns';
import { cast } from './cast';
import { placeholder, type Module } from './module';
import { fights } from './fights';
import { places } from './places';
import { recap } from './recap';
import { referenceView } from './reference';
import { table } from './table';

/**
 * Every view, in tab order. The first one is home; hidden views get no tab.
 * Adding, removing or reordering a view means editing this list, and nothing else.
 */
export const modules: readonly Module[] = [
  table,
  recap,
  cast,
  fights,
  places,
  placeholder('threads', 'Threads', 'Story threads. Coming later.'),
  referenceView,
  placeholder('print', 'Print', 'Choose what to print for a paper campaign. Coming later.'),
  campaigns,
];
