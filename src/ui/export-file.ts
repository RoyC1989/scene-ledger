import * as active from '../campaign/active';
import { exportCampaign, exportFileName, markExported, type Campaign } from '../campaign/campaign';

/** Saves the campaign as an export file (the browser's download) and notes when. */
export function downloadExport(campaign: Campaign): void {
  const url = URL.createObjectURL(new Blob([exportCampaign(campaign)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: exportFileName(campaign, new Date()) });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  active.change(markExported);
}
