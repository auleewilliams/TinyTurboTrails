import './style.css';
import { RetroAudio } from './core/retro-audio';
import { mountAudioPreview } from './audio-preview';
import { SimulationClock } from './core/clock';
import { BrowserInput, type InputFrame, type InputSource } from './core/input';
import { SceneHost } from './core/scene';
import { fitGameViewport, fitTouchViewport } from './core/viewport';
import { FoundationScene } from './foundation-scene';
import { loadTitleArtwork } from './art/title';
import { loadHenry, loadHenryPreview } from './art/henry';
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
import { PauseMenu, drawFocusPause } from './game/pause-menu';
import { loadImage } from './art/henry';
import { loadSpellingAssets } from './art/spelling';
import { loadInterfaceKit, type InterfaceKit } from './art/interface-kit';
import { DEFAULT_LEVEL, LEVELS } from './world/levels';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const main = document.querySelector<HTMLElement>('main')!;
const feedbackControls = document.querySelector<HTMLElement>('.feedback-controls')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
const retryButton = document.querySelector<HTMLButtonElement>('#retry')!;
const touchToggle = document.querySelector<HTMLButtonElement>('#touch-toggle')!;
const touchRail = document.querySelector<HTMLElement>('#touch-rail')!;
const touchElement = document.querySelector<HTMLElement>('#touch-controls')!;
const context = canvas.getContext('2d');

