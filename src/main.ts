import './styles.css';
import { openSession } from './campaign/active';
import { askToKeepData } from './campaign/store';
import { startLocked } from './locked/state';
import { modules } from './modules';
import { startOffline } from './shell/offline';
import { startShell } from './shell/shell';

await openSession();
startShell(document.body, modules);
void startLocked();
void askToKeepData();
startOffline();
