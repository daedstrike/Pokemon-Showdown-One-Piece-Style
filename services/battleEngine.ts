
import { BattlePokemon, Move, ElementType, BattleLog, StatChanges, StatusCondition, WeatherType, TerrainType, BattleMove, Side, GameMode } from "../types";
import { TYPE_CHART } from "../constants";
import { DataLoader } from "./dataLoader";

export interface TurnResult {
  attacker: BattlePokemon;
  defender: BattlePokemon;
  damage: number;
  healed: number;
  isCritical: boolean;
  effectiveness: number;
  missed: boolean;
  hits: number; 
  stoppedByStatus?: string; 
  appliedStatus?: StatusCondition;
  statChanges?: Partial<Record<keyof StatChanges, number>>;
  defenderStatChanges?: Partial<Record<keyof StatChanges, number>>; 
  recoil?: number;
  itemMessage?: string;
  mechanicMessage?: string;
  transformMessage?: string; 
  flinched?: boolean;
  statMessages?: string[];
  switchForced?: boolean; 
  selfSwitch?: boolean; 
  
  sideEffect?: {
      targetSide: 'user' | 'foe';
      effect: keyof Side;
      value?: number; 
  };
}

export interface HazardResult {
    damage: number;
    status?: StatusCondition;
    statChanges?: Partial<StatChanges>;
    messages: string[];
}

export interface TurnEndResult {
    damage: number;
    healed: number;
    messages: string[];
    fainted: boolean;
}

const STRUGGLE: BattleMove = {
  id: 'struggle',
  name: 'Struggle',
  type: 'normal',
  category: 'physical',
  power: 50,
  accuracy: 100,
  pp: 1,
  currentPp: 1,
  description: 'User is out of moves.',
  targetType: 'normal',
  priority: 0
};

const PRIORITY_TABLE: Record<string, number> = {
    'helping-hand': 5,
    'protect': 4, 'detect': 4, 'endure': 4, 'kings-shield': 4, 'spiky-shield': 4, 'baneful-bunker': 4, 'magic-coat': 4,
    'fake-out': 3, 'quick-guard': 3, 'wide-guard': 3, 'crafty-shield': 3,
    'extreme-speed': 2, 'feint': 2, 'follow-me': 2, 'rage-powder': 2, 'ally-switch': 2, 'first-impression': 2, 'jet-pistol': 1,
    'quick-attack': 1, 'mach-punch': 1, 'vacuum-wave': 1, 'bullet-punch': 1, 'ice-shard': 1, 'shadow-sneak': 1, 'aqua-jet': 1, 'sucker-punch': 1, 'accelerock': 1, 'baby-doll-eyes': 1, 'bide': 1,
    'vital-throw': -1,
    'focus-punch': -3,
    'avalanche': -4, 'revenge': -4,
    'counter': -5, 'mirror-coat': -5,
    'roar': -6, 'whirlwind': -6, 'dragon-tail': -6, 'circle-throw': -6, 'teleport': -6,
    'trick-room': -7,
    'wonder-room': -7,
    'magic-room': -7
};

// --- ONE PIECE MOVE TRANSFORMS ---
export const MEGA_MOVE_TRANSFORMS: Record<string, Record<string, string>> = {
    'luffy-gear-2': { 'gum-gum-pistol': 'jet-pistol', 'gum-gum-gatling': 'jet-gatling' },
    'luffy-boundman': { 'gum-gum-pistol': 'kong-gun', 'gum-gum-gatling': 'kong-organ', 'jet-pistol': 'kong-gun', 'jet-gatling': 'kong-organ' },
    'luffy-snakeman': { 'gum-gum-pistol': 'king-cobra', 'gum-gum-gatling': 'black-mamba' },
    'zoro-ts-mega': { 'oni-giri': 'purgatory-onigiri', 'tatsu-maki': 'dragon-damnation' },
    'sanji-ts-mega': { 'mouton-shot': 'ifrit-jambe', 'collier-strike': 'boeuf-burst', 'diable-jambe': 'ifrit-jambe' },
    'kaido-mega': { 'thunder-bagua': 'destroyer-of-death' },
    'franky-general': { 'radical-beam': 'general-cannon', 'strong-right': 'general-cannon' }
};