if (!context) {
  status.textContent = 'Canvas 2D is unavailable. Please open this preview in a supported desktop browser.';
} else {
  const clock = new SimulationClock();
  const audio = new RetroAudio();
  const removeAudioPreview = mountAudioPreview(audio);
  const unlockAudio = (): void => { void audio.unlock(); };
  const input = new BrowserInput(window, () => { void audio.unlock().catch(() => {}); });
  const rumble = input.rumble;
  const scenes = new SceneHost(() => { audio.stop(); rumble.stop(); });
  const menu = new MenuOverlay(canvas);
  const scores = new ScoreSession();
  const scoreDialog = new ScoreDialog(main, scores);
  const touch = new TouchControls(touchElement, input);
  let focused = !document.hidden && document.hasFocus();
  let userPaused = false;
  let muted = false;
  let rumbleEnabled = true;
  let request = 0;
  let pendingJump = false;
  let educationRevision = 0;
  let ui: InterfaceKit | undefined;
  const educationScene = (): AdventureScene | undefined => scenes.activeScene instanceof AdventureScene ? scenes.activeScene : undefined;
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
  let assetState: 'loading' | 'ready' | 'failed' = artPreview || movementPreview || worldPreview || gameplayPreview || adventure ? 'loading' : 'ready';
  let disposed = false;

  const adventureStatus = (): string => {
    const scene = scenes.activeScene;
    if (!(scene instanceof AdventureScene)) return '';
    const education = scene.educationDescription;
    const sandcastle = scene.sandcastleDescription;
    const description = scene.inTreehouse
      ? `Treehouse. Bounce on the cushion to ring the bell. Walk right to leave. ${education}`
      : [education, sandcastle].filter(Boolean).join(' · ');
    const score = scene.educationOverlay.open ? undefined : scene.competitiveScore;
    const time = score ? formatRunTime(score.elapsedTenths) : '';
    const points = score ? `${score.finished ? 'Final score' : 'Score'} ${score.total}` : '';
    canvas.setAttribute('aria-label', description || 'Tiny Turbo Trails game');
    // The running clock is available on demand. Only announce the time at the finish.
    if (score) canvas.setAttribute('aria-description', `${points} · Time ${time}`);
    else canvas.removeAttribute('aria-description');
    const state = scene.screenState[0].toUpperCase() + scene.screenState.slice(1);
    const details = [state];
    if (scene.playMode === 'Competitive' && !scene.educationOverlay.open) details.push(scene.playMode);
    if (scene.inTreehouse) details.push('Treehouse');
    if (education) details.push(education);
    if (sandcastle) details.push(sandcastle);
    if (scene.screenState === 'finish') details.push(`Gems ${score?.gems ?? scene.gemTotal}/${scene.trailGemTotal}`);
    if (score?.finished && scene.screenState === 'finish') {
      if (scene.trailStarTotal) details.push(`Stars ${score.stars}/${scene.trailStarTotal}`);
      details.push(`Slimes ${score.slimes}`, `Time ${time}`, `Time bonus ${score.timeBonus}`);
    }
    if (points) details.push(points);
    if (score?.finished && scene.screenState === 'finish' && scores.status) details.push(scores.status);
    if (debugAdventure) details.push(`X ${Math.round(scene.playerX)} Y ${Math.round(scene.playerY)} V ${Math.round(scene.playerVelocityX)} F ${scene.playerFacing}`);
    return ` · ${details.join(' · ')}`;
  };

  const pauseControl = (): string => inputSource === 'touch' ? 'Tap Pause' : inputSource === 'controller' ? 'Start' : 'Escape';
  const previewStatus = (): string => `${artPreview ? 'Art' : movementPreview ? 'Movement' : worldPreview ? 'World' : gameplayPreview ? 'Gameplay' : adventure ? 'Adventure' : 'Foundation'} preview${adventure ? adventureStatus() : ''} · ${pauseControl()} to ${educationScene()?.educationOverlay.open ? 'leave activity' : 'pause'} · ${inputSource === 'touch' ? 'Sound in Pause' : muted ? 'Muted · M to unmute' : 'M to mute'}`;

  const syncTouchControls = (): void => {
    const scene = educationScene();
    const playing = scene?.screenState === 'playing' && !scene.educationOverlay.open;
    touch.update(touchMode && focused && !userPaused && assetState === 'ready' && playing);
  };

  const refreshPause = (): void => {
    input.setFocused(focused);
    const paused = !focused || userPaused || scoreDialog.open || (educationScene()?.educationOverlay.open ?? false);
    clock.setPaused(paused);
    audio.setSuspended(paused);
    rumble.setSuspended(paused);
    if (!focused || userPaused) {
      input.clear();
      pendingJump = false;
    }
    status.textContent = assetState === 'failed' ? 'Artwork could not load. Reload to retry.'
      : assetState === 'loading' ? 'Loading artwork…'
      : !focused ? 'Paused · Return to the game to continue'
      : userPaused ? `Paused · ${inputSource === 'touch' ? 'Tap Resume' : inputSource === 'controller' ? 'Start' : 'Escape'} to resume`
      : previewStatus();
    retryButton.hidden = assetState !== 'failed' || userPaused;
    pauseButton.style.visibility = !focused || userPaused || educationScene()?.educationOverlay.open ? 'hidden' : '';
    document.querySelector<HTMLElement>('.audio-preview')?.toggleAttribute('inert', userPaused || !focused);
    document.body.classList.toggle('asset-unavailable', assetState !== 'ready');
    syncTouchControls();
  };

  const resize = (): void => {
    // A layout observer can run after a frame. Cancel stale fingers without
    // hiding the controls until the next frame.
    touch.cancelGestures();
    pendingJump = false;
    const padding = getComputedStyle(main);
    const size = touchMode
      ? fitTouchViewport(main.clientWidth, main.clientHeight, {
        left: parseFloat(padding.paddingLeft), right: parseFloat(padding.paddingRight),
        top: parseFloat(padding.paddingTop), bottom: parseFloat(padding.paddingBottom),
      })
      : fitGameViewport(main.clientWidth, main.clientHeight, feedbackControls.getBoundingClientRect());
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    canvas.style.left = `${size.left}px`;
    canvas.style.top = `${size.top}px`;
    // Both overlay and utility controls follow the actual fitted camera, including letterboxing.
    main.style.setProperty('--camera-left', `${size.left}px`);
    main.style.setProperty('--camera-top', `${size.top}px`);
    main.style.setProperty('--camera-width', `${size.width}px`);
    main.style.setProperty('--camera-height', `${size.height}px`);
    feedbackControls.classList.toggle('touch-letterbox', touchMode
      && main.clientHeight - parseFloat(padding.paddingBottom) - size.top - size.height
        >= feedbackControls.getBoundingClientRect().height + 16);
  };
  const applyTouchMode = (): void => {
    touchMode = adventure && (touchPreference ?? touchMedia.matches);
    document.body.classList.toggle('touch-mode', touchMode);
    touchRail.hidden = !touchMode;
    touchToggle.hidden = !adventure || (!touchMedia.matches && touchParameter === null);
    touchToggle.setAttribute('aria-pressed', String(touchMode));
    touchToggle.textContent = `Touch: ${touchMode ? 'on' : 'off'}`;
    input.clear(); pendingJump = false;
    if (touchMode) input.useTouch();
    resize(); refreshPause();
  };
  const toggleTouch = (): void => { touchPreference = !touchMode; applyTouchMode(); };
  const touchToggleKeyDown = (event: KeyboardEvent): void => {
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    event.preventDefault(); event.stopPropagation();
    if (!event.repeat) toggleTouch();
  };
  const clearGameplayInput = (): void => {
    input.clear(); pendingJump = false;
  };
  const resume = (preserveFreshMovement = false): void => {
    if (preserveFreshMovement) input.clearForResume();
    else clearGameplayInput();
    userPaused = false; pauseMenu.reset(); pendingJump = false; refreshPause();
  };
  const pauseMenu = new PauseMenu(resume, () => {
    const scene = scenes.activeScene;
    if (!(scene instanceof AdventureScene) || scene.screenState !== 'playing') return;
    clearGameplayInput();
    scene.returnToTrails();
    resume();
  }, {
    hasRun: () => educationScene()?.screenState === 'playing',
    soundEnabled: () => !muted, rumbleEnabled: () => rumbleEnabled,
    toggleSound: () => toggleMute(), toggleRumble: () => toggleRumble(),
  });
  const openPause = (): void => { unlockAudio(); userPaused = true; pauseMenu.reset(); refreshPause(); };
  const blur = (): void => { focused = false; pauseMenu.reset(); refreshPause(); };
  const focus = (): void => { focused = !document.hidden; refreshPause(); };
  const visibility = (): void => {
    focused = !document.hidden && document.hasFocus();
    if (!focused) pauseMenu.reset();
    refreshPause();
  };
  const toggleMute = (): void => { unlockAudio(); muted = !muted; audio.setMuted(muted); refreshPause(); };
  const toggleRumble = (): void => {
    rumbleEnabled = !rumbleEnabled;
    rumble.setEnabled(rumbleEnabled);
    refreshPause();
  };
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
  const refreshRumble = (): void => rumble.setGameplay(scenes.activeScene instanceof AdventureScene && scenes.activeScene.screenState === 'playing' && !scenes.activeScene.educationOverlay.open);

  const frame = (now: number): void => {
    syncTouchControls();
    let controls: InputFrame = input.poll();
    if (inputSource !== (controls.source ?? 'keyboard')) { inputSource = controls.source ?? 'keyboard'; refreshPause(); }
    const hadScores = scoreDialog.open;
    if (focused && hadScores) scoreDialog.update(controls);
    else if (focused && !scores.view) {
      if (controls.pausePressed) {
        if (educationScene()?.educationOverlay.open) educationScene()!.educationOverlay.close();
        else if (userPaused && pauseMenu.confirming) pauseMenu.cancel();
        else if (userPaused) resume(true);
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
    if (focused && !userPaused && !hadScores && !scores.view) educationScene()?.handleMenuInput(controls);
    scoreDialog.sync(inputSource);
    const educationOpen = educationScene()?.educationOverlay.open ?? false;
    const nextEducationRevision = educationScene()?.educationOverlay.revision ?? 0;
    if (nextEducationRevision !== educationRevision || hadScores !== scoreDialog.open) {
      // Pointer and polled entry share this boundary, before any opening-frame step.
      // A finish activity may open inside advance and close before this frame.
      // Force a suspension boundary even when the final overlay state is closed.
      clock.setPaused(true);
      clearGameplayInput(); controls = input.poll(); educationRevision = nextEducationRevision; refreshPause();
    }
    if (focused && !userPaused && !educationOpen && !scoreDialog.open) pendingJump ||= controls.jumpPressed;
    refreshRumble();
    clock.advance(now, (seconds) => {
      scenes.update(seconds, { ...controls, jumpPressed: pendingJump });
      refreshRumble();
      pendingJump = false;
    });
    if (assetState === 'ready' && focused && !userPaused && adventure) {
      const message = previewStatus();
      if (status.textContent !== message) status.textContent = message;
    }
    context.imageSmoothingEnabled = false;
    scenes.render(context);
    const scene = scenes.activeScene instanceof AdventureScene ? scenes.activeScene : undefined;
    syncTouchControls();
    pauseButton.style.visibility = !focused || userPaused || scoreDialog.open || scene?.educationOverlay.open ? 'hidden' : '';
    const trailPaused = focused && userPaused;
    if (!scoreDialog.open) menu.update(scene, !focused || userPaused, trailPaused ? pauseMenu.targets : [], inputSource);
    if (trailPaused) pauseMenu.draw(context, inputSource, ui);
    else if (!focused || userPaused) drawFocusPause(context, inputSource, ui);
    request = requestAnimationFrame(frame);
  };

  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  const layoutObserver = new ResizeObserver(resize);
  layoutObserver.observe(main);
  layoutObserver.observe(feedbackControls);
  // The rail follows the camera; observing it would feed layout changes back into input clearing.
  touchToggle.addEventListener('click', toggleTouch);
  touchToggle.addEventListener('keydown', touchToggleKeyDown);
  touchMedia.addEventListener('change', applyTouchMode);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('pointerdown', unlockAudio);
  pauseButton.addEventListener('click', openPause);
  pauseButton.addEventListener('keydown', pauseKeyDown);
  retryButton.addEventListener('click', retryLoading);
  applyTouchMode();
  scenes.change(new FoundationScene());
  if (!adventure && !new URLSearchParams(location.search).has('audio')) audio.startMusic();
  if (adventure) {
    void Promise.all([
      loadTitleArtwork(),
      loadHenry(),
      loadWorldAssetMap(LEVELS.map(({ atlas }) => atlas)),
      loadImage(`${import.meta.env.BASE_URL}assets/overworld/landmarks.png`),
      loadImage(`${import.meta.env.BASE_URL}assets/overworld/background.png`),
      loadSpellingAssets(),
      loadInterfaceKit(),
    ]).then(([titleArtwork, henry, worlds, landmarks, mapBackground, spelling, kit]) => {
      if (disposed) return;
      ui = kit;
      scenes.change(new AdventureScene(titleArtwork, henry, worlds, audio, DEFAULT_LEVEL, landmarks, mapBackground, rumble, spelling, kit, scores));
      assetState = 'ready';
      refreshPause();
    }).catch(() => {
      if (disposed) return;
      assetState = 'failed';
      refreshPause();
    });
  } else if (gameplayPreview) {
    void loadGameplayAssets().then((assets) => {
      if (disposed) return;
      scenes.change(new GameplayPreviewScene(assets.henry, assets.world, audio));
      audio.startMusic();
      assetState = 'ready';
      refreshPause();
    }).catch(() => {
      if (disposed) return;
      assetState = 'failed';
      refreshPause();
    });
  } else if (worldPreview) {
    void loadWorldAssets().then((assets) => {
      if (disposed) return;
      scenes.change(new WorldPreviewScene(assets));
      assetState = 'ready';
      refreshPause();
    }).catch(() => {
      if (disposed) return;
      assetState = 'failed';
      refreshPause();
    });
  } else if (artPreview) {
    void loadHenryPreview().then((assets) => {
      if (disposed) return;
      scenes.change(new ArtPreviewScene(assets, new URLSearchParams(location.search).get('animation') === 'celebrate'));
      assetState = 'ready';
      refreshPause();
    }).catch(() => {
      if (disposed) return;
      assetState = 'failed';
      refreshPause();
    });
  } else if (movementPreview) {
    void loadHenry().then((assets) => {
      if (disposed) return;
      scenes.change(new MovementPreviewScene(assets));
      assetState = 'ready';
      refreshPause();
    }).catch(() => {
      if (disposed) return;
      assetState = 'failed';
      refreshPause();
    });
  }
  resize();
  refreshPause();
  request = requestAnimationFrame(frame);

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
    canvas.removeEventListener('pointerdown', unlockAudio);
    pauseButton.removeEventListener('click', openPause);
    pauseButton.removeEventListener('keydown', pauseKeyDown);
    retryButton.removeEventListener('click', retryLoading);
    touchToggle.removeEventListener('click', toggleTouch);
    touchToggle.removeEventListener('keydown', touchToggleKeyDown);
    touchMedia.removeEventListener('change', applyTouchMode);
    removeAudioPreview();
    audio.dispose();
  });
}
