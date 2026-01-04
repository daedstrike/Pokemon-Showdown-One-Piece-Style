
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BattleState, BattlePokemon, BattleLog, GameFormat, GameMode, RoguelikeState, PendingAction, BattleMove, Side, Stats, Pokemon, ElementType, Move } from './types';
import { DataLoader } from './services/dataLoader';
import { RoguelikeService } from './services/roguelike';
import MainMenu from './components/MainMenu';
import TeamBuilder from './components/TeamBuilder';
import BattleScene from './components/BattleScene';
import MoveButton from './components/MoveButton';
import Pokedex from './components/Pokedex';
import HealthBar from './components/HealthBar'; 
import { executeMove, getBestAiMove, resolveTurnEndEffects, resolveEntryHazards, applyEntryAbilities, canPokemonMove, getSpeed, getMovePriority, decrementPP, formatBattleLog, TurnResult, getEffectiveness, getMegaStats, getMaxMove, getTransformedMoves, handleAutoTransformations, MEGA_MOVE_TRANSFORMS } from './services/battleEngine';
import { TYPE_COLORS } from './constants';
import { SoundEngine } from './services/soundEngine';

type GameState = 'loading' | 'menu' | 'teambuilder' | 'battle' | 'roguelike-hub' | 'pokedex';
type BattleUiMode = 'main' | 'fight' | 'switch' | 'bag';

const createSide = (): Side => ({
  reflectTurns: 0, lightScreenTurns: 0, auroraVeilTurns: 0, mistTurns: 0, safeguardTurns: 0,
  tailwindTurns: 0, spikes: 0, toxicSpikes: 0, stealthRock: false, stickyWeb: false
});