export const getMovePriority = (moveId: string): number => {
    if (moveId.startsWith('max-') || moveId.startsWith('g-max')) return 0;
    return PRIORITY_TABLE[moveId] || 0;
};

export const decrementPP = (mon: BattlePokemon, moveId: string) => {
    let targetId = moveId;
    const move = mon.activeMoves.find(m => m.id === targetId);
    if (move && move.currentPp > 0) {
        move.currentPp--;
    }
};

export const isGrounded = (mon: BattlePokemon): boolean => {
    if (mon.types.includes('flying')) return false;
    if (mon.ability === 'levitate') return false;
    if (mon.heldItem?.id === 'air-balloon') return false; 
    return true;
};

export const formatBattleLog = (attackerName: string, moveName: string, result: TurnResult): BattleLog[] => {
  const logs: BattleLog[] = [];
  
  if (result.transformMessage) {
      logs.push({ message: result.transformMessage, type: 'mechanic' });
  }

  logs.push({ message: `${attackerName} used ${moveName}!`, type: 'info' });

  if (result.missed) {
      logs.push({ message: `But it missed!`, type: 'info' });
      return logs;
  }
  if (result.stoppedByStatus) {
      logs.push({ message: result.stoppedByStatus, type: 'info' });
      return logs;
  }
  
  if (result.mechanicMessage) {
      logs.push({ message: result.mechanicMessage, type: 'mechanic' });
      if (result.effectiveness === 0 && result.damage === 0 && !result.healed) return logs; 
  }

  if (result.hits > 1) {
      logs.push({ message: `Hit ${result.hits} times!`, type: 'info' });
  }

  if (result.isCritical) {
      logs.push({ message: "A critical hit!", type: 'critical' });
  }

  if (result.effectiveness > 1) {
      logs.push({ message: "It's super effective!", type: 'super-effective' });
  } else if (result.effectiveness === 0) {
      logs.push({ message: "It doesn't affect the foe...", type: 'not-effective' });
  } else if (result.effectiveness < 1) {
      logs.push({ message: "It's not very effective...", type: 'not-effective' });
  }

  if (result.healed) {
     logs.push({ message: `${attackerName} regained health!`, type: 'heal' });
  }

  if (result.itemMessage) {
      logs.push({ message: result.itemMessage, type: 'info' });
  }

  if (result.appliedStatus) {
      const statusNames = { brn: 'burned', par: 'paralyzed', slp: 'fell asleep', frz: 'frozen', psn: 'poisoned' };
      logs.push({ message: `${result.defender.name} was ${statusNames[result.appliedStatus]}!`, type: 'status' });
  }

  if (result.flinched) {
      logs.push({ message: "The foe flinched!", type: 'info' });
  }

  if (result.statMessages) {
      result.statMessages.forEach(m => logs.push({ message: m, type: 'info' }));
  }

  return logs;
};

// -- AUTO TRANSFORMS ---
// UPDATED: Now returns healAmount
export const handleAutoTransformations = (mon: BattlePokemon, move: Move): { formName: string, message: string, healAmount?: number } | null => {
    // ZOAN SHIFT LOGIC
    if (mon.ability === 'zoan-shift') {
        const hpPct = (mon.currentHp / mon.maxHp) * 100;
        let newFormSuffix = 'base';
        
        if (hpPct <= 50) newFormSuffix = 'hybrid'; // Hybrid is now the "Desperation/Final" form
        else if (hpPct <= 75) newFormSuffix = 'beast';
        else newFormSuffix = 'base';

        // Check if we are already in this form
        const rootId = mon.id.replace('-hybrid', '').replace('-beast', '').replace('-base', '');
        
        let targetId = rootId;
        if (newFormSuffix !== 'base') targetId = `${rootId}-${newFormSuffix}`;

        if (mon.id !== targetId) {
            const formMon = DataLoader.getAllPokemon().find(p => p.id === targetId);
            if (formMon) {
                mon.id = targetId;
                mon.name = formMon.name;
                mon.spriteFront = formMon.spriteFront;
                mon.spriteBack = formMon.spriteBack;
                mon.stats = formMon.stats;
                mon.types = formMon.types;
                return { 
                    formName: newFormSuffix === 'base' ? 'Human Form' : newFormSuffix === 'hybrid' ? 'Hybrid Form' : 'Beast Form',
                    message: `${mon.name} shifted to ${newFormSuffix.toUpperCase()} form!`
                };
            }
        }
    }

    // LUFFY GEAR 2 (Auto after 2 physical attacks)
    // Overhauled: Heals 30% HP on activation (Second Wind)
    if (mon.id === 'luffy-base' && move.category === 'physical' && !mon.isMega) {
        mon.volatile.physicalHitCount = (mon.volatile.physicalHitCount || 0) + 1;
        if (mon.volatile.physicalHitCount >= 2) {
            const gear2 = DataLoader.getAllPokemon().find(p => p.id === 'luffy-gear-2');
            if (gear2) {
                mon.name = gear2.name;
                mon.spriteFront = gear2.spriteFront;
                mon.spriteBack = gear2.spriteBack;
                mon.stats = gear2.stats;
                mon.types = gear2.types;
                mon.ability = gear2.ability;
                mon.activeMoves = getTransformedMoves(mon.activeMoves, 'luffy-gear-2');
                mon.id = 'luffy-gear-2';

                const heal = Math.floor(mon.maxHp * 0.3); // 30% Heal

                return { 
                    formName: "Gear 2", 
                    message: `${mon.name} shifted into Gear 2 and got a second wind!`,
                    healAmount: heal
                };
            }
        }
    }

    return null;
};

