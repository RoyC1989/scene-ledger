import { appTitle } from './app';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  root.innerHTML = `<h1>${appTitle}</h1>
<p>Under construction: the first screens arrive with roadmap step 6.</p>
<p>Until then, try the mockups: <a href="mockups/table.html">Table view</a> · <a href="mockups/portraits.html">portraits</a>.</p>`;
}
