import { loadLevelData } from './level-data.mjs';

// The original artwork inventory stays historical as playable branches change.
export const timbersSupports = (await loadLevelData('treetop-timbers')).TREETOP_TIMBERS.platforms;