export const executeMove = (attacker: BattlePokemon, defender: BattlePokemon, move: Move, weather: WeatherType, terrain: TerrainType, gameMode: GameMode = 'standard'): TurnResult => {
  const result: TurnResult = {
      attacker,
      defender,
      damage: 0,
      healed: 0,
      isCritical: false,
      effectiveness: 1,
      missed: false,
      hits: 1
  };

  // 1. TRANSFORMATIONS
  const transform = handleAutoTransformations(attacker, move);
  if (transform) {
      result.transformMessage = transform.message;
      if (transform.healAmount) {
          result.healed += transform.healAmount; // Add transformation heal to move heal
      }
  }

  // 2. ACCURACY
  let accuracy = move.accuracy;
  if (attacker.statStages.accuracy > 0) accuracy *= (3 + attacker.statStages.accuracy) / 3;
  if (attacker.statStages.accuracy < 0) accuracy *= 3 / (3 + Math.abs(attacker.statStages.accuracy));
  if (defender.statStages.evasion > 0) accuracy *= 3 / (3 + defender.statStages.evasion);
  
  if (attacker.ability === 'op-op-fruit') accuracy = 1000;
  if (attacker.ability === 'weather-sorcery' && weather !== 'none') accuracy = 1000;

  if (move.id !== 'swift' && move.id !== 'aerial-ace' && move.id !== 'flower-trick' && move.id !== 'smart-strike' && accuracy !== 0 && accuracy !== 1000 && Math.random() * 100 > accuracy) {
      result.missed = true;
      return result;
  }

  // 3. STATUS CHECKS
  if (attacker.status === 'frz') {
      if (Math.random() < 0.2) {
          attacker.status = null;
          result.stoppedByStatus = `${attacker.name} thawed out!`;
      } else {
          result.stoppedByStatus = `${attacker.name} is frozen solid!`;
          return result;
      }
  }
  if (attacker.status === 'par' && Math.random() < 0.25) {
      result.stoppedByStatus = `${attacker.name} is fully paralyzed!`;
      return result;
  }
  if (attacker.status === 'slp') {
      if ((attacker.sleepTurns || 0) > 0) {
          attacker.sleepTurns = (attacker.sleepTurns || 0) - 1;
          result.stoppedByStatus = `${attacker.name} is fast asleep.`;
          return result;
      } else {
          attacker.status = null;
          result.stoppedByStatus = `${attacker.name} woke up!`;
      }
  }

  // 4. STATUS MOVES
  if (move.category === 'status') {
      if (move.effects) {
           if (move.effects.statChange) {
               const target = move.targetType === 'self' ? attacker : defender;
               const changes = move.effects.statChange;
               const messages: string[] = [];
               
               Object.entries(changes).forEach(([stat, val]) => {
                   // @ts-ignore
                   target.statStages[stat] = Math.max(-6, Math.min(6, target.statStages[stat] + val));
                   messages.push(`${target.name}'s ${stat.toUpperCase()} ${val > 0 ? 'rose' : 'fell'}!`);
                   
                   if (val < 0 && attacker.ability === 'soul-pocus' && target !== attacker) {
                       const heal = Math.floor(attacker.maxHp * 0.15); // Buffed Soul Pocus
                       attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
                       messages.push(`Big Mom stole lifespan!`);
                   }
               });
               result.statMessages = messages;
           }
           if (move.effects.status && !defender.status) {
               if (defender.ability === 'cyborg-body' && (move.effects.status === 'psn' || move.effects.status === 'brn')) {
                    result.mechanicMessage = "Cyborg Body blocked the status!";
               }
               else if (defender.ability === 'ice-logia' && move.effects.status === 'frz') {
                    result.mechanicMessage = "Logia body ignored the freeze!";
               }
               else if (move.effects.status === 'psn' && (defender.types.includes('poison') || defender.types.includes('steel'))) {}
               else if (move.effects.status === 'brn' && defender.types.includes('fire')) {}
               else if (move.effects.status === 'par' && defender.types.includes('electric')) {}
               else {
                   result.appliedStatus = move.effects.status;
               }
           }
           if (move.effects.heal) {
               const healAmount = Math.floor(attacker.maxHp * (move.effects.heal / 100));
               result.healed = healAmount;
           }
           if (move.effects.drain && move.effects.drain < 0) {
                // ABILITY: CYBORG BODY (Franky) - Immune to recoil
               if (attacker.ability === 'cyborg-body') {
                   result.itemMessage = "Cyborg Body absorbed the recoil!";
               } else {
                   result.recoil = Math.floor(attacker.maxHp * (Math.abs(move.effects.drain) / 100));
               }
           }
      }
      
      if (attacker.ability === 'diable-jambe' && move.type === 'fire') {
          attacker.statStages.spe = Math.min(6, attacker.statStages.spe + 1);
          if (!result.statMessages) result.statMessages = [];
          result.statMessages.push(`${attacker.name}'s speed rose from heat!`);
      }
      return result;
  }

  // 5. DAMAGE CALCULATION
  const level = 50;
  let attackStat = move.category === 'physical' ? attacker.stats.atk : attacker.stats.spa;
  let defenseStat = move.category === 'physical' ? defender.stats.def : defender.stats.spd;
  
  const getStageMult = (stage: number) => stage >= 0 ? (2 + stage) / 2 : 2 / (2 + Math.abs(stage));
  attackStat *= getStageMult(move.category === 'physical' ? attacker.statStages.atk : attacker.statStages.spa);
  defenseStat *= getStageMult(move.category === 'physical' ? defender.statStages.def : defender.statStages.spd);

  let critChance = 1/24;
  if (move.id === 'slash' || move.id === 'cross-chop' || move.id === 'stone-edge' || move.id === 'leaf-blade' || move.id === 'night-slash') critChance = 1/8;
  
  if (attacker.ability === 'king-of-hell' && (move.name.includes('Cut') || move.name.includes('Slash') || move.name.includes('Blade') || move.name.includes('Sword') || move.name.includes('Onigiri'))) {
      attackStat *= 1.3;
      critChance = 1/2; 
      result.recoil = Math.floor(attacker.maxHp * 0.1); 
      result.itemMessage = "Enma drains Zoro's Haki!";
  }
  
  if (attacker.ability === 'sniper-king') {
      critChance = 1/3; 
  }

  if (Math.random() < critChance) {
      result.isCritical = true;
      if (move.category === 'physical' && defender.statStages.def > 0) defenseStat = defender.stats.def;
      if (move.category === 'special' && defender.statStages.spd > 0) defenseStat = defender.stats.spd;
  }

  let effectiveness = getEffectiveness(move.type, defender.types, defender.ability, gameMode === 'inverse');
  
  if (attacker.ability === 'fish-man-karate' && move.type === 'water') {
      if (effectiveness === 0) effectiveness = 1; 
      if (defender.ability === 'water-absorb' || defender.ability === 'storm-drain') {
          result.mechanicMessage = "Fish-Man Karate broke through!";
      }
  }

  result.effectiveness = effectiveness;

  if (effectiveness === 0) {
      result.damage = 0;
      return result;
  }

  const stab = attacker.types.includes(move.type) || attacker.ability === 'libero' || attacker.ability === 'protean' ? 1.5 : 1;
  const burnDrop = (attacker.status === 'brn' && move.category === 'physical' && attacker.ability !== 'guts') ? 0.5 : 1;

  let weatherMod = 1;
  if (weather === 'rain' && move.type === 'water') weatherMod = 1.5;
  if (weather === 'rain' && move.type === 'fire') weatherMod = 0.5;
  if (weather === 'sun' && move.type === 'fire') weatherMod = 1.5;
  if (weather === 'sun' && move.type === 'water') weatherMod = 0.5;

  const random = (Math.floor(Math.random() * 16) + 85) / 100;

  let damage = (((2 * level / 5 + 2) * move.power * (attackStat / defenseStat)) / 50 + 2) * stab * effectiveness * random * burnDrop * weatherMod;
  
  if (result.isCritical) {
      const critMult = attacker.ability === 'sniper-king' ? 2.5 : 1.5;
      damage *= critMult;
  }

  if (attacker.ability === 'flame-emperor' && defender.status === 'brn') {
      damage *= 1.5;
  }
  
  if (attacker.ability === 'fish-man-karate' && move.type === 'water') {
      damage *= 1.3;
  }

  if (attacker.ability === 'iron-fist' && move.category === 'physical') {
      damage *= 1.2;
  }

  // ABILITY: EXOSKELETON (Sanji) - Reduces physical damage
  if (defender.ability === 'exoskeleton' && move.category === 'physical') {
      damage *= 0.8; 
  }

  if (defender.ability === 'oni-endurance') {
      const cap = defender.isMega ? 0.15 : 0.25;
      const maxDmg = defender.maxHp * cap;
      if (damage > maxDmg) {
          damage = maxDmg;
          result.mechanicMessage = "Kaido shrugged off the damage!";
      }
  }

  if (damage < 1 && effectiveness > 0) damage = 1;
  result.damage = Math.floor(damage);

  // 6. HIT COUNTS & ABILITY MODIFIERS
  if (move.hitCount) {
      const hits = Math.floor(Math.random() * 4) + 2; 
      result.hits = hits;
      result.damage *= hits;
  } else if (move.category === 'physical') {
      let doubleHitChance = 0;
      if (attacker.ability === 'three-sword-style') doubleHitChance = 0.3;
      if (attacker.ability === 'king-of-hell') doubleHitChance = 0.6;
      
      if (doubleHitChance > 0 && Math.random() < doubleHitChance) {
          result.hits = 2; // THIS FLAG TRIGGERS DOUBLE ANIMATION IN APP.TSX
          result.damage *= 2;
          result.mechanicMessage = "Santoryu Ogi! A second strike!";
      }
  }

  // 7. POST-DAMAGE EFFECTS (Drain, Recoil, Secondary Effects)
  if (move.effects) {
      if (move.effects.drain && move.effects.drain < 0) {
          if (attacker.ability === 'cyborg-body') {
               // No recoil
          } else {
               result.recoil = (result.recoil || 0) + Math.floor(result.damage * (Math.abs(move.effects.drain) / 100));
          }
      }
      if (move.effects.drain && move.effects.drain > 0) {
          result.healed = Math.floor(result.damage * (move.effects.drain / 100));
      }
      if (move.effects.chance && Math.random() * 100 < move.effects.chance) {
          if (move.effects.status) {
               if (defender.ability === 'cyborg-body' && (move.effects.status === 'psn' || move.effects.status === 'brn')) {
                    // Blocked
               } else {
                   result.appliedStatus = move.effects.status;
               }
          }
          if (move.effects.flinch) result.flinched = true;
          if (move.effects.statChange) {
             if (move.effects.target === 'self') result.statChanges = move.effects.statChange;
             else {
                 result.defenderStatChanges = move.effects.statChange;
                 if (attacker.ability === 'soul-pocus') {
                      const heal = Math.floor(attacker.maxHp * 0.1);
                      result.healed = (result.healed || 0) + heal;
                 }
             }
          }
      }
  }

  if (defender.ability === 'magnetism' && move.category === 'physical') {
      result.statChanges = { ...result.statChanges, accuracy: -1 };
      if (!result.statMessages) result.statMessages = [];
      result.statMessages.push(`${attacker.name} got pulled by magnetism! Accuracy fell!`);
  }

  if (attacker.ability === 'diable-jambe' && move.category === 'physical' && !result.appliedStatus) {
      if (Math.random() < 0.3) {
          if (defender.ability !== 'cyborg-body') {
              result.appliedStatus = 'brn';
              if (!result.statMessages) result.statMessages = [];
              result.statMessages.push("Diable Jambe burned the foe!");
          }
      }
      if (move.type === 'fire') {
          attacker.statStages.spe = Math.min(6, attacker.statStages.spe + 1);
      }
  }

  return result;
};

