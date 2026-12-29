import './style.css';
import { RetroAudio } from './core/retro-audio';
import { mountAudioPreview } from './audio-preview';
import { GameSimulation } from './game/game-simulation';
import { BrowserInput, type InputFrame, type InputSource } from './core/input';
import { SceneHost, type Scene } from './core/scene';
import { fitGameViewport, LOGICAL_WIDTH } from './core/viewport';
import { FoundationScene } from './foundation-scene';
import { loadTrailBus } from './art/trail-bus';
import { loadTitleArtwork } from './art/title';
import { loadHenry, loadHenryPreview, loadImage } from './art/henry';
import { ArtPreviewScene } from './art/preview-scene';
import { MovementPreviewScene } from './game/movement-preview';
import { loadWorldAssetMap, loadWorldAssets } from './world/assets';
import { WorldPreviewScene } from './world/preview-scene';
import { GameplayPreviewScene, loadGameplayAssets } from './game/gameplay-preview';
import { AdventureScene } from './game/adventure-scene';
import { formatRunTime } from './game/scoring';
import { ScoreSession } from './game/score-session';
import { ScoreDialog } from './game/score-dialog';
import { MenuOverlay } from './game/menu-overlay';
import { TouchControls } from './game/touch-controls';
import { PauseMenu, drawFocusPause, drawShortcut, shortcutBounds } from './game/pause-menu';
import { loadInterfaceFonts } from './art/interface-text';
import { loadStickers } from './art/stickers';
import { loadInterfaceKit, type InterfaceKit } from './art/interface-kit';
import { DEFAULT_LEVEL, LEVELS } from './world/levels';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const main = document.querySelector<HTMLElement>('main')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const finishAward = document.querySelector<HTMLParagraphElement>('#finish-award')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
const retryButton = document.querySelector<HTMLButtonElement>('#retry')!;
const touchRail = document.querySelector<HTMLElement>('#touch-rail')!;
const touchElement = document.querySelector<HTMLElement>('#touch-controls')!;
const context = canvas.getContext('2d');

