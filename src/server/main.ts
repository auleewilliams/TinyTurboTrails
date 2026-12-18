import { createServer } from 'node:http';
import { scoreApi } from './api';
import { dailyBackup, manualBackup, restore } from './backup';
import { ScoreStore } from './scores';
import { levelById } from '../world/levels';

const path = process.env.SCORES_DB ?? '/data/scores.sqlite';
const directory = process.env.SCORES_BACKUPS ?? '/backups';
const [command = 'serve', arg = '', initials = ''] = process.argv.slice(2);

if (command === 'restore') {
  restore(directory, arg, path);
  console.log('Restored', arg);
} else {
  const store = new ScoreStore(path);
  if (command === 'serve') {
    const backup = (): void => {
      try { dailyBackup(store.db, directory, new Date()); }
      catch (error) { console.error('Score backup failed', error); }
    };
    backup();
    setInterval(backup, 60 * 60 * 1000).unref();
    const server = createServer(scoreApi(store));
    server.listen(Number(process.env.PORT ?? 8787));
    const stop = (): void => { server.close(() => store.db.close()); };
    process.once('SIGTERM', stop);
    process.once('SIGINT', stop);
  } else {
    try {
      if (command === 'backup') console.log(manualBackup(store.db, directory));
      else if (command === 'remove' && levelById(arg) && /^[A-Z]{3}$/.test(initials)) {
        console.log('Scores removed', store.remove(arg, initials));
      } else throw new Error('Expected serve, backup, restore <filename> or remove <trail> <ABC>');
    } finally { store.db.close(); }
  }
}