export const getEffectiveness = (moveType: ElementType, defenderTypes: ElementType[], defenderAbility?: string, isInverse?: boolean): number => {
    let multiplier = 1;

    defenderTypes.forEach(defType => {
        const typeData = TYPE_CHART[moveType];
        let val = 1;
        if (typeData && defType in typeData) {
            // @ts-ignore
            val = typeData[defType];
        }
        
        if (isInverse) {
            if (val === 0) val = 2;
            else if (val === 0.5) val = 2;
            else if (val === 2) val = 0.5;
        }

        multiplier *= val;
    });

    if (defenderAbility === 'levitate' && moveType === 'ground') return 0;
    if (defenderAbility === 'volt-absorb' && moveType === 'electric') return 0;
    if (defenderAbility === 'water-absorb' && moveType === 'water') return 0;
    if (defenderAbility === 'flash-fire' && moveType === 'fire') return 0;
    if (defenderAbility === 'sap-sipper' && moveType === 'grass') return 0;
    if (defenderAbility === 'motor-drive' && moveType === 'electric') return 0;
    if (defenderAbility === 'storm-drain' && moveType === 'water') return 0;
    if (defenderAbility === 'dry-skin' && moveType === 'water') return 0; 
    if (defenderAbility === 'bulletproof' && (moveType === 'ghost' || moveType === 'grass')) { /* Simplified check */ }
    if (defenderAbility === 'magma-logia' && moveType === 'fire') return 0;
    if (defenderAbility === 'ice-logia' && moveType === 'ice') return 0;

    return multiplier;
};

