
import React, { useState } from 'react';
import { TYPE_COLORS } from '../constants';
import { GameFormat } from '../types';
import PokemonSprite from './PokemonSprite';
import { DataLoader } from '../services/dataLoader';

interface TeamBuilderProps {
  onStart: (teamIds: string[], items: Record<string, string>, moves: Record<string, string[]>) => void;
  onBack: () => void;
  format: GameFormat;
}

const TeamBuilder: React.FC<TeamBuilderProps> = ({ onStart, onBack, format }) => {
  const [team, setTeam] = useState<string[]>([]);
  const [heldItems, setHeldItems] = useState<Record<string, string>>({}); 
  const [customMoves, setCustomMoves] = useState<Record<string, string[]>>({});
  
  const [viewState, setViewState] = useState<{ mode: 'roster' | 'edit', pokemonId: string | null }>({ mode: 'roster', pokemonId: null });

  const maxTeamSize = 6; 
  const requiredSize = format === 'doubles' ? 4 : format === '6v6' ? 6 : format === '1v1' ? 1 : 3;
  
  const ALL_POKEMON = DataLoader.getAllPokemon();
  const ALL_ITEMS = DataLoader.getAllItems() || [];

  const addPokemon = (id: string) => {
    if (team.length < maxTeamSize && !team.includes(id)) {
        setTeam(prev => [...prev, id]);
        const p = ALL_POKEMON.find(pk => pk.id === id);
        if (p) setCustomMoves(prev => ({ ...prev, [id]: p.learnableMoves.slice(0, 4) }));
        setViewState({ mode: 'edit', pokemonId: id });
    }
  };

  const removePokemon = (id: string) => {
      setTeam(prev => prev.filter(x => x !== id));
      const nextItems = { ...heldItems }; delete nextItems[id]; setHeldItems(nextItems);
      const nextMoves = { ...customMoves }; delete nextMoves[id]; setCustomMoves(nextMoves);
      if (viewState.pokemonId === id) setViewState({ mode: 'roster', pokemonId: null });
  };

  const toggleMove = (pokeId: string, moveId: string) => {
      const current = customMoves[pokeId] || [];
      if (current.includes(moveId)) {
          if (current.length > 1) setCustomMoves(prev => ({ ...prev, [pokeId]: current.filter(m => m !== moveId) }));
      } else {
          if (current.length < 4) setCustomMoves(prev => ({ ...prev, [pokeId]: [...current, moveId] }));
      }
  };

  const editingPokemon = viewState.pokemonId ? ALL_POKEMON.find(p => p.id === viewState.pokemonId) : null;
  const isEditing = viewState.mode === 'edit' && editingPokemon;

  return (
    <div className="h-full w-full bg-slate-950 flex flex-col font-sans text-white relative overflow-hidden">
        
        {/* HEADER */}
        <div className="shrink-0 p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900 z-20 shadow-lg">
            <div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tighter">TEAM <span className="text-indigo-400">BUILDER</span></h2>
                <p className="text-xs text-slate-400 uppercase tracking-widest">{format} MODE • NEED {requiredSize}</p>
            </div>
            <div className="flex gap-4">
                <button onClick={onBack} className="text-slate-400 hover:text-white font-bold text-sm px-2">EXIT</button>
                <button 
                    disabled={team.length < requiredSize}
                    onClick={() => onStart(team, heldItems, customMoves)}
                    className={`px-4 md:px-6 py-2 rounded-lg font-bold tracking-wider shadow-lg transition-all ${team.length >= requiredSize ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-slate-800 text-slate-600'}`}
                >
                    BATTLE
                </button>
            </div>
        </div>

        {/* CONTENT CONTAINER */}
        <div className="flex-1 flex overflow-hidden relative">
            
            {/* COLUMN 1: ROSTER & PICKER */}
            <div className={`flex-col border-r border-slate-800 bg-slate-900/50 z-10 transition-all duration-300 
                ${isEditing ? 'hidden md:flex md:w-80' : 'flex w-full md:w-80'}
            `}>
                 {/* Roster List */}
                 <div className="p-2 space-y-2 overflow-y-auto max-h-[40%] md:max-h-[50%] border-b border-slate-800 bg-slate-900 shrink-0">
                    <div className="text-xs font-bold text-slate-500 mb-1 px-2 sticky top-0 bg-slate-900 py-1 z-10">ROSTER ({team.length}/{maxTeamSize})</div>
                    {team.map(id => {
                        const p = ALL_POKEMON.find(pk => pk.id === id)!;
                        return (
                            <div key={id} onClick={() => setViewState({ mode: 'edit', pokemonId: id })}
                                 className={`flex items-center p-2 rounded cursor-pointer border transition-all ${viewState.pokemonId === id ? 'bg-indigo-900/40 border-indigo-500' : 'bg-slate-800 border-transparent hover:bg-slate-700'}`}>
                                <PokemonSprite src={p.spriteFront} alt={p.name} types={p.types} className="w-12 h-12 mr-3" />
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-sm truncate">{p.name}</div>
                                    <div className="text-[10px] text-slate-400 truncate">{heldItems[id] ? DataLoader.getItem(heldItems[id])?.name : 'No Item'}</div>
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); removePokemon(id); }} className="text-slate-500 hover:text-red-400 px-3 py-2 text-lg font-bold">✕</button>
                            </div>
                        )
                    })}
                    {team.length < maxTeamSize && <div className="text-center py-4 text-slate-600 text-xs italic">Select Pokemon below to add</div>}
                 </div>
                 
                 {/* Pokemon Picker */}
                 <div className="flex-1 overflow-y-auto p-2 bg-slate-950">
                     <div className="text-xs font-bold text-slate-500 mb-2 px-2 sticky top-0 bg-slate-950 py-1 z-10">ALL POKEMON</div>
                     <div className="grid grid-cols-3 gap-2 pb-10">
                         {ALL_POKEMON.map(p => (
                             <button key={p.id} onClick={() => addPokemon(p.id)} disabled={team.includes(p.id)}
                                className={`flex flex-col items-center p-2 rounded border border-slate-800 transition-all ${team.includes(p.id) ? 'opacity-30 grayscale' : 'hover:bg-slate-800 hover:border-slate-600 active:scale-95'}`}>
                                 <PokemonSprite src={p.spriteFront} alt={p.name} types={p.types} className="w-12 h-12" />
                                 <span className="text-[10px] font-bold mt-1 truncate w-full text-center">{p.name}</span>
                             </button>
                         ))}
                     </div>
                 </div>
            </div>

            {/* COLUMN 2 & 3: EDITOR */}
            {/* Unified Container for Mobile Scrolling */}
            <div className={`flex-1 bg-slate-950 transition-all duration-300 
                ${isEditing ? 'block w-full overflow-y-auto' : 'hidden md:block md:overflow-hidden'}
            `}>
                 {editingPokemon ? (
                    <div className="flex flex-col md:flex-row h-full">
                        
                        {/* Mobile Back Button */}
                        <div className="md:hidden p-2 bg-slate-900 border-b border-slate-800 flex items-center shrink-0 sticky top-0 z-50">
                            <button onClick={() => setViewState({ mode: 'roster', pokemonId: null })} className="flex items-center text-indigo-400 font-bold text-sm">
                                <span className="text-lg mr-1">‹</span> BACK TO ROSTER
                            </button>
                        </div>

                        {/* Config Pane (Stats + Items) */}
                        <div className="w-full md:w-1/2 p-4 md:p-6 border-r border-slate-800 shrink-0 md:overflow-y-auto">
                            <div className="flex items-center gap-4 mb-6">
                                <PokemonSprite src={editingPokemon.spriteFront} alt={editingPokemon.name} types={editingPokemon.types} className="w-20 h-20 md:w-32 md:h-32" />
                                <div>
                                    <h1 className="text-2xl md:text-3xl font-bold">{editingPokemon.name}</h1>
                                    <div className="flex gap-2 mt-2">
                                        {editingPokemon.types.map(t => (
                                            <span key={t} className="px-3 py-1 rounded text-xs font-bold uppercase text-white shadow-sm" style={{ backgroundColor: TYPE_COLORS[t] }}>{t}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-900 p-4 rounded-xl mb-6 shadow-inner">
                                 <h3 className="text-sm font-bold text-slate-400 mb-3">BASE STATS</h3>
                                 {Object.entries(editingPokemon.stats).map(([key, val]) => (
                                     <div key={key} className="flex items-center text-xs mb-2">
                                         <span className="w-8 font-mono text-slate-500 uppercase">{key}</span>
                                         <div className="flex-1 h-2 bg-slate-800 rounded-full mx-3 overflow-hidden">
                                             <div className="h-full bg-indigo-500" style={{ width: `${val/255*100}%` }}></div>
                                         </div>
                                         <span className="w-8 font-bold text-right">{val}</span>
                                     </div>
                                 ))}
                            </div>

                            <div className="mb-2">
                                <h3 className="text-sm font-bold text-slate-400 mb-3">HELD ITEM</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {ALL_ITEMS.map(item => {
                                        let itemColor = 'text-indigo-300';
                                        if(item.effectType === 'z_crystal') itemColor = 'text-yellow-400';
                                        if(item.effectType === 'mega_stone') itemColor = 'text-pink-400';
                                        if(item.effectType.startsWith('heal')) itemColor = 'text-green-400';

                                        return (
                                          <button key={item.id} 
                                              onClick={() => setHeldItems(prev => ({ ...prev, [editingPokemon.id]: item.id }))}
                                              className={`p-2 rounded text-left border transition-all active:scale-95 flex flex-col h-full justify-between ${heldItems[editingPokemon.id] === item.id ? 'bg-slate-800 border-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.2)]' : 'bg-slate-900/50 border-slate-800 hover:border-slate-600'}`}>
                                              <div className={`font-bold text-[11px] mb-1 ${itemColor}`}>{item.name}</div>
                                              <div className="text-[9px] text-slate-500 leading-tight">{item.description}</div>
                                          </button>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Move Selection Pane */}
                        <div className="w-full md:w-1/2 p-4 md:p-6 bg-slate-900/20 md:overflow-y-auto border-t md:border-t-0 border-slate-800">
                             <h3 className="text-sm font-bold text-slate-400 mb-3 sticky top-0 bg-slate-950 py-2 z-10 flex justify-between">
                                <span>MOVES</span>
                                <span className={customMoves[editingPokemon.id]?.length === 4 ? "text-green-500" : "text-slate-500"}>
                                    {customMoves[editingPokemon.id]?.length || 0}/4
                                </span>
                             </h3>
                             <div className="space-y-2 pb-10">
                                 {editingPokemon.learnableMoves.map(moveId => {
                                     const move = DataLoader.getMove(moveId);
                                     if (!move) return null;
                                     
                                     const isSelected = (customMoves[editingPokemon.id] || []).includes(moveId);
                                     const isStab = editingPokemon.types.includes(move.type);

                                     return (
                                         <button key={moveId} 
                                            onClick={() => toggleMove(editingPokemon.id, moveId)}
                                            className={`w-full flex items-center p-3 rounded-lg border transition-all active:scale-[0.98] group
                                                ${isSelected ? 'bg-slate-800 border-indigo-500 shadow-md' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'}
                                            `}>
                                             
                                             {/* Type Icon */}
                                             <div className="w-12 flex flex-col items-center mr-3 shrink-0">
                                                <div className="w-full text-[10px] font-bold uppercase p-1 rounded text-center text-white/90 shadow-sm mb-1" style={{ backgroundColor: TYPE_COLORS[move.type] }}>
                                                    {move.type}
                                                </div>
                                                <div className="text-[9px] font-mono opacity-60">{move.category.substring(0,4).toUpperCase()}</div>
                                             </div>

                                             <div className="flex-1 min-w-0 text-left">
                                                 <div className="font-bold text-sm truncate flex items-center">
                                                     {move.name}
                                                     {isStab && <span className="ml-2 text-[9px] bg-slate-700 text-slate-300 px-1 rounded">STAB</span>}
                                                 </div>
                                                 <div className="text-[10px] opacity-60 truncate">{move.description}</div>
                                             </div>

                                             <div className="flex flex-col items-end w-16 shrink-0 font-mono text-xs border-l border-white/5 pl-2 ml-2">
                                                 <div className={move.power > 90 ? 'text-red-400' : 'text-slate-300'}>
                                                    {move.category === 'status' ? '--' : `P:${move.power}`}
                                                 </div>
                                                 <div className="text-slate-500">
                                                    {move.accuracy === 100 ? 'AC:--' : `A:${move.accuracy}`}
                                                 </div>
                                             </div>
                                         </button>
                                     )
                                 })}
                             </div>
                        </div>
                    </div>
                 ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-600 italic p-4 text-center h-full">
                        <div className="md:block hidden">Select a Pokemon from the roster to edit its stats and moves.</div>
                        <div className="md:hidden">Add a Pokemon to start.</div>
                    </div>
                 )}
            </div>
        </div>
    </div>
  );
};

export default TeamBuilder;
