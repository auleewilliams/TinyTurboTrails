import { expect, it, vi } from 'vitest';
import { PauseMenu } from '../src/game/pause-menu';

const neutral = { horizontal: 0, jumpHeld: false, jumpPressed: false, pausePressed: false, mutePressed: false };

function setup(fromRun = true, race = false) {
  let sound = true, rumble = true, touch = false, ghost = false;
  const resume = vi.fn(), restart = vi.fn(), leave = vi.fn();
  const menu = new PauseMenu({
    resume, restart, leave,
    soundEnabled: () => sound, rumbleEnabled: () => rumble, touchEnabled: () => touch,
    toggleSound: () => { sound = !sound; }, toggleRumble: () => { rumble = !rumble; },
    toggleTouch: () => { touch = !touch; },
    ghostEnabled: () => race ? ghost : undefined, toggleGhost: () => { ghost = !ghost; },
  });
  menu.open(fromRun);
  const selected = () => menu.targets.find(target => target.selected)!.label;
  const choose = (label: string) => menu.targets.find(target => target.label === label)!.action();
  return { menu, selected, choose, resume, restart, leave };
}

it.each([
  ['Start again', 'Start this trail again?', 'Cancel', 'Start again'],
  ['Map', 'Leave this trail?', 'Stay', 'Leave'],
])('asks before %s and returns to the same selection on cancellation', (action, title, safe, confirm) => {
  const { menu, choose, selected, resume, restart, leave } = setup();
  expect(menu.targets.map(target => target.label)).toEqual(['Resume', 'Start again', 'Settings', 'Map']);
  choose(action);
  expect(menu.title).toBe(title);
  expect(selected()).toBe(safe);
  menu.update({ ...neutral, jumpPressed: true });
  expect(menu.title).toBe('Paused');
  expect(selected()).toBe(action);
  expect(resume).not.toHaveBeenCalled();
  expect(restart).not.toHaveBeenCalled();
  expect(leave).not.toHaveBeenCalled();
  choose(action);
  choose(confirm);
  expect(action === 'Map' ? leave : restart).toHaveBeenCalledOnce();
});

it('moves once per controller direction and ignores a held face button on the new screen', () => {
  const { menu, selected, restart } = setup();
  const down = { ...neutral, vertical: 1 };
  menu.update(down); menu.update(down);
  expect(selected()).toBe('Start again');
  menu.update({ ...down, jumpPressed: true, jumpHeld: true });
  menu.update({ ...down, jumpHeld: true });
  expect(selected()).toBe('Cancel');
  expect(restart).not.toHaveBeenCalled();
  menu.update(neutral);
  menu.update({ ...neutral, horizontal: 1, jumpPressed: true });
  expect(restart).toHaveBeenCalledOnce();
});

it('requires two distinct T presses to leave a trail and ignores T from the map', () => {
  const { menu, leave, selected } = setup();
  const key = { ...neutral, trailsPressed: true };
  menu.update(key);
  expect(selected()).toBe('Stay');
  expect(leave).not.toHaveBeenCalled();
  menu.update(key);
  expect(leave).toHaveBeenCalledOnce();
  menu.open(false); menu.update(key);
  expect(menu.title).toBe('Settings');
  expect(leave).toHaveBeenCalledOnce();
});

it('keeps independent settings between visits and returns to the screen that opened them', () => {
  const { menu, selected, choose, resume } = setup();
  choose('Settings');
  expect(menu.targets.map(target => target.label)).toEqual(['Sound', 'Controller rumble', 'Touch buttons', 'Done']);
  const values = () => menu.targets.slice(0, 3).map(target => target.pressed);
  choose('Sound');
  expect(values()).toEqual([false, true, false]);
  choose('Touch buttons');
  expect(values()).toEqual([false, true, true]);
  choose('Controller rumble');
  choose('Done');
  expect(selected()).toBe('Settings');
  expect(resume).not.toHaveBeenCalled();
  menu.open(false);
  expect(values()).toEqual([false, false, true]);
  choose('Done');
  expect(resume).toHaveBeenCalledOnce();
});

it('lets a controller opt into a Race ghost, return from Settings and turn it back off', () => {
  const { menu, selected, choose } = setup(true, true);
  const ghost = () => menu.targets.find(target => target.label === 'Ghost')!;
  choose('Settings');
  expect(ghost().pressed).toBe(false);
  for (let i = 0; i < 2; i++) {
    menu.update({ ...neutral, vertical: -1 });
    menu.update(neutral);
  }
  expect(selected()).toBe('Ghost');
  menu.update({ ...neutral, jumpPressed: true });
  expect(ghost().pressed).toBe(true);
  choose('Done');
  choose('Settings');
  expect(ghost().pressed).toBe(true);
  choose('Ghost');
  expect(ghost().pressed).toBe(false);
});