export const resolveTurnEndEffects = (mon: BattlePokemon, weather: WeatherType, terrain: TerrainType): { damage: number, messages: string[] } => {
    let damage = 0;
    const messages: string[] = [];

    if (mon.status === 'brn') {
        damage += Math.floor(mon.maxHp / 16);
        messages.push(`${mon.name} is hurt by its burn!`);
    }
    if (mon.status === 'psn') {
        damage += Math.floor(mon.maxHp / 8);
        messages.push(`${mon.name} is hurt by poison!`);
    }

    const sandImmune = ['rock', 'ground', 'steel'] as ElementType[];
    if (weather === 'sand' && !sandImmune.some(t => mon.types.includes(t)) && mon.ability !== 'sand-veil' && mon.ability !== 'sand-rush' && mon.ability !== 'sand-force') {
         damage += Math.floor(mon.maxHp / 16);
         messages.push(`${mon.name} is buffeted by the sandstorm!`);
    }
    const hailImmune = ['ice'] as ElementType[];
    if (weather === 'hail' && !hailImmune.some(t => mon.types.includes(t)) && mon.ability !== 'ice-body' && mon.ability !== 'snow-cloak' && mon.ability !== 'ice-logia') {
         damage += Math.floor(mon.maxHp / 16);
         messages.push(`${mon.name} is buffeted by the hail!`);
    }
    
    if (weather === 'hail' && mon.ability === 'ice-logia') {
         const heal = Math.floor(mon.maxHp / 16);
         mon.currentHp = Math.min(mon.maxHp, mon.currentHp + heal);
         messages.push(`${mon.name}'s Logia body absorbed the cold!`);
    }

    if (mon.ability === 'exoskeleton') {
        if (mon.currentHp < mon.maxHp) {
            const heal = Math.floor(mon.maxHp / 16);
            mon.currentHp = Math.min(mon.maxHp, mon.currentHp + heal);
            messages.push(`${mon.name}'s Exoskeleton repaired damage!`);
        }
        if (mon.status) {
            mon.status = null;
            messages.push(`${mon.name}'s Exoskeleton cured its status!`);
        }
    }
    
    if (mon.ability === 'soul-pocus') {
         const heal = Math.floor(mon.maxHp / 16);
         mon.currentHp = Math.min(mon.maxHp, mon.currentHp + heal);
         messages.push(`${mon.name} absorbed life from the surroundings!`);
    }

    return { damage, messages };
};