// --- SMART MOVE SELECTION HELPER ---
const selectOptimizedMoves = (pokemon: Pokemon): BattleMove[] => {
  const allMoves = pokemon.learnableMoves
      .map(id => DataLoader.getMove(id))
      .filter((m): m is Move => !!m);

  if (allMoves.length <= 4) {
      return allMoves.map(m => ({ ...m, currentPp: m.pp }));
  }

  const isPhysical = pokemon.stats.atk >= pokemon.stats.spa;
  
  const scoredMoves = allMoves.map(move => {
      let score = 0;
      if (pokemon.types.includes(move.type) && move.category !== 'status') {
          score += 20;
      }
      if (move.category === 'physical' && isPhysical) score += 15;
      if (move.category === 'special' && !isPhysical) score += 15;
      if (move.category === 'status') score += 5;
      score += move.power * 0.2;
      if (move.accuracy < 80) score -= 5;
      const goodMoves = ['earthquake', 'flamethrower', 'ice-beam', 'thunderbolt', 'psychic', 'surf', 'rock-slide', 'sludge-bomb', 'shadow-ball', 'close-combat', 'outrage', 'stone-edge', 'swords-dance', 'nasty-plot', 'dragon-dance', 'shell-smash', 'calm-mind', 'recover', 'roost', 'moonlight', 'synthesis', 'spore', 'will-o-wisp', 'thunder-wave', 'toxic', 'stealth-rock', 'spikes'];
      if (goodMoves.includes(move.id)) score += 25;
      score += Math.random() * 5;
      return { move, score };
  });

  scoredMoves.sort((a, b) => b.score - a.score);

  const selected: Move[] = [];
  const seenNames = new Set<string>();
  
  const stabMove = scoredMoves.find(m => pokemon.types.includes(m.move.type) && m.move.power > 0 && m.score > 0);
  if (stabMove) {
      selected.push(stabMove.move);
      seenNames.add(stabMove.move.name);
  }

  for (const item of scoredMoves) {
      if (selected.length >= 4) break;
      if (!seenNames.has(item.move.name)) {
          selected.push(item.move);
          seenNames.add(item.move.name);
      }
  }

  return selected.slice(0, 4).map(m => ({ ...m, currentPp: m.pp }));
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('loading');
  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [roguelikeState, setRoguelikeState] = useState<RoguelikeState>({
    isActive: false, floor: 1, money: 0, team: [], bag: [], options: []
  });

  const [battleUiMode, setBattleUiMode] = useState<BattleUiMode>('fight'); 
  const [currentSelectorIndex, setCurrentSelectorIndex] = useState(0); 
  const [pendingMoves, setPendingMoves] = useState<Record<string, PendingAction>>({});
  const [selectedMechanic, setSelectedMechanic] = useState<'mega' | 'zmove' | 'dynamax' | 'tera' | null>(null);
  const [spriteMode, setSpriteMode] = useState<'3d' | '2d'>('2d'); // Default to 2D
  
  const [playerAnim, setPlayerAnim] = useState<Record<string, string>>({});
  const [opponentAnim, setOpponentAnim] = useState<Record<string, string>>({});

  useEffect(() => {
    DataLoader.initialize().then(() => {
        setGameState('menu');
    }).catch(err => {
        console.error(err);
    });
  }, []);

  const triggerAnim = async (side: 'player' | 'opponent', id: string, anim: string) => {
      if (side === 'player') setPlayerAnim(prev => ({ ...prev, [id]: anim }));
      else setOpponentAnim(prev => ({ ...prev, [id]: anim }));
      
      await new Promise(r => setTimeout(r, 600)); 
      
      if (side === 'player') setPlayerAnim(prev => ({ ...prev, [id]: '' }));
      else setOpponentAnim(prev => ({ ...prev, [id]: '' }));
  };

  const handleStartRoguelike = () => {
      setRoguelikeState({ isActive: true, floor: 1, money: 0, team: [], bag: [], options: [] });
      setGameState('teambuilder');
  };

  const filterValidRandomPokemon = (allMons: Pokemon[]) => {
     return allMons.filter(p => 
        !p.id.endsWith('-mega') && 
        !p.id.includes('-gear-') &&
        !p.id.endsWith('-boundman') &&
        !p.id.endsWith('-snakeman') &&
        !p.id.endsWith('-hybrid') &&
        !p.id.endsWith('-beast') &&
        !p.id.includes('king-of-hell') &&
        !p.id.includes('germa') && 
        p.id !== 'kaido-mega'
      );
  };

  const updateMechanics = (mon: BattlePokemon) => {
      const item = mon.heldItem;
      mon.canMegaEvo = false;
      mon.canZMove = false;
      mon.canDynamax = false;
      mon.canTerastallize = false;

      if (item) {
          if (mon.id === 'luffy-base' && (item.id === 'muscle-balloon' || item.id === 'snake-soul')) mon.canMegaEvo = true;
          else if (mon.id === 'luffy-gear-2' && (item.id === 'muscle-balloon' || item.id === 'snake-soul')) mon.canMegaEvo = true;
          else if (mon.id === 'zoro-ts' && item.id === 'enma') mon.canMegaEvo = true;
          else if (mon.id === 'sanji-ts' && item.id === 'raid-canister') mon.canMegaEvo = true;
          else if (mon.id === 'kaido' && item.id === 'azure-scale') mon.canMegaEvo = true;
          else if (mon.id === 'big-mom' && item.id === 'soul-gem') mon.canMegaEvo = true;
          else if (mon.id === 'chopper-ts' && item.id === 'rumble-ball') mon.canMegaEvo = true;
          else if (mon.id === 'franky-ts' && item.id === 'general-docking') mon.canMegaEvo = true;
      }
  };

  const handleQuickPlay = (format: GameFormat, mode: GameMode) => {
      const pool = DataLoader.getAllPokemon();
      const validPool = filterValidRandomPokemon(pool);
      const allItems = DataLoader.getAllItems();

      const randomTeam = (count: number) => {
        const team: BattlePokemon[] = [];
        for(let i=0; i<count; i++) {
            const base = validPool[Math.floor(Math.random() * validPool.length)];
            const p = createBattlePokemon(base, `p-${i}`);
            if (Math.random() > 0.3 && allItems.length > 0) {
                p.heldItem = allItems[Math.floor(Math.random() * allItems.length)];
                updateMechanics(p);
            }
            team.push(p);
        }
        return team;
      };
      
      const count = format === 'doubles' ? 4 : format === '6v6' ? 6 : format === '1v1' ? 1 : 3;
      const pTeam = randomTeam(count);
      const oTeam = randomTeam(count).map(p => ({...p, instanceId: p.instanceId.replace('p-', 'o-')}));

      startBattle(pTeam, oTeam, format, mode);
  };

  const handleTeamBuilderStart = (teamIds: string[], items: Record<string, string>, moves: Record<string, string[]>, mode: GameMode) => {
      const pTeam = teamIds.map((id, idx) => {
          const base = DataLoader.getAllPokemon().find(p => p.id === id)!;
          const mon = createBattlePokemon(base, `p-${idx}`);
          if (items[id]) {
               const item = DataLoader.getItem(items[id]);
               if (item) mon.heldItem = item;
          }
          if (moves[id] && moves[id].length > 0) {
              const loadedMoves = moves[id]
                  .map(mid => DataLoader.getMove(mid))
                  .filter((m): m is Move => !!m);
              
              if (loadedMoves.length > 0) {
                  mon.activeMoves = loadedMoves.slice(0, 4).map(m => ({ ...m, currentPp: m.pp }));
              }
          }
          updateMechanics(mon);
          return mon;
      });

      let format: GameFormat = 'singles';
      if (pTeam.length === 1) format = '1v1';
      else if (pTeam.length === 6) format = '6v6';
      else if (pTeam.length === 4) format = 'doubles'; 

      if (mode === 'training') {
          const dummyBase = {
              id: 'dummy',
              name: 'Training Dummy',
              types: ['normal'] as ElementType[],
              stats: { hp: 9999, atk: 0, def: 50, spa: 0, spd: 50, spe: 0 },
              learnableMoves: ['splash'],
              ability: 'none',
              spriteFront: 'https://play.pokemonshowdown.com/sprites/ani/wobbuffet.gif',
              spriteBack: ''
          };
          const dummy = createBattlePokemon(dummyBase, 'o-dummy');
          dummy.currentHp = 9999;
          dummy.maxHp = 9999;
          dummy.activeMoves = [{
              id: 'splash', name: 'Do Nothing', type: 'normal', category: 'status',
              power: 0, accuracy: 100, pp: 100, currentPp: 100, description: 'Does nothing.',
              targetType: 'self'
          }];
          startBattle(pTeam, [dummy], format, 'training');
          return;
      }

      if (roguelikeState.isActive) {
           const nextFloor = 1;
           const oTeamIds = RoguelikeService.generateEnemyTeam(nextFloor);
           const oTeam = oTeamIds.map((id, idx) => {
               const p = createBattlePokemon(DataLoader.getAllPokemon().find(p => p.id === id)!, `o-${idx}`);
               updateMechanics(p);
               return p;
           });
           
           setRoguelikeState(prev => ({ ...prev, team: pTeam }));
           startBattle(pTeam, oTeam, 'singles', 'standard'); 
      } else {
           const pool = DataLoader.getAllPokemon();
           const validPool = filterValidRandomPokemon(pool);
           
           const oTeam = Array(pTeam.length).fill(null).map((_, idx) => {
               const base = validPool[Math.floor(Math.random() * validPool.length)];
               const p = createBattlePokemon(base, `o-${idx}`);
               updateMechanics(p);
               return p;
           });
           startBattle(pTeam, oTeam, format, 'standard');
      }
  };

  const createBattlePokemon = (base: Pokemon, instanceId: string): BattlePokemon => {
      const level = 50;
      
      const calcStat = (baseStat: number) => {
          return Math.floor(((2 * baseStat + 31 + 21) * level) / 100) + 5;
      };
      const calcHp = (baseStat: number) => {
          return Math.floor(((2 * baseStat + 31 + 21) * level) / 100) + level + 10;
      };

      const activeMoves = selectOptimizedMoves(base);

      return {
          ...base,
          instanceId,
          currentHp: calcHp(base.stats.hp),
          maxHp: calcHp(base.stats.hp),
          stats: {
              hp: calcHp(base.stats.hp),
              atk: calcStat(base.stats.atk),
              def: calcStat(base.stats.def),
              spa: calcStat(base.stats.spa),
              spd: calcStat(base.stats.spd),
              spe: calcStat(base.stats.spe),
          },
          activeMoves: activeMoves,
          status: null,
          statStages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 },
          volatile: {},
          canDynamax: false, 
          canMegaEvo: false, 
          canTerastallize: false,
          canZMove: false
      };
  };

  const startBattle = (pTeam: BattlePokemon[], oTeam: BattlePokemon[], format: GameFormat, mode: GameMode) => {
      const activeCount = format === 'doubles' ? 2 : 1;
      const activePlayerIds = pTeam.slice(0, activeCount).map(p => p.instanceId);
      const activeOpponentIds = oTeam.slice(0, activeCount).map(p => p.instanceId);

      setBattleState({
          playerTeam: pTeam,
          opponentTeam: oTeam,
          activePlayerIds,
          activeOpponentIds,
          turn: 1,
          logs: [{ message: mode === 'training' ? 'Training Mode Started!' : `Battle Started!`, type: 'info' }],
          phase: 'select-action',
          format,
          gameMode: mode,
          weather: { type: 'none', turns: 0 },
          terrain: { type: 'none', turns: 0 },
          playerSide: createSide(),
          opponentSide: createSide(),
          playerMegaUsed: false,
          playerDynamaxUsed: false,
          playerZMoveUsed: false,
          playerTeraUsed: false
      });
      setBattleUiMode('fight');
      setCurrentSelectorIndex(0);
      setPendingMoves({});
      setSelectedMechanic(null);
      setGameState('battle');
  };

  const handleMoveSelect = (move: BattleMove) => {
      if (!battleState) return;
      const activeId = battleState.activePlayerIds[currentSelectorIndex];
      let targetId = battleState.activeOpponentIds[0];
      
      const action: PendingAction = { 
          type: 'move', 
          move, 
          targetId,
          mechanic: selectedMechanic || undefined
      };

      setPendingMoves(prev => ({ ...prev, [activeId]: action }));
      setSelectedMechanic(null);

      if (currentSelectorIndex < battleState.activePlayerIds.length - 1) {
          setCurrentSelectorIndex(prev => prev + 1);
          setBattleUiMode('fight');
      } else {
          runTurn({
              ...pendingMoves,
              [activeId]: action
          });
      }
  };

  const handleSwitchSelect = (switchTargetId: string) => {
      if (!battleState) return;
      
      const activeId = battleState.activePlayerIds[currentSelectorIndex];
      if (battleState.phase === 'force-switch') {
          const slotIdx = battleState.forceSwitchTargetSlot!;
          
          const newActiveIds = [...battleState.activePlayerIds];
          newActiveIds[slotIdx] = switchTargetId;
          
          const targetMon = battleState.playerTeam.find(p => p.instanceId === switchTargetId);
          
          setBattleState(prev => {
              if (!prev) return null;
              return {
                  ...prev,
                  activePlayerIds: newActiveIds,
                  phase: 'select-action',
                  forceSwitchTargetSlot: undefined,
                  logs: [...prev.logs, { message: `Go! ${targetMon?.name}!`, type: 'info' }]
              }
          });
          
          setBattleUiMode('fight');
          setCurrentSelectorIndex(0);
          setPendingMoves({});
          triggerAnim('player', switchTargetId, 'switch-in');
          return;
      }

      const action: PendingAction = { type: 'switch', switchTargetId };
      
      setPendingMoves(prev => ({ ...prev, [activeId]: action }));
      
      if (currentSelectorIndex < battleState.activePlayerIds.length - 1) {
          setCurrentSelectorIndex(prev => prev + 1);
          setBattleUiMode('fight');
      } else {
          runTurn({
              ...pendingMoves,
              [activeId]: action
          });
      }
  };

  const runTurn = async (finalPendingMoves: Record<string, PendingAction>) => {
      if (!battleState) return;
      setBattleState(prev => prev ? { ...prev, phase: 'animating', logs: [] } : null);
      setBattleUiMode('fight'); 

      // 0. PRE-TURN MECHANICS (Mega, Zoan Shift, etc.)
      let pTeam = structuredClone(battleState.playerTeam);
      let oTeam = structuredClone(battleState.opponentTeam);
      let currentLogs: BattleLog[] = [];

      // Apply Player Transformations
      Object.entries(finalPendingMoves).forEach(([id, action]) => {
          const mon = pTeam.find(p => p.instanceId === id);
          if (mon && action.mechanic) {
              if (action.mechanic === 'mega') {
                  mon.isMega = true;
                  const megaStats = getMegaStats(mon);
                  mon.stats = megaStats.stats;
                  mon.types = megaStats.types; 
                  
                  if (megaStats.name) mon.name = megaStats.name;
                  if (megaStats.spriteFront) mon.spriteFront = megaStats.spriteFront;
                  if (megaStats.spriteBack) mon.spriteBack = megaStats.spriteBack;

                  if (megaStats.formId) {
                      mon.activeMoves = getTransformedMoves(mon.activeMoves, megaStats.formId);
                      mon.id = megaStats.formId;
                  }
                  currentLogs.push({ message: `${mon.name} Transformed!`, type: 'mechanic' });
              }
          }
      });

      // 1. AI Selection
      const aiActions: Record<string, PendingAction> = {};
      battleState.activeOpponentIds.forEach(id => {
          const mon = oTeam.find(p => p.instanceId === id);
          if (mon && mon.currentHp > 0) {
              if (battleState.gameMode === 'training') {
                  aiActions[id] = { 
                      type: 'move', 
                      move: { 
                          id: 'splash', name: 'Do Nothing', type: 'normal', category: 'status', 
                          power: 0, accuracy: 100, pp: 99, currentPp: 99, description: 'Training dummy does nothing.', targetType: 'self'
                      }, 
                      targetId: id 
                  };
                  return;
              }

              const activeOpponents = battleState.activePlayerIds
                  .map(pid => pTeam.find(p => p.instanceId === pid))
                  .filter((p): p is BattlePokemon => !!p && p.currentHp > 0);
              
              const { move, targetIndex } = getBestAiMove(mon, activeOpponents, battleState.weather.type, battleState.terrain.type);
              const targetId = activeOpponents[targetIndex]?.instanceId;
              
              aiActions[id] = { type: 'move', move: { ...move, currentPp: move.pp } as BattleMove, targetId };
          }
      });

      // 2. Determine Order
      const actionQueue: { id: string, action: PendingAction, speed: number, priority: number, isPlayer: boolean }[] = [];
      
      Object.entries(finalPendingMoves).forEach(([id, action]) => {
          const mon = pTeam.find(p => p.instanceId === id);
          if (mon && mon.currentHp > 0) {
              const speed = getSpeed(mon, battleState.weather.type, battleState.terrain.type);
              let priority = 0;
              
              if(action.type === 'move' && action.move) {
                  priority = getMovePriority(action.move.id);
              } else if (action.type === 'switch') {
                  priority = 6;
              }
              
              actionQueue.push({ id, action, speed, priority, isPlayer: true });
          }
      });
      Object.entries(aiActions).forEach(([id, action]) => {
          const mon = oTeam.find(p => p.instanceId === id);
          if (mon && mon.currentHp > 0) {
              const speed = getSpeed(mon, battleState.weather.type, battleState.terrain.type);
              const priority = action.type === 'move' && action.move ? getMovePriority(action.move.id) : 0;
              actionQueue.push({ id, action, speed, priority, isPlayer: false });
          }
      });

      actionQueue.sort((a, b) => {
          if (a.priority !== b.priority) return b.priority - a.priority;
          if (a.speed !== b.speed) return b.speed - a.speed;
          return Math.random() - 0.5;
      });

      setBattleState(prev => prev ? ({ ...prev, playerTeam: pTeam, opponentTeam: oTeam, logs: currentLogs }) : null);
      await new Promise(r => setTimeout(r, 1000));

      const updateState = () => {
          setBattleState(prev => prev ? ({ ...prev, playerTeam: pTeam, opponentTeam: oTeam, logs: [...currentLogs] }) : null);
      };

      for (const item of actionQueue) {
          const attacker = item.isPlayer ? pTeam.find(p => p.instanceId === item.id) : oTeam.find(p => p.instanceId === item.id);
          
          // ZOAN CHECK AT START OF ACTION (Dynamic Form Shift)
          if (attacker && attacker.currentHp > 0) {
              const zoanChange = handleAutoTransformations(attacker, { category: 'status' } as any); 
              if (zoanChange) {
                  currentLogs.push({ message: zoanChange.message, type: 'mechanic' });
                  if (zoanChange.healAmount) {
                      attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + zoanChange.healAmount);
                      currentLogs.push({ message: `${attacker.name} restored health from the transformation!`, type: 'heal' });
                  }
                  updateState();
                  await new Promise(r => setTimeout(r, 500));
              }
          }

          if (item.action.type === 'switch') {
               if (item.isPlayer && item.action.switchTargetId) {
                   const targetMon = pTeam.find(p => p.instanceId === item.action.switchTargetId);
                   if (targetMon) {
                       currentLogs.push({ message: `${attacker?.name} come back! Go ${targetMon.name}!`, type: 'info' });
                       
                       const idx = battleState.activePlayerIds.indexOf(item.id);
                       const newIds = [...battleState.activePlayerIds];
                       newIds[idx] = item.action.switchTargetId;
                       
                       setBattleState(prev => prev ? ({...prev, activePlayerIds: newIds}) : null);
                       await triggerAnim('player', item.action.switchTargetId, 'switch-in');
                       updateState();
                       await new Promise(r => setTimeout(r, 800));
                   }
               }
               continue;
          }

          if (!attacker || attacker.currentHp <= 0) continue;

          if (item.action.type === 'move' && item.action.move) {
              const canMoveRes = canPokemonMove(attacker);
              if (!canMoveRes.canMove) {
                  currentLogs.push({ message: canMoveRes.message!, type: 'info' });
                  updateState();
                  await new Promise(r => setTimeout(r, 1000));
                  continue;
              }

              let move = item.action.move;
              
              const currentActiveMove = attacker.activeMoves.find(m => {
                  const mapping = MEGA_MOVE_TRANSFORMS[attacker.id];
                  if (mapping && mapping[move.id]) {
                      return m.id === mapping[move.id];
                  }
                  return false;
              });

              if (currentActiveMove) {
                  move = currentActiveMove;
              }

              decrementPP(attacker, move.id);

              let defenderId = item.action.targetId;
              let defender = item.isPlayer ? oTeam.find(p => p.instanceId === defenderId) : pTeam.find(p => p.instanceId === defenderId);
              
              if (!defender || defender.currentHp <= 0) {
                  const potentialTargets = item.isPlayer ? oTeam : pTeam;
                  defender = potentialTargets.find(p => p.currentHp > 0 && (item.isPlayer ? battleState.activeOpponentIds.includes(p.instanceId) : battleState.activePlayerIds.includes(p.instanceId)));
              }

              if (!defender) {
                  currentLogs.push({ message: `${attacker.name}'s attack failed!`, type: 'info' });
                  updateState();
                  continue;
              }

              // Calculate
              const result = executeMove(attacker, defender, move, battleState.weather.type, battleState.terrain.type, battleState.gameMode);
              
              // --- ANIMATION LOOP (For Multi-Hits like Zoro) ---
              // If training, skip opponent animations unless simple
              if (battleState.gameMode !== 'training' || item.isPlayer) {
                  const loops = result.hits > 1 ? result.hits : 1;
                  // Cap animation loops to avoid too long sequences, e.g., 3
                  const animLoops = Math.min(3, loops);
                  
                  for(let i=0; i < animLoops; i++) {
                      await triggerAnim(
                        item.isPlayer ? 'player' : 'opponent', 
                        attacker.instanceId, 
                        `move:${move.id}:${move.type}:${move.category}`
                      );
                      // Short delay between hits
                      if (i < animLoops - 1) await new Promise(r => setTimeout(r, 150));
                  }
              }

              // Apply Damage
              defender.currentHp -= result.damage;
              if (defender.currentHp < 0) defender.currentHp = 0;
              
              if (result.healed) {
                  attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + result.healed);
              }
              
              if (result.recoil) {
                  attacker.currentHp = Math.max(0, attacker.currentHp - result.recoil);
              }

              if (result.statChanges) {
                  Object.entries(result.statChanges).forEach(([stat, val]) => {
                      // @ts-ignore
                      attacker.statStages[stat] = Math.max(-6, Math.min(6, attacker.statStages[stat] + val));
                  });
              }
              if (result.defenderStatChanges) {
                   Object.entries(result.defenderStatChanges).forEach(([stat, val]) => {
                      // @ts-ignore
                      defender.statStages[stat] = Math.max(-6, Math.min(6, defender.statStages[stat] + val));
                  });
              }

              if (result.appliedStatus && !defender.status) {
                  defender.status = result.appliedStatus;
              }

              const moveLogs = formatBattleLog(attacker.name, move.name, result);
              currentLogs = [...currentLogs, ...moveLogs];
              updateState(); // Bar Update Triggered

              if (result.damage > 0) {
                   await triggerAnim(item.isPlayer ? 'opponent' : 'player', defender.instanceId, `damage:${move.type}`);
                   // WAIT FOR HP BAR: animation is now 4000ms. Wait slightly longer.
                   await new Promise(r => setTimeout(r, 4500));
              }

              // BROOK ABILITY CHECK (Revive Fruit)
              if (defender.currentHp === 0 && defender.ability === 'revive-fruit' && !defender.volatile.revived) {
                  await new Promise(r => setTimeout(r, 500));
                  defender.volatile.revived = true;
                  defender.currentHp = Math.floor(defender.maxHp / 2);
                  currentLogs.push({ message: "YOHOHO! Brook's soul returns from the Underworld!", type: 'mechanic' });
                  // Animate Revive (Generic 'mechanic' or heal sound)
                  await triggerAnim(item.isPlayer ? 'opponent' : 'player', defender.instanceId, 'move:recover:ghost:status'); 
                  updateState();
                  await new Promise(r => setTimeout(r, 4500)); // Wait for heal bar
              }

              if (defender.currentHp === 0) {
                  currentLogs.push({ message: `${defender.name} fainted!`, type: 'info' });
                  await triggerAnim(item.isPlayer ? 'opponent' : 'player', defender.instanceId, 'faint');
                  updateState();
              }
              
              await new Promise(r => setTimeout(r, 800));
          }
      }

      // 4. End of Turn Effects
      const allActive = [...battleState.activePlayerIds, ...battleState.activeOpponentIds];
      for (const id of allActive) {
           const isPlayer = battleState.activePlayerIds.includes(id);
           const team = isPlayer ? pTeam : oTeam;
           const mon = team.find(p => p.instanceId === id);
           if (mon && mon.currentHp > 0) {
               const res = resolveTurnEndEffects(mon, battleState.weather.type, battleState.terrain.type);
               if (res.damage > 0) {
                   mon.currentHp = Math.max(0, mon.currentHp - res.damage);
                   currentLogs.push(...res.messages.map(m => ({ message: m, type: 'damage' as const })));
                   
                   // Update visual state and wait for slow bar drop
                   updateState();
                   await new Promise(r => setTimeout(r, 4500)); 
                   
                   // Check Revive Fruit on residual damage too
                   if (mon.currentHp === 0 && mon.ability === 'revive-fruit' && !mon.volatile.revived) {
                        mon.volatile.revived = true;
                        mon.currentHp = Math.floor(mon.maxHp / 2);
                        currentLogs.push({ message: "Brook refused to die! YOHOHO!", type: 'mechanic' });
                        updateState();
                        await new Promise(r => setTimeout(r, 4500));
                   }

                   if (mon.currentHp === 0) {
                        currentLogs.push({ message: `${mon.name} fainted!`, type: 'info' });
                        await triggerAnim(isPlayer ? 'player' : 'opponent', mon.instanceId, 'faint');
                   }
                   updateState();
                   await new Promise(r => setTimeout(r, 500));
               }
           }
      }

      // SWITCHING LOGIC & GAME OVER CHECK
      let nextActiveOpponentIds = [...battleState.activeOpponentIds];
      for (let i=0; i<nextActiveOpponentIds.length; i++) {
          const id = nextActiveOpponentIds[i];
          const mon = oTeam.find(p => p.instanceId === id);
          if (!mon || mon.currentHp <= 0) {
              const sub = oTeam.find(p => p.currentHp > 0 && !nextActiveOpponentIds.includes(p.instanceId));
              if (sub) {
                  nextActiveOpponentIds[i] = sub.instanceId;
                  currentLogs.push({ message: `Foe sent out ${sub.name}!`, type: 'info' });
                  await triggerAnim('opponent', sub.instanceId, 'switch-in');
              }
          }
      }
      
      let forceSwitchSlot: number | undefined = undefined;
      const activePlayerMon = pTeam.find(p => p.instanceId === battleState.activePlayerIds[0]);
      const hasAliveSubs = pTeam.some(p => p.currentHp > 0 && !battleState.activePlayerIds.includes(p.instanceId));

      if ((!activePlayerMon || activePlayerMon.currentHp <= 0) && hasAliveSubs) {
          forceSwitchSlot = 0; 
      }

      setBattleState(prev => {
          if (!prev) return null;
          
          const playerAlive = pTeam.some(p => p.currentHp > 0);
          const opponentAlive = oTeam.some(p => p.currentHp > 0);
          
          let phase = prev.phase;
          let winner = prev.winner;
          
          if (!opponentAlive) {
              phase = 'game-over';
              winner = 'player';
              currentLogs.push({ message: 'Opponent defeated!', type: 'info' });
          } else if (!playerAlive) {
              phase = 'game-over';
              winner = 'opponent';
              currentLogs.push({ message: 'You were defeated!', type: 'info' });
          } else if (forceSwitchSlot !== undefined) {
              phase = 'force-switch';
          } else {
              phase = 'select-action';
          }

          return {
              ...prev,
              playerTeam: pTeam,
              opponentTeam: oTeam,
              logs: [...prev.logs, ...currentLogs],
              phase,
              winner,
              forceSwitchTargetSlot: forceSwitchSlot,
              activeOpponentIds: nextActiveOpponentIds
          };
      });
      
      setPendingMoves({});
  };

  const handleAppClick = () => {
      SoundEngine.init();
  };

  if (gameState === 'loading') return <div className="text-white flex justify-center items-center h-screen bg-slate-950" onClick={handleAppClick}>Loading Grand Line...</div>;
  if (gameState === 'menu') return <div onClick={handleAppClick} className="w-full h-full"><MainMenu spriteMode={spriteMode} setSpriteMode={setSpriteMode} onRoguelike={handleStartRoguelike} onTeamBuilder={() => { setRoguelikeState(prev => ({...prev, isActive: false})); setGameState('teambuilder'); }} onQuickPlay={handleQuickPlay} onPokedex={() => setGameState('pokedex')} /></div>;
  if (gameState === 'teambuilder') return <div onClick={handleAppClick} className="w-full h-full"><TeamBuilder spriteMode={spriteMode} onStart={handleTeamBuilderStart} onBack={() => setGameState('menu')} format={roguelikeState.isActive ? 'singles' : 'singles'} /></div>; 
  if (gameState === 'pokedex') return <div onClick={handleAppClick} className="w-full h-full"><Pokedex onBack={() => setGameState('menu')} /></div>;

  if (gameState === 'battle' && battleState) {
      const activePlayerId = battleState.activePlayerIds[currentSelectorIndex];
      const activePlayerMon = battleState.playerTeam.find(p => p.instanceId === activePlayerId);
      const isPlayerActionPhase = battleState.phase === 'select-action';

      return (
        <div className="w-full h-full relative bg-black font-sans overflow-hidden" onClick={handleAppClick}>
            <BattleScene 
                playerTeam={battleState.playerTeam} 
                opponentTeam={battleState.opponentTeam} 
                activePlayerIds={battleState.activePlayerIds} 
                activeOpponentIds={battleState.activeOpponentIds}
                playerAnim={playerAnim}
                opponentAnim={opponentAnim}
                format={battleState.format}
                weather={battleState.weather.type}
                terrain={battleState.terrain.type}
                spriteMode={spriteMode}
            />

            <div className="absolute inset-0 z-50 pointer-events-none flex flex-col justify-end">
                
                <div className="absolute top-0 w-full p-2 flex justify-between items-start pointer-events-auto">
                    <button onClick={() => setGameState('menu')} className="bg-slate-900/80 text-white px-3 py-1 rounded text-xs hover:bg-red-900">Surrender</button>
                </div>

                <div className="bg-slate-900/95 border-t-2 border-slate-700 p-2 pointer-events-auto animate-slide-up h-[260px] flex flex-col shadow-2xl">
                    {activePlayerMon && (
                        <div className="max-w-4xl mx-auto w-full flex flex-col gap-2 h-full">
                            
                            <div className="h-8 bg-slate-800 rounded px-3 border border-slate-600 font-mono text-[10px] text-slate-300 shadow-inner flex items-center overflow-hidden shrink-0">
                                {battleState.logs.length > 0 ? (
                                    <div className="truncate w-full">
                                        <span className="text-yellow-500 mr-2">»</span>
                                        <span className={battleState.logs[battleState.logs.length-1].type === 'damage' ? 'text-red-300' : 'text-slate-200'}>
                                            {battleState.logs[battleState.logs.length-1].message}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="text-slate-500 italic">What will {activePlayerMon.name} do?</div>
                                )}
                            </div>

                            <div className={`flex-1 flex flex-col gap-1 transition-opacity duration-300 min-h-0 ${!isPlayerActionPhase ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                                {battleUiMode === 'main' && (
                                    <div className="grid grid-cols-2 gap-2 h-full">
                                        <button onClick={() => setBattleUiMode('fight')} className="bg-red-700 hover:bg-red-600 text-white text-xl font-bold rounded-xl shadow-lg border-b-4 border-red-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center">
                                            FIGHT
                                        </button>
                                        <button onClick={() => setBattleUiMode('bag')} className="bg-yellow-600 hover:bg-yellow-500 text-white text-xl font-bold rounded-xl shadow-lg border-b-4 border-yellow-800 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center">
                                            BAG
                                        </button>
                                        <button onClick={() => setBattleUiMode('switch')} className="bg-green-600 hover:bg-green-500 text-white text-xl font-bold rounded-xl shadow-lg border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center">
                                            CREW
                                        </button>
                                        <button onClick={() => setGameState('menu')} className="bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold rounded-xl shadow-lg border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center">
                                            RUN
                                        </button>
                                    </div>
                                )}

                                {battleUiMode === 'fight' && (
                                    <div className="h-full flex flex-col relative gap-2">
                                        <div className="grid grid-cols-2 gap-2 flex-1">
                                            {activePlayerMon.activeMoves.map((move) => (
                                                <MoveButton 
                                                    key={move.id} 
                                                    move={move} 
                                                    onClick={() => handleMoveSelect(move)} 
                                                    disabled={move.currentPp === 0}
                                                    effectiveness={battleState.activeOpponentIds[0] ? getEffectiveness(move.type, battleState.opponentTeam.find(o => o.instanceId === battleState.activeOpponentIds[0])!.types) : 1}
                                                />
                                            ))}
                                        </div>
                                        
                                        <div className="h-10 flex gap-2 shrink-0">
                                            <button onClick={() => setBattleUiMode('main')} className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold rounded text-xs uppercase tracking-wider shadow border border-slate-600">
                                                ← Back
                                            </button>
                                            
                                            {activePlayerMon.canMegaEvo && !battleState.playerMegaUsed && isPlayerActionPhase ? (
                                                <button 
                                                    onClick={() => setSelectedMechanic(selectedMechanic === 'mega' ? null : 'mega')}
                                                    className={`flex-1 font-bold rounded text-xs uppercase tracking-wider shadow border transition-all
                                                        ${selectedMechanic === 'mega' 
                                                            ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white border-white animate-pulse' 
                                                            : 'bg-slate-800 text-purple-400 border-purple-900/50 hover:bg-slate-700'
                                                        }`}
                                                >
                                                    {selectedMechanic === 'mega' ? 'TRANSFORMING!' : 'TRANSFORM'}
                                                </button>
                                            ) : (
                                                <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded opacity-50" />
                                            )}
                                        </div>
                                    </div>
                                )}

                                {(battleUiMode === 'switch' || battleState.phase === 'force-switch') && (
                                    <div className="h-full bg-slate-800 rounded-lg p-2 overflow-y-auto relative custom-scrollbar flex flex-col">
                                         <div className="grid grid-cols-1 gap-2">
                                            {battleState.playerTeam.map(p => (
                                                <button 
                                                    key={p.instanceId} 
                                                    disabled={p.currentHp <= 0 || battleState.activePlayerIds.includes(p.instanceId)}
                                                    onClick={() => handleSwitchSelect(p.instanceId)}
                                                    className={`flex items-center p-2 rounded border ${p.currentHp <= 0 ? 'opacity-50 grayscale bg-slate-900 border-slate-800' : 'bg-slate-700 border-slate-600 hover:border-white'}`}
                                                >
                                                    <div className="w-8 h-8 bg-slate-600 rounded-full mr-3 overflow-hidden shrink-0">
                                                        <img src={p.spriteFront} className="w-full h-full object-cover" />
                                                    </div>
                                                    <div className="text-left flex-1 min-w-0">
                                                        <div className="font-bold text-sm text-white truncate">{p.name}</div>
                                                        <div className="text-xs text-slate-400">{p.currentHp}/{p.maxHp} HP</div>
                                                    </div>
                                                </button>
                                            ))}
                                         </div>
                                         {battleUiMode !== 'main' && battleState.phase !== 'force-switch' && (
                                             <button onClick={() => setBattleUiMode('main')} className="w-full bg-slate-600 text-white text-xs py-2 mt-2 rounded font-bold sticky bottom-0">CANCEL</button>
                                         )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                
                {battleState.phase === 'force-switch' && (
                    <div className="absolute inset-0 bg-slate-900/80 p-4 pointer-events-auto flex justify-center items-center z-50">
                        <div className="w-full max-w-lg bg-slate-900 border border-slate-700 p-4 rounded-xl shadow-2xl">
                            <h3 className="text-white text-center font-bold mb-4 animate-pulse">Choose a new fighter!</h3>
                            <div className="grid grid-cols-1 gap-2 max-h-[60vh] overflow-y-auto">
                                {battleState.playerTeam.map(p => {
                                    if (p.currentHp <= 0 || battleState.activePlayerIds.includes(p.instanceId)) return null;
                                    return (
                                        <button 
                                            key={p.instanceId} 
                                            onClick={() => handleSwitchSelect(p.instanceId)}
                                            className="flex items-center p-3 rounded bg-indigo-900 hover:bg-indigo-800 border border-indigo-500 text-white transition-all"
                                        >
                                            <img src={p.spriteFront} className="w-10 h-10 mr-3 bg-black/30 rounded-full object-contain" />
                                            <div className="text-left">
                                                <div className="font-bold">{p.name}</div>
                                                <div className="text-xs opacity-70">HP: {p.currentHp}/{p.maxHp}</div>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {battleState.phase === 'game-over' && (
                    <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center pointer-events-auto z-[100]">
                         <h1 className={`text-6xl font-black mb-4 ${battleState.winner === 'player' ? 'text-yellow-400' : 'text-red-600'}`}>
                             {battleState.winner === 'player' ? 'VICTORY' : 'DEFEAT'}
                         </h1>
                         <div className="flex gap-4">
                             <button onClick={() => setGameState('menu')} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded shadow-lg uppercase tracking-widest">
                                 Return to Menu
                             </button>
                             {roguelikeState.isActive && battleState.winner === 'player' && (
                                 <button onClick={() => { /* Next Floor Logic */ }} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded shadow-lg uppercase tracking-widest">
                                     Next Floor
                                 </button>
                             )}
                         </div>
                    </div>
                )}

            </div>
        </div>
      );
  }

  return null;
};

export default App;
