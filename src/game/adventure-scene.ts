import { drawCenteredText, TITLE_FONT, UI_FONT } from '../art/interface-text';
import { drawTitle, TITLE_BUTTONS } from './title-screen';
import { EducationOverlay } from './education-overlay';
import { EducationSession, TRAIL_WORDS, letterSupportY } from './education';
import { drawLetterTile, type SpellingAssets } from '../art/spelling';
import type { InterfaceKit } from '../art/interface-kit';
import { advanceMapMarker, drawOverworld, OVERWORLD_LAYOUT, placeBounds, timeBonusHint, TrailSession, type MenuTarget, type PlayMode } from './overworld';
import { scoreRun, type CompetitiveScore } from './scoring';
import type { ScoreSession } from './score-session';
import { drawResults, finishChoices } from './reward-result';
import { moveChoice } from './menu-choice';
import { MUSIC, musicForLevel } from '../core/music';
import type { GameAudio } from '../core/audio';
import type { GameRumble } from '../core/rumble';
import { FootstepCadence, isMeaningfulLanding } from './movement-audio';
import type { InputFrame, InputSource } from '../core/input';
import type { Scene } from '../core/scene';
import { animationFrame } from '../art/animation';
import type { HenryAssets } from '../art/henry';
import { hitFlashAtlas } from '../art/hit-flash';
import { drawFacingSprite } from '../art/sprite';
import { animationFor, createPlayer, simulatePlayer, surfaceY, DEFAULT_MOVEMENT, type Facing, type PlatformBody, type Player } from './movement';
import { platformBodiesAt } from './platforms';
import { activeLedgePlatforms, createRun, entityPosition, entityState, isEntityActive, nearbySandPile, recoverFromFall, stepEntities, tickRun, type EntityState, type RunEvent, type RunState } from './interactions';
import { canPushSnowball, snowballAt, type Snowball } from './snowball';
import { drawPushPrompt, pushTarget } from '../world/snowman';
import { CastleBuilder, Sandcastle } from './castle-builder';
import { Minecart } from './minecart';
import { YardCrane, type Placement } from './yard-crane';
import { YARD_CRANE } from '../world/sunset-site';
import { drawYardCrane, drawYardEntrance } from '../world/yard-crane';
import { withinReach, type StationEntrance } from './station';
import { MINECART_LEVER } from '../world/quarry-run';
import { drawMinecart, drawMinecartLever } from '../world/minecart';
import { CONFIRM, EXIT, UNDO, drawEntrance, drawStationControls, entranceRect } from '../world/station';
import { ScreenController } from './screens';
import type { LevelData } from '../world/level';
import { LEVELS } from '../world/levels';
import { Camera } from '../world/camera';
import { drawWorld, drawWorldForeground } from '../world/renderer';
import { CUE_DESCRIPTION, drawDiscovery, pictureCue, type DiscoveryCue } from '../world/discovery';
import { drawCastleBuilder, PALETTE, sandcastleTarget } from '../world/sandcastle';
import { drawPorch, drawTreehouse } from '../world/treehouse';
import { enteringTreehouse, PORCH, TreehouseVisit, type TreehouseRoom } from './treehouse';
import type { WorldAssetMap, WorldAssets } from '../world/assets';
import { drawCollectionBag, drawGameplayHud, drawLetterFlights, HudPresentation, LETTER_FLIGHT_SECONDS, type LetterFlight } from './hud';
import { Feedback } from './feedback';
import { CompletionCelebration, drawCelebration } from './celebration';

export interface Rect { x: number; y: number; width: number; height: number }

// A player supplies the rhythm. Skip rests so every bounce makes a sound.
const bellNotes = MUSIC.timbers.phrases[0].filter(note => note > 0);