export const canPokemonMove = (mon: BattlePokemon): { canMove: boolean, message?: string } => {
    if (mon.status === 'par' && Math.random() < 0.25) return { canMove: false, message: `${mon.name} is fully paralyzed!` };
    if (mon.status === 'slp') return { canMove: false, message: `${mon.name} is fast asleep.` };
    if (mon.status === 'frz') return { canMove: false, message: `${mon.name} is frozen solid!` };
    if (mon.volatile.flinch) {
        mon.volatile.flinch = false; 
        return { canMove: false, message: `${mon.name} flinched!` };
    }
    return { canMove: true };
};

export const getSpeed = (mon: BattlePokemon, weather: WeatherType, terrain: TerrainType): number => {
    let speed = mon.stats.spe;
    if (mon.statStages.spe > 0) speed *= (2 + mon.statStages.spe) / 2;
    if (mon.statStages.spe < 0) speed *= 2 / (2 + Math.abs(mon.statStages.spe));
    
    if (mon.ability === 'swift-swim' && weather === 'rain') speed *= 2;
    if (mon.ability === 'chlorophyll' && weather === 'sun') speed *= 2;
    if (mon.ability === 'sand-rush' && weather === 'sand') speed *= 2;
    if (mon.ability === 'slush-rush' && weather === 'hail') speed *= 2;
    if (mon.ability === 'surge-surfer' && terrain === 'electric') speed *= 2;
    if (mon.ability === 'unburden' && mon.itemUsed) speed *= 2;
    if (mon.ability === 'speed-boost') speed *= 1.5; 
    
    if (mon.status === 'par' && mon.ability !== 'quick-feet') speed *= 0.5;
    if (mon.heldItem?.id === 'choice-scarf') speed *= 1.5;

    return speed;
};

