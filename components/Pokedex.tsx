
import React, { useState, useMemo } from 'react';
import { DataLoader } from '../services/dataLoader';
import { TYPE_COLORS } from '../constants';
import PokemonSprite from './PokemonSprite';
import { Move, Ability, Item, Pokemon } from '../types';

interface PokedexProps {
  onBack: () => void;
}

type Tab = 'pokemon' | 'moves' | 'abilities' | 'items';
type ModalContent = 
  | { type: 'pokemon'; data: Pokemon }
  | { type: 'move'; data: Move }
  | { type: 'ability'; data: Ability }
  | { type: 'item'; data: Item };

const MECHANICS_EXPLANATIONS: Record<string, string> = {
    'guts': "If the character has a status condition, Attack is increased by 50%.",
    'huge-power': "Doubles the character's actual Attack stat.",
    'pure-power': "Doubles the character's Attack stat in battle.",
    'levitate': "Grants full immunity to Ground-type moves and Spikes.",
    'pressure': "When the foe targets this character, their move consumes 2 PP.",
    'sturdy': "Prevents being knocked out from full HP in one hit.",
    'inner-focus': "Prevents flinching.",
    'static': "30% chance to Paralyze the attacker when hit by contact.",
    'flame-body': "30% chance to Burn the attacker when hit by contact.",
    'chlorophyll': "Doubles Speed stat in harsh sunlight.",
    'swift-swim': "Doubles Speed stat in rain.",
    'flash-fire': "Grants immunity to Fire-type moves. Boosts own Fire moves if hit.",
    'serene-grace': "Doubles the chance of a move's secondary effect occurring.",
    'speed-boost': "Speed increases by one stage (+50%) at the end of every turn.",
    'sheer-force': "Moves with secondary effects lose the effect but gain 30% power.",
    'no-guard': "All moves used by or against this character will not miss.",
    'iron-fist': "Punching moves deal 20% more damage.",
    'strong-jaw': "Biting moves deal 50% more damage.",
    'tough-claws': "Contact moves deal 30% more damage.",
    'parental-bond': "Moves hit twice. The second hit deals 25% damage.",
    'libero': "Changes the character's type to the type of the move it's about to use.",
    'transistor': "Increases the power of Electric-type moves by 50%.",
    'regenerator': "Restores 1/3 of max HP when switching out.",
    'king-of-hell': "Physical moves deal massive damage but drain life.",
    'three-sword-style': "Physical moves have a chance to hit twice.",
    'exoskeleton': "Germa Science repairs the body, healing HP and curing status every turn.",
    'soul-pocus': "Heals when opponent stats drop.",
    'op-op-fruit': "Creates a Room where moves never miss.",
    'rumble-ball': "Enables form changes based on the move selected.",
    'oni-endurance': "Caps damage taken per hit.",
    'magnetism': "Lowers accuracy of contact attackers.",
    'flame-emperor': "Summons Sun. Burned foes take more damage.",
    'diable-jambe': "Fire moves boost Speed. Physical moves may burn.",
    'magma-logia': "Contact burns the attacker. Immune to Fire.",
    'ice-logia': "Hail heals HP. Immune to Ice.",
    'weather-sorcery': "Moves always hit if Weather is active.",
    'cyborg-body': "Immune to Poison and Burn status conditions.",
    'sniper-king': "Critical hits deal massive damage (2.5x).",
    'fish-man-karate': "Water moves hit through immunities and deal 1.3x damage."
};

