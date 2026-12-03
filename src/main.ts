import { appTitle } from './app';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  root.innerHTML = `<h1>${appTitle}</h1><p>Under construction: the first screen arrives with roadmap step 5.</p>`;
}