export const resolveEntryHazards = (mon: BattlePokemon, side: Side): HazardResult => {
    let damage = 0;
    const messages: string[] = [];
    
    if (side.stealthRock) {
        const eff = getEffectiveness('rock' as ElementType, mon.types);
        damage += Math.floor(mon.maxHp * 0.125 * eff);
        messages.push(`Pointed stones dug into ${mon.name}!`);
    }
    
    if (side.spikes > 0 && isGrounded(mon)) {
        const dmgPct = side.spikes === 1 ? 0.125 : side.spikes === 2 ? 0.166 : 0.25;
        damage += Math.floor(mon.maxHp * dmgPct);
        messages.push(`${mon.name} is hurt by spikes!`);
    }

    return { damage, messages };
};

export const applyEntryAbilities = (mon: BattlePokemon, opponent: BattlePokemon, weather: WeatherType): { weather?: WeatherType, terrain?: TerrainType, messages: string[], statChanges?: Partial<StatChanges> } => {
    const messages: string[] = [];
    let newWeather: WeatherType | undefined;
    let newTerrain: TerrainType | undefined;
    let statChanges: Partial<StatChanges> = {};

    if (mon.ability === 'intimidate') {
        messages.push(`${mon.name}'s Intimidate cuts ${opponent.name}'s Attack!`);
    }
    if (mon.ability === 'drought' || mon.ability === 'flame-emperor') {
        newWeather = 'sun';
        const abilityName = mon.ability === 'flame-emperor' ? 'Flame Emperor' : 'Drought';
        messages.push(`${mon.name}'s ${abilityName} intensified the sun's rays!`);
    }
    if (mon.ability === 'drizzle') {
        newWeather = 'rain';
        messages.push(`${mon.name}'s Drizzle made it rain!`);
    }
    if (mon.ability === 'sand-stream') {
        newWeather = 'sand';
        messages.push(`${mon.name}'s Sand Stream whipped up a sandstorm!`);
    }
    if (mon.ability === 'snow-warning') {
        newWeather = 'hail';
        messages.push(`${mon.name}'s Snow Warning summoned a hailstorm!`);
    }
    if (mon.ability === 'electric-surge') {
        newTerrain = 'electric';
        messages.push(`An electric current runs across the battlefield!`);
    }
    if (mon.ability === 'conquerors-haki') {
         messages.push(`${mon.name}'s Haki pressure lowers opposing stats!`);
    }

    return { weather: newWeather, terrain: newTerrain, messages, statChanges };
};

