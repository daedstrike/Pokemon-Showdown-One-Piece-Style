
export type ElementType = 
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice' 
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug' 
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy'
  | 'stellar'; // Gen 9 DLC, though simplified here

export type StatusCondition = 'brn' | 'par' | 'slp' | 'frz' | 'psn' | null;
export type WeatherType = 'none' | 'sun' | 'rain' | 'sand' | 'hail';
export type TerrainType = 'none' | 'electric' | 'grassy' | 'misty' | 'psychic';

export type GameFormat = '1v1' | 'singles' | 'doubles' | '6v6';
export type GameMode = 'standard' | 'inverse' | 'metronome' | 'little-cup' | 'monotype' | 'hardcore' | 'training';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface StatChanges {
  atk?: number;
  def?: number;
  spa?: number;
  spd?: number;
  spe?: number;
  accuracy?: number;
  evasion?: number;
}

export interface Ability {
  id: string;
  name: string;
  description: string;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  effectType: 'stat_boost' | 'heal_turn' | 'heal_low' | 'cure_status' | 'damage_boost' | 'mega_stone' | 'z_crystal' | 'choice' | 'held_generic' | 'bad_held' | 'type_boost' | 'berry' | 'spdef_boost' | 'defense_boost' | 'recoil_hit' | 'super_effective_boost' | 'plate' | 'gem' | 'ev_train' | 'misc' | 'pp_restore' | 'revival';
  value?: number; 
  stat?: keyof Stats; 
  threshold?: number; 
  zMoveType?: ElementType; 
}

export type MoveTarget = 'normal' | 'all-adjacent-foes' | 'self' | 'all-adjacent';

export interface MoveEffect {
  chance?: number; // 0-100
  status?: StatusCondition;
  statChange?: StatChanges;
  target?: 'self' | 'opponent';
  drain?: number; 
  heal?: number; 
  flinch?: boolean;
}

export interface Move {
  id: string;
  name: string;
  type: ElementType;
  category: 'physical' | 'special' | 'status';
  power: number;
  accuracy: number;
  pp: number;
  description: string;
  priority?: number;
  effects?: MoveEffect; 
  targetType?: MoveTarget;
  isMaxMove?: boolean;
  isZMove?: boolean;
  selfSwitch?: boolean; // For U-turn/Volt Switch
  hitCount?: number; // For multi-hit moves (2-5)
}

export interface BattleMove extends Move {
  currentPp: number;
}

export interface Pokemon {
  id: string;
  name: string;
  types: ElementType[];
  stats: Stats;
  learnableMoves: string[]; 
  ability: string; // ID of the ability
  spriteFront: string;
  spriteBack: string;
  source?: 'pokemon' | 'onepiece';
  evolvesTo?: { id: string; level: number; requirement?: string }[];
}

export interface VolatileStatus {
  confusion?: { turns: number };
  flinch?: boolean;
  leechSeed?: boolean;
  substitute?: number; // HP of the substitute
  protected?: boolean; // Successfully used Protect/Detect this turn
  protectCounter?: number; // Number of consecutive successful protects
  roost?: boolean; // Lost Flying type this turn
  taunt?: { turns: number };
  encore?: { moveId: string; turns: number };
  disable?: { moveId: string; turns: number };
  flashFire?: boolean;
  uproar?: { turns: number };
  partiallyTrapped?: { type: string; turns: number }; // Fire Spin, Whirlpool etc.
  drowsy?: boolean; // For Yawn
  physicalHitCount?: number; // For Luffy's transformation logic
  revived?: boolean; // For Brook's Revive Fruit
}

export interface BattlePokemon extends Pokemon {
  instanceId: string; 
  currentHp: number;
  maxHp: number;
  activeMoves: BattleMove[];
  status: StatusCondition;
  statStages: Required<StatChanges>;
  sleepTurns?: number; // Turn counter for sleep
  heldItem?: Item | null; 
  itemUsed?: boolean; 
  
  // Mechanics
  volatile: VolatileStatus;
  isMega?: boolean;
  isDynamax?: boolean;
  isTerastallized?: boolean;
  teraType?: ElementType;
  
  dynamaxTurns?: number;
  
  canMegaEvo?: boolean;
  canDynamax?: boolean;
  canZMove?: boolean;
  canTerastallize?: boolean;
}

export interface Side {
  reflectTurns: number;
  lightScreenTurns: number;
  auroraVeilTurns: number;
  mistTurns: number;
  safeguardTurns: number;
  tailwindTurns: number;
  spikes: number; // 0-3
  toxicSpikes: number; // 0-2
  stealthRock: boolean;
  stickyWeb: boolean;
}

export interface BattleLog {
  message: string;
  type?: 'damage' | 'info' | 'critical' | 'super-effective' | 'not-effective' | 'heal' | 'status' | 'mechanic' | 'ability';
}

export interface PendingAction {
  type: 'move' | 'switch';
  move?: BattleMove; // Changed from Move to BattleMove
  targetId?: string; 
  switchTargetId?: string; 
  mechanic?: 'mega' | 'dynamax' | 'zmove' | 'tera';
}

export interface BattleState {
  playerTeam: BattlePokemon[];
  opponentTeam: BattlePokemon[];
  activePlayerIds: string[]; 
  activeOpponentIds: string[]; 
  turn: number;
  logs: BattleLog[];
  phase: 'team-select' | 'select-action' | 'animating' | 'force-switch' | 'game-over';
  forceSwitchTargetSlot?: number; 
  winner?: 'player' | 'opponent';
  format: GameFormat;
  gameMode: GameMode; // Added GameMode
  
  weather: { type: WeatherType, turns: number };
  terrain: { type: TerrainType, turns: number };
  
  playerSide: Side;
  opponentSide: Side;

  // Global usage limits
  playerMegaUsed: boolean;
  playerDynamaxUsed: boolean;
  playerZMoveUsed: boolean;
  playerTeraUsed: boolean;
}

// NEW ROGUELIKE TYPES
export interface RoguelikeOption {
  type: 'heal' | 'recruit' | 'item';
  title: string;
  description: string;
  data?: any; 
  icon?: string;
}

export interface RoguelikeState {
  isActive: boolean;
  floor: number;
  money: number;
  team: BattlePokemon[];
  bag: string[]; 
  options: RoguelikeOption[];
}