if (!context) {
  status.hidden = false;
  status.textContent = 'Canvas 2D is unavailable. Please open this preview in a supported desktop browser.';
} else {
  context.textRendering = 'geometricPrecision';
  const audio = new RetroAudio();
  let removeAudioPreview: (() => void) | undefined;
  const unlockAudio = (): void => {
    void audio.unlock();
    if (adventure && !muted && !matchMedia('(prefers-reduced-motion: reduce)').matches) void audio.preloadBus();
  };
  const input = new BrowserInput(window, unlockAudio);
  const rumble = input.rumble;
  const scenes = new SceneHost(() => { audio.stop(); rumble.stop(); });
  const simulation = new GameSimulation(scenes, input);
  const scores = new ScoreSession();
  const scoreDialog = new ScoreDialog(main, scores);
  const touch = new TouchControls(touchElement, input);
  let focused = !document.hidden && document.hasFocus();
  let userPaused = false;
  let muted = false;
  let rumbleEnabled = true;
  let request = 0;
  let ui: InterfaceKit | undefined;
  let inputSource: InputSource = 'keyboard';
  const requestedScene = new URLSearchParams(location.search).get('scene')
    ?? (new URLSearchParams(location.search).has('audio') ? 'foundation' : 'adventure');
  const artPreview = requestedScene === 'art';
  const movementPreview = requestedScene === 'movement';
  const worldPreview = requestedScene === 'world';
  const gameplayPreview = requestedScene === 'gameplay';
  const adventure = requestedScene === 'adventure';
  const touchMedia = window.matchMedia('(any-pointer: coarse)');
  const touchParameter = new URLSearchParams(location.search).get('touch');
  let touchPreference: boolean | null = touchParameter === '1' ? true : touchParameter === '0' ? false : null;
  let touchMode = false;
  document.body.classList.toggle('adventure-view', adventure);
  const debugAdventure = new URLSearchParams(location.search).get('debug') === '1';
  let assetState: 'loading' | 'ready' | 'failed' = 'loading';
  let disposed = false;

  const adventureStatus = (): string => {
    const scene = scenes.activeScene;
    if (!(scene instanceof AdventureScene)) return '';
    const book = scene.stickerBook.description;
    const discovery = scene.discoveryDescription;
    const treehouse = scene.treehouseRoom && {
      bell: 'Treehouse bell room. Bounce on the cushion to ring the bell. Walk left to the lookout or right to leave.',
      lookout: 'Treehouse lookout. Walk left to slide outside or right to return to the bell room.',
      slide: 'Treehouse slide. Returning to the porch.',
    }[scene.treehouseRoom];
    const description = scene.screenState === 'travelling' ? `Bus ride to ${scene.selectedLevelName}`
      : [treehouse, book, discovery].filter(Boolean).join(' · ');
    const score = scene.stickerBook.open ? undefined : scene.competitiveScore;
    const time = score ? formatRunTime(score.elapsedTenths) : '';
    const points = score ? `${score.finished ? 'Final score' : 'Score'} ${score.total}` : '';
    canvas.setAttribute('aria-label', description || 'Tiny Turbo Trails game');
    // The running clock is available on demand. Only announce the time at the finish.
    if (score) canvas.setAttribute('aria-description', `${points} · Time ${time}`);
    else canvas.removeAttribute('aria-description');
    const state = scene.screenState[0].toUpperCase() + scene.screenState.slice(1);
    const details = [state];
    if (!scene.stickerBook.open && (scene.screenState === 'map' || scene.screenState === 'travelling')) details.push(scene.selectedLevelName, scene.playMode);
    else if (!scene.stickerBook.open && scene.screenState !== 'title' && scene.playMode === 'Race') details.push(scene.playMode);
    if (treehouse) details.push(treehouse);
    if (book) details.push(book);
    if (discovery) details.push(discovery);
    if (scene.screenState === 'finish' && !scene.stickerBook.open) {
      details.push(`Gems ${score?.gems ?? scene.gemTotal}/${scene.trailGemTotal}`);
      if (scene.trailStarTotal) details.push(`Stars ${score?.stars ?? scene.specialTotal}/${scene.trailStarTotal}`);
    }
    if (score?.finished && scene.screenState === 'finish') {
      details.push(`Slimes ${score.slimes}`, `Time ${time}`, `Time bonus ${score.timeBonus}`);
    }
    if (points) details.push(points);
    if (scene.checkpointNotice) details.push(scene.checkpointNotice);
    if (!book && (scene.screenState === 'map' || scene.screenState === 'finish') && scene.bestTime) details.push(scene.bestTime);
    if (score?.finished && scene.screenState === 'finish' && scores.status) details.push(scores.status);
    if (debugAdventure) details.push(`X ${Math.round(scene.playerX)} Y ${Math.round(scene.playerY)} V ${Math.round(scene.playerVelocityX)} F ${scene.playerFacing}`);
    return ` · ${details.join(' · ')}`;
  };

  const inRun = (): boolean => simulation.adventure?.screenState === 'playing';
  const pauseControl = (): string => inputSource === 'controller' ? 'Start' : 'Escape';
  const pausedStatus = (): string => {
    if (pauseMenu.title !== 'Paused') return pauseMenu.title;
    return inputSource === 'touch' ? 'Paused · Tap Resume' : `Paused · ${pauseControl()} to resume`;
  };
  const previewStatus = (): string => {
    const scene = artPreview ? 'Art' : movementPreview ? 'Movement' : worldPreview ? 'World'
      : gameplayPreview ? 'Gameplay' : adventure ? 'Adventure' : 'Foundation';
    const overlay = simulation.adventure?.stickerBook;
    if (overlay?.open) {
      const hint = inputSource === 'touch' ? 'Tap Back' : `${pauseControl()} to go back`;
      return `${scene} preview${adventureStatus()} · ${hint}`;
    }
    if (simulation.adventure?.inStation) return `${scene} preview${adventureStatus()}${muted ? ' · Muted' : ''}`;
    const action = inRun() ? 'pause' : 'open Settings';
    const sound = inputSource === 'touch' ? 'Sound in Settings' : muted ? 'Muted · M to unmute' : 'M to mute';
    if (simulation.adventure?.screenState === 'travelling') {
      const skip = inputSource === 'touch' ? 'Tap Skip' : inputSource === 'controller' ? 'Face button to skip' : 'Space or Enter to skip';
      return `${scene} preview${adventureStatus()} · ${skip} · ${sound}`;
    }
    const hint = inputSource === 'touch' ? inRun() ? 'Tap Pause' : 'Tap Settings' : `${pauseControl()} to ${action}`;
    return `${scene} preview${adventure ? adventureStatus() : ''} · ${hint} · ${sound}`;
  };

  const syncTouchControls = (): void => {
    const scene = simulation.adventure;
    const playing = scene?.screenState === 'playing' && !scene.stickerBook.open
      && !scene.inStation && scene.treehouseRoom !== 'slide';
    touch.update(touchMode && focused && !userPaused && assetState === 'ready' && playing);
  };

  let aimPointer: number | undefined;
  const cancelAim = (): void => {
    if (aimPointer !== undefined && canvas.hasPointerCapture(aimPointer)) canvas.releasePointerCapture(aimPointer);
    aimPointer = undefined;
  };
  const aim = (event: PointerEvent): void => {
    if (aimPointer !== event.pointerId) return;
    const box = canvas.getBoundingClientRect();
    simulation.adventure?.aimStation(426 * (event.clientX - box.left) / box.width, 240 * (event.clientY - box.top) / box.height);
  };
  const startAim = (event: PointerEvent): void => {
    if (!simulation.adventure?.inStation || !focused || userPaused || event.button !== 0 || aimPointer !== undefined) return;
    aimPointer = event.pointerId;
    canvas.setPointerCapture(aimPointer);
    aim(event);
  };
  const endAim = (event: PointerEvent): void => {
    if (aimPointer === event.pointerId) cancelAim();
  };

  const refreshPause = (): void => {
    input.setFocused(focused);
    const paused = !focused || userPaused || scoreDialog.open || (simulation.adventure?.stickerBook.open ?? false);
    if (paused || !simulation.adventure?.inStation) cancelAim();
    simulation.setPaused(paused);
    audio.setSuspended(paused);
    rumble.setSuspended(paused);
    if (!focused) simulation.clearInput();
    status.textContent = assetState === 'failed' ? 'Game files could not load. Please try again.'
      : assetState === 'loading' ? 'Loading Tiny Turbo Trails…'
      : !focused ? 'Paused · Return to the game to continue'
      : userPaused ? pausedStatus()
      : previewStatus();
    retryButton.hidden = assetState !== 'failed' || userPaused;
    document.querySelector<HTMLElement>('.audio-preview')?.toggleAttribute('inert', userPaused || !focused);
    document.body.classList.toggle('asset-unavailable', assetState !== 'ready');
    syncTouchControls();
  };

  const syncOverlays = (): boolean => {
    if (!simulation.syncOverlays(scoreDialog.open)) return false;
    if (inRun() && !scoreDialog.open) canvas.focus({ preventScroll: true });
    refreshPause();
    return true;
  };
  const menu = new MenuOverlay(canvas, () => {
    scoreDialog.sync(inputSource);
    syncOverlays();
    if (simulation.syncRun()) canvas.focus({ preventScroll: true });
    // Replace the old native actions immediately, even between animation frames.
    if (!scoreDialog.open) menu.update(simulation.adventure, !focused, userPaused ? pauseMenu : undefined, inputSource);
  });

  let camera = fitGameViewport(0, 0, { left: 0, right: 0, top: 0, bottom: 0 });
  let lastShortcut: ReturnType<typeof shortcutBounds> | undefined;
  const syncShortcut = (): void => {
    const scene = simulation.adventure;
    const visible = focused && !userPaused && !scoreDialog.open && !scene?.stickerBook.open
      && scene?.screenState !== 'title' && scene?.screenState !== 'map' && scene?.screenState !== 'travelling';
    pauseButton.hidden = !visible;
    const rect = shortcutBounds(scene?.screenState);
    if (!visible || lastShortcut === rect) return;
    lastShortcut = rect;
    pauseButton.setAttribute('aria-label', inRun() ? 'Pause' : 'Settings');
    pauseButton.setAttribute('aria-keyshortcuts', 'Escape');
    const scale = camera.width / LOGICAL_WIDTH;
    // Expand toward the picture interior when the icon is smaller than a fingertip.
    const width = Math.min(camera.width, Math.max(44, rect.width * scale));
    const height = Math.min(camera.height, Math.max(44, rect.height * scale));
    const x = Math.max(0, Math.min(camera.width - width, (rect.x + rect.width / 2) * scale - width / 2));
    const y = Math.max(0, Math.min(camera.height - height, (rect.y + rect.height / 2) * scale - height / 2));
    Object.assign(pauseButton.style, { left: `${camera.left + x}px`, top: `${camera.top + y}px`,
      width: `${width}px`, height: `${height}px` });
  };

  const resize = (): void => {
    cancelAim();
    touch.cancelGestures();
    simulation.cancelJump();
    const padding = getComputedStyle(main);
    camera = fitGameViewport(main.clientWidth, main.clientHeight, {
      left: parseFloat(padding.paddingLeft), right: parseFloat(padding.paddingRight),
      top: parseFloat(padding.paddingTop), bottom: parseFloat(padding.paddingBottom),
    });
    for (const key of ['left', 'top', 'width', 'height'] as const) {
      main.style.setProperty(`--camera-${key}`, `${camera[key]}px`);
    }
    lastShortcut = undefined;
  };
  const applyTouchMode = (): void => {
    touchMode = touchPreference ?? touchMedia.matches;
    touchRail.hidden = !touchMode;
    if (!userPaused && touchMode) input.useTouch();
    syncTouchControls();
  };
  const resume = (): void => {
    simulation.clearInput();
    userPaused = false;
    if (inRun()) canvas.focus({ preventScroll: true });
    refreshPause();
  };
  const pauseMenu = new PauseMenu({
    resume,
    restart: () => { simulation.adventure?.restartTrail(); resume(); },
    leave: () => { simulation.adventure?.returnToTrails(); resume(); },
    soundEnabled: () => !muted,
    rumbleEnabled: () => rumbleEnabled,
    touchEnabled: () => touchMode,
    ghostEnabled: () => simulation.adventure?.playMode === 'Race' ? simulation.adventure.ghostEnabled : undefined,
    toggleSound: () => toggleMute(),
    toggleRumble: () => { rumbleEnabled = !rumbleEnabled; rumble.setEnabled(rumbleEnabled); },
    toggleTouch: () => { touchPreference = !touchMode; applyTouchMode(); },
    toggleGhost: () => {
      const scene = simulation.adventure;
      if (scene) scene.ghostEnabled = !scene.ghostEnabled;
    },
  });
  const openPause = (): void => {
    if (assetState !== 'ready' || !focused || userPaused || scoreDialog.open || simulation.adventure?.stickerBook.open) return;
    unlockAudio();
    simulation.clearInput();
    userPaused = true;
    pauseMenu.open(inRun());
    refreshPause();
  };
  const blur = (): void => {
    focused = false;
    if (userPaused && pauseMenu.confirming) pauseMenu.open(true);
    refreshPause();
  };
  const focus = (): void => { focused = !document.hidden; refreshPause(); };
  const visibility = (): void => { if (document.hidden || !document.hasFocus()) blur(); else focus(); };
  const toggleMute = (): void => { unlockAudio(); muted = !muted; audio.setMuted(muted); refreshPause(); };
  const pauseKeyDown = (event: KeyboardEvent): void => {
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    event.preventDefault(); event.stopPropagation();
    if (!event.repeat) openPause();
  };
  const retryLoading = (): void => {
    assetState = 'loading';
    refreshPause();
    location.reload();
  };
  const refreshRumble = (): void => rumble.setGameplay(simulation.adventure?.screenState === 'playing' && !simulation.adventure.stickerBook.open);

  const frame = (now: number): void => {
    syncTouchControls();
    let controls: InputFrame = input.poll(simulation.adventure?.inStation && !userPaused);
    if (inputSource !== (controls.source ?? 'keyboard')) { inputSource = controls.source ?? 'keyboard'; refreshPause(); }
    const hadScores = scoreDialog.open;
    if (focused && hadScores) scoreDialog.update(controls);
    else if (focused && !scores.view) {
      if (controls.pausePressed) {
        if (simulation.adventure?.stickerBook.open) simulation.adventure.stickerBook.close();
        else if (userPaused) pauseMenu.back();
        else if (simulation.adventure?.inStation) simulation.adventure.exitStation();
        else openPause();
        controls = input.poll();
      }
      if (controls.mutePressed) toggleMute();
      if (userPaused) {
        pauseMenu.update(controls);
        // A menu selection must not also reach gameplay or the overworld this frame.
        if (!userPaused) controls = input.poll();
      }
    }
    if (focused && !userPaused && !hadScores && !scores.view) simulation.adventure?.handleMenuInput(controls);
    scoreDialog.sync(inputSource);
    if (syncOverlays()) controls = input.poll();
    refreshRumble();
    simulation.advance(now, controls, refreshRumble);
    if (assetState === 'ready' && focused && !userPaused && adventure) {
      const message = previewStatus();
      if (status.textContent !== message) status.textContent = message;
    }
    context.imageSmoothingEnabled = false;
    scenes.render(context, !focused || userPaused);
    const scene = simulation.adventure;
    // Score lookups, initials and focus changes must not repeat a sticker or record announcement.
    const award = scene?.finishAnnouncement ?? '';
    if (finishAward.textContent !== award) finishAward.textContent = award;
    syncTouchControls();
    syncShortcut();
    if (!pauseButton.hidden) drawShortcut(context, scene?.screenState, ui);
    const trailPaused = focused && userPaused;
    if (!scoreDialog.open) menu.update(scene, !focused, trailPaused ? pauseMenu : undefined, inputSource);
    if (trailPaused) {
      pauseMenu.draw(context, inputSource, ui);
      if (!pauseMenu.settingsOpen && scene?.screenState === 'playing') {
        scene.drawHud(context, true);
        drawShortcut(context, 'playing', ui);
      }
      const message = pausedStatus();
      if (status.textContent !== message) status.textContent = message;
    } else if (!focused) drawFocusPause(context, ui);
    request = requestAnimationFrame(frame);
  };

  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  const layoutObserver = new ResizeObserver(resize);
  layoutObserver.observe(main);
  touchMedia.addEventListener('change', applyTouchMode);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', visibility);
  main.addEventListener('pointerdown', unlockAudio);
  canvas.addEventListener('pointerdown', startAim);
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerup', endAim);
  canvas.addEventListener('lostpointercapture', endAim);
  canvas.addEventListener('pointercancel', endAim);
  pauseButton.addEventListener('click', openPause);
  pauseButton.addEventListener('keydown', pauseKeyDown);
  retryButton.addEventListener('click', retryLoading);
  applyTouchMode();
  const loadScene = async (kit: Promise<InterfaceKit>): Promise<Scene> => {
    if (adventure) {
      const [title, henry, worlds, background, stickers, art, bus] = await Promise.all([
        loadTitleArtwork(), loadHenry(), loadWorldAssetMap(LEVELS.map(({ atlas }) => atlas)),
        loadImage(`${import.meta.env.BASE_URL}assets/overworld/adventure-map.png`),
        loadStickers(), kit,
        // Travel is optional if the bus artwork is unavailable. All six trails remain playable.
        loadTrailBus().catch(() => undefined),
      ]);
      return new AdventureScene(title, henry, worlds, audio, DEFAULT_LEVEL, background, rumble, stickers, art, scores, openPause, bus);
    }
    if (gameplayPreview) {
      const assets = await loadGameplayAssets();
      return new GameplayPreviewScene(assets.henry, assets.world, audio);
    }
    if (worldPreview) return new WorldPreviewScene(await loadWorldAssets());
    if (artPreview) return new ArtPreviewScene(await loadHenryPreview(), new URLSearchParams(location.search).get('animation') === 'celebrate');
    if (movementPreview) return new MovementPreviewScene(await loadHenry());
    return new FoundationScene();
  };

  resize();
  refreshPause();
  const kit = loadInterfaceKit();
  const fonts = loadInterfaceFonts().then(() => { if (!disposed) status.hidden = false; });
  void Promise.all([loadScene(kit), kit, fonts]).then(([scene, art]) => {
    if (disposed) return;
    ui = art;
    scenes.change(scene);
    removeAudioPreview = mountAudioPreview(audio);
    if (!adventure && !new URLSearchParams(location.search).has('audio')) audio.startMusic();
    assetState = 'ready';
    simulation.clearInput();
    refreshPause();
    request = requestAnimationFrame(frame);
  }).catch(() => {
    if (disposed) return;
    assetState = 'failed';
    status.hidden = false;
    refreshPause();
  });

  if (import.meta.hot) import.meta.hot.dispose(() => {
    disposed = true;
    cancelAnimationFrame(request);
    window.removeEventListener('resize', resize);
    document.removeEventListener('fullscreenchange', resize);
    layoutObserver.disconnect();
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', focus);
    document.removeEventListener('visibilitychange', visibility);
    input.dispose();
    touch.dispose();
    scenes.dispose();
    menu.dispose();
    scoreDialog.dispose();
    main.removeEventListener('pointerdown', unlockAudio);
    canvas.removeEventListener('pointerdown', startAim);
    canvas.removeEventListener('pointermove', aim);
    canvas.removeEventListener('pointerup', endAim);
    canvas.removeEventListener('lostpointercapture', endAim);
    canvas.removeEventListener('pointercancel', endAim);
    pauseButton.removeEventListener('click', openPause);
    pauseButton.removeEventListener('keydown', pauseKeyDown);
    retryButton.removeEventListener('click', retryLoading);
    touchMedia.removeEventListener('change', applyTouchMode);
    removeAudioPreview?.();
    audio.dispose();
  });
}