export const getMegaStats = (mon: BattlePokemon): { stats: any, types: ElementType[], formId?: string, name?: string, spriteFront?: string, spriteBack?: string } => {
    let targetId = '';

    if (mon.source === 'onepiece' && mon.heldItem) {
        if (mon.id === 'luffy-base' && mon.heldItem.id === 'muscle-balloon') targetId = 'luffy-boundman';
        else if (mon.id === 'luffy-base' && mon.heldItem.id === 'snake-soul') targetId = 'luffy-snakeman';
        else if (mon.id === 'luffy-gear-2' && mon.heldItem.id === 'muscle-balloon') targetId = 'luffy-boundman'; 
        else if (mon.id === 'luffy-gear-2' && mon.heldItem.id === 'snake-soul') targetId = 'luffy-snakeman';
        
        else if (mon.id === 'zoro-ts' && mon.heldItem.id === 'enma') targetId = 'zoro-ts-mega';
        else if (mon.id === 'sanji-ts' && mon.heldItem.id === 'raid-canister') targetId = 'sanji-ts-mega';
        else if (mon.id === 'kaido' && mon.heldItem.id === 'azure-scale') targetId = 'kaido-mega';
        else if (mon.id === 'franky-ts' && mon.heldItem.id === 'general-docking') targetId = 'franky-general';
        
        if (targetId) {
            const formMon = DataLoader.getAllPokemon().find(p => p.id === targetId);
            if (formMon) {
                return {
                    stats: formMon.stats,
                    types: formMon.types,
                    formId: targetId,
                    name: formMon.name,
                    spriteFront: formMon.spriteFront,
                    spriteBack: formMon.spriteBack
                };
            }
        }
    }
    
    const newStats = { ...mon.stats };
    newStats.atk += 20;
    newStats.def += 20;
    newStats.spa += 20;
    newStats.spd += 20;
    newStats.spe += 10;
    
    const megaId = mon.id + '-mega';
    const formMon = DataLoader.getAllPokemon().find(p => p.id === megaId);
    if (formMon) {
         return {
            stats: formMon.stats,
            types: formMon.types,
            formId: megaId,
            name: formMon.name,
            spriteFront: formMon.spriteFront,
            spriteBack: formMon.spriteBack
        };
    }

    return { stats: newStats, types: mon.types };
};

export const getTransformedMoves = (currentMoves: BattleMove[], newFormId: string): BattleMove[] => {
    const mapping = MEGA_MOVE_TRANSFORMS[newFormId];
    if (!mapping) return currentMoves;

    return currentMoves.map(move => {
        if (mapping[move.id]) {
            const newMoveBase = DataLoader.getMove(mapping[move.id]);
            if (newMoveBase) {
                return { ...newMoveBase, currentPp: newMoveBase.pp };
            }
        }
        return move;
    });
};

export const getMaxMove = (baseMove: Move): Move => {
    const maxMoveName = `Max ${baseMove.type.charAt(0).toUpperCase() + baseMove.type.slice(1)}`;
    return {
        ...baseMove,
        name: maxMoveName,
        power: baseMove.category === 'status' ? 0 : Math.min(150, baseMove.power + 50),
        id: `max-${baseMove.type}`,
        isMaxMove: true
    };
};

export const getBestAiMove = (aiMon: BattlePokemon, opponents: BattlePokemon[], weather: WeatherType, terrain: TerrainType): { move: Move, targetIndex: number } => {
    const validMoves = aiMon.activeMoves.filter(m => m.currentPp > 0);
    if (validMoves.length === 0) return { move: STRUGGLE, targetIndex: 0 };

    let bestScore = -Infinity;
    let bestMove = validMoves[0];
    let bestTargetIdx = 0;

    validMoves.forEach(move => {
        opponents.forEach((opponent, idx) => {
            if (opponent.currentHp <= 0) return;

            let score = 0;
            if (move.category === 'status') {
                score = 10; 
                if (move.effects?.status && !opponent.status) score += 50;
            } else {
                const eff = getEffectiveness(move.type, opponent.types, opponent.ability);
                score = move.power * eff;
                if (aiMon.types.includes(move.type)) score *= 1.5; 
            }

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
                bestTargetIdx = idx;
            }
        });
    });

    return { move: bestMove, targetIndex: bestTargetIdx };
};