const Pokedex: React.FC<PokedexProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<Tab>('pokemon');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Navigation Stack for Modals
  const [history, setHistory] = useState<ModalContent[]>([]);
  const currentView = history.length > 0 ? history[history.length - 1] : null;

  const [pokemonSubTab, setPokemonSubTab] = useState<'stats' | 'moves' | 'evolutions'>('stats');

  const allPokemon = DataLoader.getAllPokemon();
  const allMoves = DataLoader.getAllMoves();
  const allAbilities = DataLoader.getAllAbilities();
  const allItems = DataLoader.getAllItems();

  const filteredData = useMemo(() => {
    const lowerQuery = searchQuery.toLowerCase();
    const LIMIT = 100;
    
    switch (activeTab) {
      case 'pokemon':
        return allPokemon.filter(p => {
             return p.name.toLowerCase().includes(lowerQuery) || p.types.some(t => t.toLowerCase().includes(lowerQuery))
        }).slice(0, LIMIT);

      case 'moves':
        return allMoves.filter(m => 
          m.name.toLowerCase().includes(lowerQuery) ||
          m.type.toLowerCase().includes(lowerQuery)
        ).slice(0, LIMIT);

      case 'abilities':
        return allAbilities.filter(a => 
          a.name.toLowerCase().includes(lowerQuery)
        ).slice(0, LIMIT);

      case 'items':
        return allItems.filter(i => 
          i.name.toLowerCase().includes(lowerQuery)
        ).slice(0, LIMIT);

      default:
        return [];
    }
  }, [activeTab, searchQuery, allPokemon]);

  // Open fresh from list
  const openEntry = (type: ModalContent['type'], data: any) => {
    setHistory([{ type, data } as ModalContent]);
    setPokemonSubTab('stats');
  };

  // Drill down from within a view
  const drillDown = (type: ModalContent['type'], data: any) => {
    setHistory(prev => [...prev, { type, data } as ModalContent]);
  };

  const closeAll = () => setHistory([]);
  const goBackStep = () => setHistory(prev => prev.slice(0, -1));

  const getAbilityById = (id: string) => {
      return DataLoader.getAbility(id) || { id, name: id, description: 'No description available.' };
  };

  const getMechanicsText = (id: string) => {
      return MECHANICS_EXPLANATIONS[id] || null;
  };

  // --- EVOLUTION LOGIC ---
  const getEvolutions = (pokemon: Pokemon) => {
      if (pokemon.evolvesTo) {
          return pokemon.evolvesTo.map(evo => {
              const p = allPokemon.find(p => p.id === evo.id);
              return { ...p, level: evo.level, req: evo.requirement };
          }).filter(Boolean);
      }
      return [];
  };

  // --- RENDER LISTS ---
  const renderPokemonList = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-2 animate-fade-in-up">
      {filteredData.map((item: any) => (
        <button 
            key={item.id} 
            onClick={() => openEntry('pokemon', item)}
            className="bg-slate-800 rounded p-2 flex flex-col items-center border border-slate-700 hover:border-indigo-500 transition-all active:scale-95"
        >
          <PokemonSprite src={item.spriteFront} alt={item.name} types={item.types} className="w-12 h-12" />
          <div className="font-bold text-white mt-1 text-xs text-center truncate w-full">{item.name}</div>
          <div className="flex gap-1 mt-1">
            {item.types.map((t: any) => (
              <span key={t} className="text-[8px] px-1.5 py-0.5 rounded uppercase font-bold text-white shadow-sm" style={{ backgroundColor: TYPE_COLORS[t] }}>
                {t}
              </span>
            ))}
          </div>
        </button>
      ))}
    </div>
  );

  const renderMovesList = () => (
    <div className="flex flex-col gap-2 p-2 animate-fade-in-up">
      {filteredData.map((item: any) => (
        <button key={item.id} onClick={() => openEntry('move', item)} className="bg-slate-800 rounded p-2 border border-slate-700 flex justify-between items-center hover:bg-slate-700 transition-all text-left">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase px-2 py-1 rounded w-12 text-center shrink-0 text-white" style={{ backgroundColor: TYPE_COLORS[item.type] }}>
              {item.type.substring(0,3)}
            </span>
            <span className="font-bold text-white text-sm truncate">{item.name}</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400">
             PWR {item.power || '-'} / ACC {item.accuracy || '-'}
          </div>
        </button>
      ))}
    </div>
  );

  const renderAbilitiesList = () => (
    <div className="flex flex-col gap-2 p-2 animate-fade-in-up">
      {filteredData.map((item: any) => (
        <button key={item.id} onClick={() => openEntry('ability', item)} className="bg-slate-800 rounded p-2 border border-slate-700 hover:bg-slate-700 text-left transition-all">
          <div className="font-bold text-indigo-300 text-sm">{item.name}</div>
          <div className="text-[10px] text-slate-400 truncate">{item.description}</div>
        </button>
      ))}
    </div>
  );

  const renderItemsList = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2 animate-fade-in-up">
      {filteredData.map((item: any) => (
        <button key={item.id} onClick={() => openEntry('item', item)} className="bg-slate-800 rounded p-2 border border-slate-700 flex flex-col h-full hover:bg-slate-700 text-left transition-all">
          <div className="flex justify-between items-start mb-1">
            <span className="font-bold text-white text-sm">{item.name}</span>
          </div>
          <div className="text-[10px] text-slate-400 leading-snug line-clamp-2">{item.description}</div>
        </button>
      ))}
    </div>
  );

  // --- MODAL RENDERING ---
  const renderModal = () => {
      if (!currentView) return null;

      return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-fade-in" onClick={closeAll}>
              <div className="bg-slate-900 w-full max-w-md max-h-[85vh] rounded-xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col animate-zoom-in" onClick={e => e.stopPropagation()}>
                  
                  <div className="p-3 border-b border-slate-800 flex justify-between items-center bg-slate-950 shrink-0">
                      <div className="flex items-center gap-2">
                          {history.length > 1 && (
                              <button onClick={goBackStep} className="text-slate-400 hover:text-white px-2 font-bold text-sm bg-slate-800 rounded border border-slate-700">
                                  ‹ BACK
                              </button>
                          )}
                          <h3 className="text-lg font-bold text-white uppercase tracking-wider">{currentView.type} DETAILS</h3>
                      </div>
                      <button onClick={closeAll} className="text-slate-400 hover:text-white text-2xl font-bold px-2">×</button>
                  </div>

                  {currentView.type === 'pokemon' && (
                      <div className="flex border-b border-slate-800 bg-slate-800/50 shrink-0">
                          <button onClick={() => setPokemonSubTab('stats')} className={`flex-1 py-2 text-xs font-bold uppercase ${pokemonSubTab === 'stats' ? 'text-white border-b-2 border-indigo-500' : 'text-slate-500'}`}>Stats</button>
                          <button onClick={() => setPokemonSubTab('moves')} className={`flex-1 py-2 text-xs font-bold uppercase ${pokemonSubTab === 'moves' ? 'text-white border-b-2 border-indigo-500' : 'text-slate-500'}`}>Moves</button>
                          <button onClick={() => setPokemonSubTab('evolutions')} className={`flex-1 py-2 text-xs font-bold uppercase ${pokemonSubTab === 'evolutions' ? 'text-white border-b-2 border-indigo-500' : 'text-slate-500'}`}>Forms</button>
                      </div>
                  )}

                  <div className="overflow-y-auto p-4 space-y-4 custom-scrollbar">
                      {currentView.type === 'pokemon' && (
                          <>
                            <div className="flex items-center gap-4">
                                <PokemonSprite src={currentView.data.spriteFront} alt={currentView.data.name} types={currentView.data.types} className="w-24 h-24" />
                                <div>
                                    <h2 className="text-2xl font-black text-white">{currentView.data.name}</h2>
                                    <div className="flex gap-2 mt-1">
                                        {currentView.data.types.map(t => (
                                            <span key={t} className="px-2 py-0.5 rounded text-xs font-bold uppercase text-white shadow-sm" style={{ backgroundColor: TYPE_COLORS[t] }}>{t}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {pokemonSubTab === 'stats' && (
                                <>
                                    <div className="space-y-1">
                                        {Object.entries(currentView.data.stats).map(([stat, value]) => {
                                            const val = value as number;
                                            const barColor = val >= 100 ? 'bg-teal-400' : val >= 70 ? 'bg-green-500' : 'bg-yellow-500';
                                            return (
                                            <div key={stat} className="flex items-center text-[10px]">
                                                <span className="w-8 font-mono text-slate-500 uppercase font-bold">{stat}</span>
                                                <div className="flex-1 h-1.5 bg-slate-800 rounded-full mx-2 overflow-hidden">
                                                    <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, val/150*100)}%` }}></div>
                                                </div>
                                                <span className="w-6 font-bold text-right text-white">{val}</span>
                                            </div>
                                        )})}
                                        <div className="flex justify-between text-xs text-slate-400 mt-1 px-1">
                                            <span>BST</span>
                                            <span className="font-bold text-white">{(Object.values(currentView.data.stats) as number[]).reduce((a: number, b: number) => a + b, 0)}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="bg-slate-800 p-2 rounded border border-slate-700">
                                        <div className="text-[10px] text-slate-500 uppercase font-bold">Ability</div>
                                        <div className="font-bold text-indigo-300 text-sm">{getAbilityById(currentView.data.ability).name}</div>
                                        <div className="text-[10px] text-slate-400 mt-1">{getAbilityById(currentView.data.ability).description}</div>
                                    </div>
                                </>
                            )}

                            {pokemonSubTab === 'moves' && (
                                <div className="grid grid-cols-2 gap-2">
                                    {currentView.data.learnableMoves.map(mid => {
                                        const m = allMoves.find(mx => mx.id === mid);
                                        if(!m) return null;
                                        return (
                                            <button key={mid} onClick={() => drillDown('move', m)} className="text-left text-[10px] bg-slate-800 border border-slate-600 rounded p-2 hover:bg-slate-700 flex justify-between items-center transition-colors">
                                                <span className="font-bold">{m.name}</span>
                                                <span className="text-[9px] uppercase px-1 rounded text-white" style={{backgroundColor: TYPE_COLORS[m.type]}}>{m.type.slice(0,3)}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                            )}

                            {pokemonSubTab === 'evolutions' && (
                                <div className="space-y-4">
                                    <div className="text-xs text-slate-400 uppercase font-bold">Battle Forms</div>
                                    {getEvolutions(currentView.data).length > 0 ? (
                                        <div className="space-y-2">
                                            {getEvolutions(currentView.data).map((evo: any) => (
                                                <div key={evo.id} className="flex items-center gap-3 bg-slate-800 p-2 rounded border border-slate-700">
                                                    <div className="text-2xl">⚡</div>
                                                    <div onClick={() => drillDown('pokemon', evo)} className="cursor-pointer flex items-center gap-3 flex-1 hover:bg-slate-700 p-1 rounded transition-colors">
                                                        <PokemonSprite src={evo.spriteFront} alt={evo.name} types={evo.types} className="w-10 h-10" />
                                                        <div>
                                                            <div className="font-bold text-sm">{evo.name}</div>
                                                            <div className="text-[10px] text-slate-400">
                                                                {evo.req ? evo.req : `Level ${evo.level}`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-xs text-slate-500 italic">No special forms available.</div>
                                    )}
                                </div>
                            )}
                          </>
                      )}

                      {currentView.type === 'move' && (
                          <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                  <h2 className="text-xl font-black text-white">{currentView.data.name}</h2>
                                  <span className="px-2 py-1 rounded text-xs font-bold uppercase text-white" style={{ backgroundColor: TYPE_COLORS[currentView.data.type] }}>
                                      {currentView.data.type}
                                  </span>
                              </div>

                              <div className="grid grid-cols-3 gap-2 bg-slate-800 p-3 rounded border border-slate-700 text-center text-xs">
                                  <div>
                                      <div className="text-slate-500 uppercase font-bold mb-1">Cat</div>
                                      <div className="capitalize text-white">{currentView.data.category}</div>
                                  </div>
                                  <div>
                                      <div className="text-slate-500 uppercase font-bold mb-1">Power</div>
                                      <div className="font-black text-white text-sm">{currentView.data.power || '--'}</div>
                                  </div>
                                  <div>
                                      <div className="text-slate-500 uppercase font-bold mb-1">Acc</div>
                                      <div className="font-black text-white text-sm">{currentView.data.accuracy || '--'}%</div>
                                  </div>
                              </div>

                              <div className="text-sm text-slate-300 bg-slate-800 p-3 rounded border-l-4 border-indigo-500">
                                  {currentView.data.description}
                              </div>

                              {/* Battle Mechanics Details */}
                               {currentView.data.effects && (
                                  <div className="text-xs text-slate-400 bg-slate-900/50 p-2 rounded">
                                      {currentView.data.priority && (currentView.data.priority as number) !== 0 && <div>Priority: <span className={(currentView.data.priority as number) > 0 ? 'text-green-400' : 'text-red-400'}>{(currentView.data.priority as number) > 0 ? '+' : ''}{currentView.data.priority}</span></div>}
                                      {currentView.data.effects.chance && <div>Effect Chance: {currentView.data.effects.chance}%</div>}
                                      {currentView.data.effects.flinch && <div>Effect: Flinch</div>}
                                      {currentView.data.effects.drain && <div>Drain: {currentView.data.effects.drain}%</div>}
                                      {currentView.data.effects.statChange && Object.entries(currentView.data.effects.statChange).map(([k,v]) => (
                                          <div key={k}>Stat: {k.toUpperCase()} {v && (v as number) > 0 ? '+' : ''}{v}</div>
                                      ))}
                                  </div>
                               )}
                          </div>
                      )}

                      {(currentView.type === 'ability' || currentView.type === 'item') && (
                          <div className="space-y-4 text-center">
                              <h2 className="text-2xl font-black text-white">{currentView.data.name}</h2>
                              <div className="text-sm text-slate-300 bg-slate-800 p-4 rounded border border-slate-700">
                                  {(currentView.data as any).description}
                              </div>
                              {currentView.type === 'ability' && getMechanicsText(currentView.data.id) && (
                                  <div className="text-left bg-slate-800 p-3 rounded border-l-4 border-yellow-500 text-xs text-slate-400">
                                      <strong className="text-yellow-500 block mb-1">Competitive Note:</strong>
                                      {getMechanicsText(currentView.data.id)}
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="h-full w-full bg-slate-950 flex flex-col font-sans text-white relative">
        {/* HEADER */}
        <div className="shrink-0 p-3 border-b border-slate-800 flex justify-between items-center bg-slate-900 z-20 shadow-sm">
            <h2 className="text-lg font-bold tracking-tighter flex items-center gap-2">
                <span className="text-red-500 text-2xl">●</span> BOUNTY DEX
            </h2>
            <button onClick={onBack} className="text-slate-400 hover:text-white font-bold text-xs bg-slate-800 px-3 py-1 rounded border border-slate-700">BACK</button>
        </div>

        {/* CONTROLS */}
        <div className="bg-slate-900 p-3 border-b border-slate-800 sticky top-0 z-10 space-y-3">
            {/* TABS */}
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                {(['pokemon', 'moves', 'abilities', 'items'] as const).map(tab => (
                    <button 
                        key={tab}
                        onClick={() => { setActiveTab(tab); setSearchQuery(''); }}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap ${activeTab === tab 
                            ? 'bg-indigo-600 text-white' 
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                    >
                        {tab === 'pokemon' ? 'PIRATES' : tab}
                    </button>
                ))}
            </div>
            
            {/* SEARCH */}
            <input 
                type="text" 
                placeholder={`Search ${activeTab === 'pokemon' ? 'characters' : activeTab}...`} 
                className="w-full bg-slate-950 border border-slate-700 rounded py-1.5 px-3 text-xs focus:outline-none focus:border-indigo-500 text-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-y-auto bg-slate-950">
            {filteredData.length === 0 && (
                <div className="flex flex-col items-center justify-center h-64 text-slate-500 text-xs italic">
                    No results found
                </div>
            )}
            {activeTab === 'pokemon' && renderPokemonList()}
            {activeTab === 'moves' && renderMovesList()}
            {activeTab === 'abilities' && renderAbilitiesList()}
            {activeTab === 'items' && renderItemsList()}
        </div>

        {/* MODAL */}
        {renderModal()}
    </div>
  );
};

export default Pokedex;