export class AdventureScene implements Scene {
  private readonly screens = new ScreenController();
  private level: LevelData;
  private player: Player;
  private run: RunState;
  private mode: PlayMode = 'Explore';
  private finalScore?: CompetitiveScore;
  private camera: Camera;
  private finishCamera?: Camera;
  private platforms: PlatformBody[];
  private treehouse?: TreehouseVisit;
  private doorwayDirection = 0;
  private arrivalAge = Infinity;
  private station?: Minecart | YardCrane | CastleBuilder;
  private readonly yardBlocks: Placement[] = [];
  private filledHopper?: Minecart['hopper'];
  private visitedTreehouse = false;
  stationRevision = 0;
  private flockAge = Infinity;
  private elapsed = 0;
  private readonly celebration = new CompletionCelebration();
  private readonly feedback = new Feedback();
  private readonly footsteps = new FootstepCadence();
  private hud = new HudPresentation();
  private get reducedMotion(): boolean { return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  private events: RunEvent[] = [];
  private titleIndex = 0;
  private selectedIndex: number;
  private selectionDirection = 0;
  readonly session = new TrailSession();
  readonly education = new EducationSession();
  private letterFlights: LetterFlight[] = [];
  readonly educationOverlay: EducationOverlay;
  private get hasWordActivity(): boolean { return TRAIL_WORDS.some(config => config.id === this.level.id); }
  get educationDescription(): string {
    if (this.educationOverlay.open) return this.educationOverlay.description;
    if (!this.hasWordActivity) return '';
    if (this.screenState === 'finish') return this.education.hasWordSticker
      ? `${this.education.config.word} sticker earned` : `${this.education.letterCount}/4 letters found`;
    if (this.screenState !== 'playing') return '';
    return `Letter bag: ${this.education.letterCount}/4${this.letterFlights.length ? ` · ${this.letterFlights.at(-1)!.letter} → bag` : ''}`;
  }
  private finishIndex = 0;
  private finishArmed = true;
  private menuArmed = true;
  private marker: number;
  private inputSource: InputSource = 'keyboard';
  constructor(private readonly titleArtwork: HTMLImageElement, private readonly henry: HenryAssets, private readonly worlds: WorldAssetMap, private readonly audio: GameAudio, level: LevelData, private readonly mapBackground?: HTMLImageElement, private readonly rumble?: GameRumble, private readonly spelling?: SpellingAssets, private readonly ui?: InterfaceKit, private readonly scores?: ScoreSession, private readonly openSettings?: () => void) {
    this.educationOverlay = new EducationOverlay(this.education, spelling, ui, this.session, worlds);
    const missing = [...new Set(LEVELS.map((candidate) => candidate.atlas))]
      .filter((atlas) => !worlds[atlas]);
    if (missing.length > 0) throw new Error(`Missing world assets: ${missing.join(', ')}`);
    this.level = level;
    if (this.hasWordActivity) this.education.selectTrail(level.id);
    const levelIndex = LEVELS.indexOf(level);
    this.selectedIndex = levelIndex >= 0 ? levelIndex : 0;
    this.marker = this.selectedIndex;
    this.player = createPlayer(level.start.x, level, level.start.y);
    this.run = createRun(level);
    this.camera = Camera.forLevel(level);
    this.camera.update(this.player.x, this.player.y);
    this.platforms = platformBodiesAt(level.platforms, 0);
  }
  get screenState(): ScreenController['state'] { return this.screens.state; }
  get playMode(): PlayMode { return this.mode; }
  get competitiveScore(): CompetitiveScore | undefined {
    if (this.mode === 'Explore' || (this.screenState !== 'playing' && this.screenState !== 'finish')) return undefined;
    return this.finalScore ?? scoreRun(this.level.id, this.run, false);
  }
  get gemTotal(): number { return this.screens.gems; }
  get trailGemTotal(): number { return this.run.gemTotal; }
  get trailStarTotal(): number { return this.run.specialTotal; }
  get specialTotal(): number { return this.run.collectedSpecials.size; }
  get inTreehouse(): boolean { return !!this.treehouse; }
  get treehouseRoom(): TreehouseRoom | undefined { return this.treehouse?.room; }
  get snowball(): Snowball | undefined {
    if (this.level.id === 'frost') return snowballAt(this.run.seconds, this.run.snowballPushedAt);
  }
  private get onTrail(): boolean {
    return this.screenState === 'playing' && !this.educationOverlay.open && !this.station && !this.treehouse;
  }
  private get pushLabel(): string {
    if (!this.onTrail || this.level.id !== 'frost' || !canPushSnowball(this.player, this.level)) return '';
    const phase = this.snowball?.phase;
    return phase === 'ready' ? 'Push' : phase === 'snowman' ? 'Roll again' : '';
  }
  get snowballDescription(): string {
    if (!this.onTrail) return '';
    const ball = this.snowball;
    if (!ball) return '';
    if (this.pushLabel) return this.pushLabel + ' with E, D-pad Up or a tap.';
    if (Math.abs(ball.x - this.player.x) < 200) {
      if (ball.phase === 'rolling') return 'Snowball rolling!';
      if (ball.phase === 'snowman') return 'Giant snowman!';
    }
    return '';
  }
  private pushSnowball(): void {
    if (this.pushLabel) this.run.snowballPushedAt = this.run.seconds;
  }
  get inStation(): boolean { return !!this.station; }
  private get entrance(): StationEntrance | undefined {
    if (!this.onTrail) return;
    if (this.level.id === 'quarry' && withinReach(this.player, MINECART_LEVER)) return MINECART_LEVER;
    if (this.level.id === 'sunset' && withinReach(this.player, YARD_CRANE)) return YARD_CRANE;
  }
  get stationDescription(): string {
    if (this.station) return `${this.station.title} · ${this.station.message} · ${this.station.details}Aim with arrows, stick or a tap. ${this.station.action} with Space, Enter or a face button. Exit with Escape or Start.`;
    return this.entrance ? `${this.entrance.label} with E, D-pad Up or a tap.` : '';
  }

  private openStation(): void {
    const pile = this.sandPile;
    if (pile) {
      const build = !pile.castle;
      pile.castle ??= new Sandcastle();
      this.station = new CastleBuilder(pile.castle, build && !this.reducedMotion);
      if (build) this.audio.play('sandcastle');
    } else if (this.entrance === YARD_CRANE) this.station = new YardCrane(this.yardBlocks);
    else if (this.entrance === MINECART_LEVER) this.station = new Minecart();
    else return;
    this.stationRevision++;
    this.footsteps.reset();
  }

  exitStation(): void {
    if (!this.station) return;
    this.station = undefined;
    this.stationRevision++;
    this.player.vx = this.player.jumpBufferSeconds = 0;
  }

  aimStation(x: number, y: number): void { this.station?.aim(x, y); }

  private get sandPile(): EntityState | undefined {
    if (!this.onTrail || this.level.id !== 'cove') return;
    return nearbySandPile(this.run, this.level, this.player);
  }

  /** One suggestion, behind Henry. Actual controls still come only from the reach checks. */
  private get invitation(): DiscoveryCue | undefined {
    if (!this.onTrail) return;
    const camera = this.camera.position, player = this.player;
    switch (this.level.id) {
      case 'cove': {
        const pile = this.level.entities.find(entity => entity.kind === 'sand-pile');
        if (!pile || this.sandPile || entityState(this.run, pile.id)?.castle) return;
        return pictureCue('castle', pile, camera, player.x);
      }
      case 'quarry':
        if (!this.entrance && !this.filledHopper) return pictureCue('hopper', MINECART_LEVER, camera, player.x);
        return;
      case 'sunset':
        if (!this.entrance && !this.yardBlocks.length) return pictureCue('block', YARD_CRANE, camera, player.x);
        return;
      case 'plains': {
        // The first keyboard or pad lesson already calls for a jump above this arc.
        if (this.inputSource !== 'touch' && this.hud.hint === 'Jump' && this.hud.hintY !== undefined) return;
        const patch = this.level.entities.find(e => e.butterflyPatch && Math.abs(e.x - player.x) < 135);
        if (!patch || entityState(this.run, patch.id)?.butterflies?.inviting === false) return;
        const x = Math.round(patch.x - camera.x) - 12;
        if (x >= 10 && x <= 416) return { kind: 'jump', x, y: Math.round(patch.y - camera.y) - 46 };
        return;
      }
      case 'frost': {
        const ball = this.snowball;
        if (ball?.phase !== 'ready' || this.pushLabel || player.platformId !== null) return;
        const x = Math.round(ball.x - camera.x), y = Math.round(surfaceY(this.level, ball.x) - camera.y);
        const bottom = x < 140 || x > 295 ? 164 : 232;
        if (x >= 12 && x <= 386 && y > 82 && y <= bottom) return { kind: 'push', x: x + 25, y: y - 11 };
        return;
      }
      case 'timbers': {
        const x = Math.round(PORCH.x - camera.x), y = Math.round(PORCH.y - camera.y);
        if (this.visitedTreehouse || x < 20 || y < 100 || y > 168) return;
        const onPorch = player.onGround && player.platformId === PORCH.support;
        const direction = player.x < PORCH.x ? 'right' : 'left';
        return { kind: onPorch ? direction : 'door', x, y: y - 23 };
      }
    }
  }

  get discoveryDescription(): string {
    const cue = this.invitation;
    return cue ? CUE_DESCRIPTION[cue.kind] : this.stationDescription || this.sandcastleDescription || this.snowballDescription;
  }

  get sandcastleDescription(): string {
    const pile = this.sandPile;
    if (!pile) return '';
    return (pile.castle ? 'Sandcastle built! Decorate' : 'Build a sandcastle') + ' with E, D-pad Up or a tap.';
  }
  private get activePlayer(): Player { return this.treehouse?.player ?? this.player; }
  get playerX(): number { return this.activePlayer.x; }
  get playerY(): number { return this.activePlayer.y; }
  get playerVelocityX(): number { return this.activePlayer.vx; }
  get playerFacing(): Facing { return this.activePlayer.facing; }
  get selectedLevelName(): string { return LEVELS[this.selectedIndex].name; }
  private get world(): WorldAssets { return this.worlds[this.level.atlas]; }
  enter(): void { this.elapsed = 0; }
  exit(): void { this.audio.stop(); this.rumble?.stop(); }

  update(seconds: number, input: InputFrame): void {
    if (this.educationOverlay.open) return;
    this.inputSource = input.source ?? 'keyboard';
    if (this.screens.state === 'finish') this.celebration.update(seconds);
    if (!this.station) this.elapsed += seconds;
    const screen = this.screenState;
    if (screen === 'map') this.marker = advanceMapMarker(this.marker, this.selectedIndex, seconds, this.reducedMotion);
    if (screen === 'title' || screen === 'map' || screen === 'finish') {
      if (!this.menuArmed) {
        if (!input.jumpHeld && !input.jumpPressed && !input.horizontal && !input.vertical) this.menuArmed = true;
        return;
      }
      const y = input.vertical ?? 0;
      const horizontal = Math.abs(input.horizontal) >= Math.abs(y) ? Math.sign(input.horizontal) : 0;
      const vertical = horizontal ? 0 : Math.sign(y);
      const direction = horizontal || vertical * 2;
      if (direction && direction !== this.selectionDirection) this.moveSelection(horizontal, vertical);
      this.selectionDirection = direction;
      if (input.jumpPressed) this.confirmSelection();
      return;
    }
    this.screens.update(() => this.stepGameplay(seconds, input));
  }

  private stepGameplay(seconds: number, input: InputFrame): void {
    this.events = [];
    if (this.station) {
      const sound = this.station.step(seconds);
      if (this.station instanceof Minecart && this.station.phase === 'filled') this.filledHopper = this.station.hopper;
      if (sound) this.audio.play(sound);
      return;
    }
    // A single held direction cannot carry Henry through two doors or off
    // the porch. Turning round works immediately, even with an analogue stick.
    const direction = Math.sign(input.horizontal);
    if (direction !== this.doorwayDirection) this.doorwayDirection = 0;
    if (this.doorwayDirection) input = { ...input, horizontal: 0 };
    if (this.treehouse) {
      const room = this.treehouse.room;
      const event = this.treehouse.step(seconds, input, this.reducedMotion);
      if (room !== this.treehouse.room || event === 'exit') this.doorwayDirection = direction;
      if (event === 'exit') {
        if (this.treehouse.room === 'slide') this.arrivalAge = 0;
        if (this.treehouse.rings) this.flockAge = 0;
        this.treehouse = undefined;
        Object.assign(this.player, { x: PORCH.returnX, vx: 0, facing: 1, jumpBufferSeconds: 0 });
        this.camera.update(this.player.x, this.player.y);
      } else if (event === 'bell') {
        this.audio.play('bell', bellNotes[(this.treehouse.rings - 1) % bellNotes.length] - bellNotes[0]);
      } else if (event) {
        this.audio.play(event);
        if (event === 'cushion') this.rumble?.play('spring');
      }
      return;
    }
    // Platforms advance first: movement then collides with where they are now, not where they were.
    const step = tickRun(this.run, seconds);
    this.flockAge += step;
    this.arrivalAge += step;
    this.feedback.tick(step);
    this.letterFlights = this.letterFlights.filter(flight => (flight.age += step) < LETTER_FLIGHT_SECONDS);
    this.platforms = platformBodiesAt(this.level.platforms, this.run.seconds, step);
    const previousPosition = { x: this.player.x, y: this.player.y };
    const wasGrounded = this.player.onGround;
    const previousVelocityY = this.player.vy;
    const trajectory = simulatePlayer(this.player, input, this.level, seconds, [...this.platforms, ...activeLedgePlatforms(this.run, this.level)]);
    if (previousVelocityY >= 0 && this.player.vy < -DEFAULT_MOVEMENT.jumpVelocity * 0.75) this.audio.play('jump');
    stepEntities(this.run, this.level, this.player, seconds, this.events, previousPosition, trajectory);
    if (!this.events.some(event => event.type === 'recover') && isMeaningfulLanding(wasGrounded, previousVelocityY, this.player)) {
      this.feedback.addLanding(this.player, this.level);
      this.audio.play('landing');
    }
    if (this.player.y > this.level.height + 80) recoverFromFall(this.run, this.player, this.events, this.level);
    this.feedback.consume(this.events, this.level, this.mode === 'Race' && !this.finalScore ? this.run : undefined);
    if (!wasGrounded || this.events.some(event => event.type === 'recover' || event.type === 'damage' || event.type === 'spring')) this.footsteps.reset();
    else if (this.footsteps.step(step, this.player, previousPosition.x)) this.audio.play('footstep');
    if (this.level.finish.rearmBelowY !== undefined) {
      if (this.player.y + DEFAULT_MOVEMENT.height >= this.level.finish.rearmBelowY
        || this.player.x <= (this.level.finish.rearmLeftX ?? this.level.minX)) this.finishArmed = true;
    } else if (this.player.x < this.level.finish.x - 70) this.finishArmed = true;
    if (this.finishArmed && this.player.x >= this.level.finish.x
      && (this.level.finish.boundedWidth === undefined || this.player.x <= this.level.finish.x + this.level.finish.boundedWidth)
      && this.screens.state === 'playing'
      && (!this.level.finish.supportOnly || (this.player.onGround
        && Math.abs(this.player.y + DEFAULT_MOVEMENT.height - this.level.finish.y) < 2))) {
      // Retracing for letters resumes the world clock, but never reopens scoring.
      if (this.mode === 'Race' && !this.finalScore) {
        this.finalScore = scoreRun(this.level.id, this.run, true);
        void this.scores?.finish(this.finalScore);
      }
      this.screens.complete(this.run.collectedGems.size);
      // Keep the arch beside Henry on every trail without moving the camera used for retracing.
      const top = Math.min(this.level.height - 240, this.level.finish.y - 132);
      this.finishCamera = Camera.at(this.level, this.level.finish.x - 366, top);
      this.celebration.reset();
      this.session.mark(this.level, this.run.collectedGems.size, this.run.collectedSpecials.size);
      this.restoreFinishDefault();
      this.audio.stop();
      this.rumble?.stop();
      this.audio.play('complete');
    }
    this.hud.consume(this.events);
    if (this.events.some(event => event.type === 'squash')) this.audio.play('squash');
    for (const event of this.events) {
      if (event.type === 'gem' || event.type === 'special') this.audio.play('gem');
      else if (event.type === 'checkpoint') this.audio.play('checkpoint');
      else if (event.type === 'spring') this.audio.play('spring');
      else if (event.type === 'damage') this.audio.play('damage');
      if (this.screens.state === 'playing') {
        if (event.type === 'special') this.rumble?.play('star');
        else if (event.type === 'spring' || event.type === 'damage') this.rumble?.play(event.type);
      }
    }
    if (this.hasWordActivity) for (const letter of this.education.pickups) {
      if (Math.abs(this.player.x - letter.x) <= 22 && Math.abs(this.player.y + 17 - (letterSupportY(letter, this.level) - 20)) <= 24 && this.education.collect(letter.id)) {
        this.letterFlights.push({ letter: letter.letter, x: letter.x - this.camera.position.x,
          y: letterSupportY(letter, this.level) - 20 - this.camera.position.y, age: 0 });
      }
    }
    this.hud.update(step, input, this.level, this.player.x, this.feedback.checkpointSeconds > 0
      || this.run.invulnerableSeconds > 0 || this.letterFlights.length > 0,
      this.player.y + DEFAULT_MOVEMENT.height, this.feedback.effects);
    this.camera.update(this.player.x, this.player.y);
    if (this.level.id === 'timbers' && enteringTreehouse(this.player, input, previousPosition.x)) {
      this.footsteps.reset();
      this.feedback.clear();
      this.letterFlights = [];
      this.hud.locationSeconds = 0;
      this.flockAge = this.arrivalAge = Infinity;
      this.doorwayDirection = direction;
      this.visitedTreehouse = true;
      this.treehouse = new TreehouseVisit();
    }
  }

  render(ctx: CanvasRenderingContext2D, backgroundOnly = false): void {
    if (this.screenState === 'title' || this.screenState === 'map') {
      const backdrop = backgroundOnly || this.educationOverlay.open;
      if (this.screenState === 'title') {
        drawTitle(ctx, this.worlds[LEVELS[0].atlas], this.titleArtwork, this.henry, this.ui, this.titleIndex,
          this.inputSource, this.elapsed, this.reducedMotion, backdrop);
      } else {
        drawOverworld(ctx, {
          selected: this.selectedIndex, marker: this.marker, seconds: this.elapsed, reducedMotion: this.reducedMotion,
          mode: this.mode, source: this.inputSource, results: this.session.results, education: this.education,
          gems: this.worlds[LEVELS[this.selectedIndex].atlas].gems, henry: this.henry,
          background: this.mapBackground, spelling: this.spelling, ui: this.ui,
        }, backdrop);
      }
      if (!backgroundOnly && this.educationOverlay.open) this.educationOverlay.draw(ctx);
      return;
    }
    if (this.station) {
      ctx.save();
      if (this.station instanceof Minecart) drawMinecart(ctx, this.world, this.henry, this.station, this.reducedMotion);
      else if (this.station instanceof CastleBuilder) drawCastleBuilder(ctx, this.world, this.henry, this.station, this.ui, this.reducedMotion);
      else drawYardCrane(ctx, this.world, this.station, this.reducedMotion);
      if (!backgroundOnly) drawStationControls(ctx, this.ui, this.station, this.inputSource);
      ctx.restore();
      return;
    }
    if (this.treehouse) {
      drawTreehouse(ctx, this.world.treehouse!, this.world.lookout!, this.henry, this.treehouse, this.reducedMotion);
      if (this.treehouse.room !== 'slide') this.drawHenry(ctx);
      if (!backgroundOnly) this.drawHud(ctx);
      return;
    }
    const finish = this.screenState === 'finish';
    const camera = finish && this.finishCamera ? this.finishCamera : this.camera;
    drawWorld(ctx, this.world, this.level, camera,
      (entity) => finish ? entity.kind === 'decoration' : isEntityActive(this.run, entity.id), (entity) => ({ ...entityPosition(this.run, entity),
        checkpointActive: entity.kind === 'checkpoint' && this.run.checkpointId === entity.id,
        springScale: entity.kind === 'spring' ? this.feedback.springScale(entity.id, this.reducedMotion) : undefined }), this.platforms,
      this.run.seconds, this.reducedMotion, this.snowball);
    if (this.level.id === 'quarry' && this.world.minecart) drawMinecartLever(ctx, this.world.minecart, camera.position, this.filledHopper);
    if (this.world.crane) drawYardEntrance(ctx, this.world.crane, camera.position, this.yardBlocks);
    if (this.world.treehouse) drawPorch(ctx, this.world.treehouse, camera.position, this.flockAge, this.arrivalAge, this.reducedMotion);
    const cue = !backgroundOnly && this.invitation;
    if (cue) drawDiscovery(ctx, this.world, cue, this.reducedMotion ? 0 : this.run.seconds);
    const pile = this.sandPile;
    if (this.screens.state === 'playing') {
      this.drawLetters(ctx);
      // Keep Henry visible as he runs through a whole arc of pickup bursts.
      if (!backgroundOnly) this.feedback.draw(ctx, this.world, camera.position, this.reducedMotion);
      this.drawHenry(ctx);
    }
    drawWorldForeground(ctx, this.world, this.level, camera);
    if (backgroundOnly) return;
    if (this.screens.state === 'playing') {
      this.drawHud(ctx);
      const push = this.pushLabel;
      if (push) drawPushPrompt(ctx, this.ui, pushTarget(this.level, this.camera.position, push, this.inputSource), push, this.inputSource);
      const entrance = this.entrance;
      if (entrance) drawEntrance(ctx, this.ui, entrance.label,
        entranceRect(entrance, this.camera.position, this.inputSource), this.inputSource);
      if (pile) drawEntrance(ctx, this.ui, pile.castle ? 'Decorate' : 'Build',
        sandcastleTarget(pile, this.camera.position, this.inputSource), this.inputSource);
      if (this.educationOverlay.open) this.educationOverlay.draw(ctx);
    } else if (this.screens.state === 'finish') {
      if (this.educationOverlay.open) this.educationOverlay.draw(ctx);
      else this.drawFinish(ctx);
    } else if (this.screens.state === 'error') {
      this.panel(ctx, 'LOADING ERROR', `${this.screens.error} · Reload to retry`);
    }
  }

  /** A paused trail keeps the counter row above the menu, without floating notices or the clock. */
  drawHud(ctx: CanvasRenderingContext2D, paused = false): void {
    const progress = this.hud.progress(this.level, this.player.x, this.player.y + DEFAULT_MOVEMENT.height);
    const camera = this.camera.position;
    const showHints = !paused && !this.treehouse;
    const showLesson = showHints && !this.entrance && !this.sandPile && !this.pushLabel && !this.invitation;
    const notice = this.feedback.checkpointSeconds > 0 ? 'Checkpoint reached!'
      : this.hud.locationSeconds > 0 ? this.hud.location : '';
    drawGameplayHud(ctx, this.run, { progress, ui: this.ui, score: paused ? undefined : this.competitiveScore,
      scoreUnderBag: this.treehouse?.room === 'bell',
      gems: this.world.gems, atlas: this.level.atlas, source: this.inputSource,
      hint: showLesson ? this.hud.hint : '', hintY: this.hud.hintY, notice: showHints ? notice : '',
      player: this.treehouse?.player ?? { x: this.player.x - camera.x, y: this.player.y - camera.y } });
    if (this.hasWordActivity) drawCollectionBag(ctx, this.education, this.spelling?.pouch, this.ui);
    if (showHints && this.letterFlights.length) drawLetterFlights(ctx, this.letterFlights, this.reducedMotion, this.spelling?.tile);
  }

  private retraceFromFinish(): void {
    if (this.screens.state !== 'finish') return;
    this.finishArmed = false;
    this.screens.retrace();
    const x = this.level.retrace?.x ?? this.level.finish.x - 28;
    const supportY = this.level.retrace?.y ?? surfaceY(this.level, x);
    Object.assign(this.player, { x, y: supportY - DEFAULT_MOVEMENT.height, vx: 0, vy: 0, onGround: true,
      coyoteSeconds: DEFAULT_MOVEMENT.coyoteSeconds, jumpBufferSeconds: 0, automaticBounce: false,
      platformId: null, groundVelocityX: 0 });
    this.camera.update(this.player.x, this.player.y);
    this.audio.startMusic(musicForLevel(this.level.id));
  }

  /** Menu and activity edges are consumed once per frame, even between simulation steps. */
  handleMenuInput(input: InputFrame): void {
    if (this.educationOverlay.open) this.educationOverlay.update(input);
    else if (this.station) this.station.input(input);
    else if (this.screenState === 'playing' && input.activityPressed) {
      if (this.level.id === 'frost') this.pushSnowball();
      else this.openStation();
    } else if (input.stickersPressed && (this.screenState === 'title' || this.screenState === 'map')) {
      this.openStickers();
    } else if (this.mode === 'Race' && input.scoresPressed && (this.screenState === 'map' || this.screenState === 'finish')) {
      void this.scores?.browse(LEVELS[this.selectedIndex]);
    } else if (this.screenState === 'finish' && this.finalScore && this.celebration.seconds >= 1.2) this.scores?.prompt();
  }

  private openStickers(): void {
    const origin = this.screenState;
    if (origin !== 'title' && origin !== 'map') return;
    this.educationOverlay.showStickers(origin, this.selectedIndex, index => {
      this.selectedIndex = index;
      this.startSelected();
    });
  }

  private scoresTarget(rect: Rect): MenuTarget {
    return { ...rect, label: 'Top 10', nativeSpace: true,
      description: `${this.selectedLevelName} top 10 · L or controller right bumper`,
      action: () => { void this.scores?.browse(LEVELS[this.selectedIndex]); } };
  }

  private drawLetters(ctx: CanvasRenderingContext2D): void {
    if (!this.hasWordActivity) return;
    ctx.save();
    for (const letter of this.education.pickups) {
      if (this.education.hasLetter(letter.id)) continue;
      const x = Math.round(letter.x - this.camera.position.x), y = Math.round(letterSupportY(letter, this.level) - 32 - this.camera.position.y);
      drawLetterTile(ctx, this.spelling?.tile, letter.letter, x - 11, y, 22, 24);
    }
    ctx.restore();
  }

  /** Keyboard taps and controller edges use the same selection rules. */
  moveSelection(horizontal: number, vertical: number): void {
    if (this.educationOverlay.open) return this.educationOverlay.moveSelection(horizontal, vertical);
    if (this.screenState === 'title') {
      this.titleIndex = (this.titleIndex + (vertical || horizontal) + TITLE_BUTTONS.length) % TITLE_BUTTONS.length;
    } else if (this.screenState === 'map') {
      if (horizontal) this.selectDestination(this.selectedIndex + horizontal);
      else if (vertical) this.mode = vertical < 0 ? 'Explore' : 'Race';
    } else if (this.screenState === 'finish') {
      this.finishIndex = moveChoice(this.finishActions, this.finishIndex, horizontal, vertical);
    }
  }

  confirmSelection(): void {
    if (this.educationOverlay.open) return this.educationOverlay.confirmSelection();
    if (this.screenState === 'title') this.menuTargets[this.titleIndex].action();
    else if (this.screenState === 'map') this.startSelected();
    else if (this.screenState === 'finish') this.activateFinish(this.finishActions[this.finishIndex].label);
  }

  selectDestination(index: number): void {
    if (this.screenState === 'map' && LEVELS[index]) this.selectedIndex = index;
  }

  startSelected(mode: PlayMode = this.mode): void {
    if (this.educationOverlay.open) return;
    this.screens.openMap();
    if (this.screenState !== 'map') return;
    this.mode = mode;
    this.marker = this.selectedIndex;
    this.loadLevel(LEVELS[this.selectedIndex]);
    if (this.mode === 'Race') this.scores?.begin(this.level);
    this.selectionDirection = 0;
    this.screens.start(); this.screens.loaded();
    this.audio.startMusic(musicForLevel(this.level.id));
  }

  restartTrail(): void {
    if (this.screenState !== 'playing') return;
    // Re-enter the normal start path, including a fresh Race score session.
    this.screens.leave();
    this.startSelected();
  }

  private get finishActions(): ReturnType<typeof finishChoices> {
    return finishChoices(!!this.finalScore, this.selectedIndex === LEVELS.length - 1,
      this.hasWordActivity && !this.education.hasWordSticker);
  }

  /** Leaving the activity restores the default action and waits for every held control to release. */
  private restoreFinishDefault(): void {
    if (this.screens.state !== 'finish') return;
    this.finishIndex = 0;
    this.selectionDirection = 0;
    this.menuArmed = false;
  }

  returnToTrails(): void {
    if (this.screenState !== 'playing') return;
    this.loadLevel(this.level);
    this.screens.leave();
    this.selectionDirection = 0;
    // The pause return clears BrowserInput before exposing the map. Its release
    // guard filters held controls, so a fresh action can start immediately.
    this.menuArmed = true;
  }

  activateFinish(action: string): void {
    if (this.screenState !== 'finish' || this.educationOverlay.open || !this.finishActions.some(choice => choice.label === action)) return;
    this.selectionDirection = 0;
    this.menuArmed = false;
    if (action === 'Top 10') {
      void this.scores?.browse(this.level);
      return;
    }
    if (action === 'Build' || action === 'Word') {
      this.educationOverlay.showAssembly(() => this.retraceFromFinish(), () => this.restoreFinishDefault());
      return;
    }
    this.screens.replay();
    if (action === 'Map') {
      this.scores?.reset();
      this.audio.stop();
    } else {
      if (action === 'Next trail') this.selectedIndex++;
      this.startSelected();
    }
  }

  get menuTargets(): MenuTarget[] {
    if (this.educationOverlay.open) return this.educationOverlay.targets;
    const station = this.station;
    if (station) return [
      { ...CONFIRM, label: station.action, nativeSpace: true, action: () => station.confirm() },
      ...station instanceof CastleBuilder ? PALETTE.map((button, i) => ({
        ...button, nativeSpace: true, pressed: station.piece === i, action: () => station.choose(i),
      })) : [],
      ...'showUndo' in station && station.showUndo
        ? [{ ...UNDO, description: 'Down or tap to undo', nativeSpace: true, action: () => station.undo() }] : [],
      { ...EXIT, nativeSpace: true, action: () => this.exitStation() },
    ];
    const push = this.pushLabel;
    if (push) return [{
      ...pushTarget(this.level, this.camera.position, push, this.inputSource), label: push,
      description: this.snowballDescription, nativeSpace: true, action: () => this.pushSnowball(),
    }];
    const entrance = this.entrance;
    if (entrance) return [{
      ...entranceRect(entrance, this.camera.position, this.inputSource), label: entrance.label,
      description: this.stationDescription, nativeSpace: true, action: () => this.openStation(),
    }];
    const pile = this.sandPile;
    if (pile) return [{
      ...sandcastleTarget(pile, this.camera.position, this.inputSource), label: pile.castle ? 'Decorate' : 'Build a sandcastle',
      description: this.sandcastleDescription, nativeSpace: true, action: () => this.openStation(),
    }];
    if (this.screenState === 'title') return TITLE_BUTTONS.map((button, index) => ({
      ...button, selected: index === this.titleIndex, nativeSpace: true,
      focus: () => { this.titleIndex = index; },
      action: () => {
        if (this.screenState !== 'title') return;
        if (button.label === 'Play') this.screens.openMap();
        else if (button.label === 'Stickers') this.openStickers();
        else this.openSettings?.();
      },
    }));
    if (this.screenState === 'map') return this.mapTargets;
    if (this.screens.state === 'finish') return this.finishTargets;
    return [];
  }

  private get mapTargets(): MenuTarget[] {
    const { modes, scores, stickers, settings, details } = OVERWORLD_LAYOUT;
    return [
      ...LEVELS.map((level, index) => {
        const progress = this.education.progressFor(level.id);
        const selected = index === this.selectedIndex;
        const select = () => this.selectDestination(index);
        return { label: level.name, ...placeBounds(index), selected, pressed: selected,
          description: `${this.session.description(level)} · ${progress.letterCount}/4 letters${progress.hasWordSticker ? ' · Sticker earned' : ''}`,
          focus: select, action: select };
      }),
      ...modes.map(choice => ({
        ...choice, nativeSpace: true, pressed: this.mode === choice.label,
        description: `Start ${this.selectedLevelName} · ${choice.label === 'Race' ? timeBonusHint(LEVELS[this.selectedIndex]) : 'Explore at your own pace'}`,
        action: () => this.startSelected(choice.label),
      })),
      ...modes.map(choice => ({
        ...details, y: choice.y, label: `Show ${choice.label} details`, nativeSpace: true, pressed: this.mode === choice.label,
        action: () => { this.mode = choice.label; },
      })),
      { ...stickers, label: 'Stickers', nativeSpace: true,
        description: `${this.education.stickers.length} of ${TRAIL_WORDS.length} stickers · E or controller left bumper`,
        action: () => this.openStickers() },
      { ...settings, label: 'Settings', nativeSpace: true, description: 'Escape or controller Start', action: () => this.openSettings?.() },
      ...this.mode === 'Race' ? [this.scoresTarget(scores)] : [],
    ];
  }

  /** Results actions, independent of any activity drawn over the finish screen. */
  private get finishTargets(): MenuTarget[] {
    return this.finishActions.map((choice, index) => ({
      ...choice, selected: index === this.finishIndex, nativeSpace: true,
      description: choice.label === 'Top 10' ? `${this.selectedLevelName} top 10 · L or controller right bumper`
        : choice.label === 'Word' || choice.label === 'Build' ? `Build ${this.education.config.word} · ${this.educationDescription}` : undefined,
      focus: () => { this.finishIndex = index; },
      action: () => this.activateFinish(choice.label),
    }));
  }

  private drawHenry(ctx: CanvasRenderingContext2D): void {
    const player = this.activePlayer;
    const hurt = !this.treehouse && this.run.invulnerableSeconds > 0;
    const name = hurt ? 'fall' : animationFor(player);
    const clip = this.henry.manifest.animations[name];
    const frame = this.henry.manifest.frames[animationFrame(clip, this.elapsed)];
    const offset = this.treehouse ? { x: 0, y: 0 } : this.camera.position;
    ctx.save();
    // Fade only opaque sprite pixels: Henry's silhouette never becomes a rectangle.
    if (hurt) ctx.globalAlpha = this.reducedMotion ? 0.65 : Math.floor(this.run.invulnerableSeconds * 10) % 2 ? 0.45 : 1;
    drawFacingSprite(ctx, hurt && this.run.healthFlashSeconds > 0 ? hitFlashAtlas(this.henry.atlas) : this.henry.atlas, frame,
      player.x - offset.x - this.henry.manifest.anchor.x,
      player.y - offset.y + DEFAULT_MOVEMENT.height - this.henry.manifest.anchor.y,
      48, 48, player.facing);
    ctx.restore();
  }

  private loadLevel(level: LevelData): void {
    this.audio.stop();
    this.rumble?.stop();
    this.treehouse = undefined;
    this.exitStation();
    this.yardBlocks.length = 0;
    this.filledHopper = undefined;
    this.visitedTreehouse = false;
    this.doorwayDirection = 0;
    this.flockAge = this.arrivalAge = Infinity;
    this.educationOverlay.close();
    this.elapsed = 0;
    this.finishArmed = true;
    this.finalScore = undefined;
    this.finishCamera = undefined;
    this.scores?.reset();
    this.celebration.reset();
    this.events = [];
    this.feedback.clear();
    this.letterFlights = [];
    this.footsteps.reset();
    this.hud = new HudPresentation();
    this.level = level;
    if (this.hasWordActivity) this.education.selectTrail(level.id);
    this.player = createPlayer(level.start.x, level, level.start.y);
    this.run = createRun(level);
    this.camera = Camera.forLevel(level);
    this.camera.update(this.player.x, this.player.y);
    this.platforms = platformBodiesAt(level.platforms, 0);
  }

  private drawFinish(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    if (this.finishCamera) ctx.translate(0, this.level.finish.y - this.finishCamera.position.y - 132);
    drawCelebration(ctx, this.henry, this.celebration, this.reducedMotion);
    ctx.restore();
    drawResults(ctx, {
      level: this.level, gems: this.world.gems, gemCount: this.gemTotal, gemTotal: this.trailGemTotal,
      starCount: this.specialTotal, starTotal: this.trailStarTotal, score: this.finalScore, status: this.scores?.status,
      progress: this.hasWordActivity ? this.education.progressFor(this.level.id) : undefined,
      ui: this.ui, spelling: this.spelling, source: this.inputSource, actions: this.finishTargets,
    });
  }

  private panel(ctx: CanvasRenderingContext2D, title: string, subtitle: string): void {
    ctx.fillStyle = '#10252cee';
    ctx.fillRect(44, 66, 338, 92);
    ctx.strokeStyle = '#ffda75';
    ctx.strokeRect(46, 68, 334, 88);
    ctx.fillStyle = '#ffda75';
    ctx.font = TITLE_FONT;
    drawCenteredText(ctx, title, 213, 105);
    ctx.fillStyle = '#e9f2df';
    ctx.font = UI_FONT;
    drawCenteredText(ctx, subtitle, 213, 130);
    ctx.textAlign = 'left';
  }
}
