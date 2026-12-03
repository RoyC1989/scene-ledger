import './styles.css';
import { openSession } from './campaign/active';
import { askToKeepData } from './campaign/store';
import { modules } from './modules';
import { startShell } from './shell/shell';

await openSession();
startShell(document.body, modules);
void askToKeepData();
