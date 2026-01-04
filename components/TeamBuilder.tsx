
import React, { useState, useMemo } from 'react';
import { TYPE_COLORS } from '../constants';
import { GameFormat, GameMode } from '../types';
import PokemonSprite from './PokemonSprite';
import { DataLoader } from '../services/dataLoader';
import { SoundEngine } from '../services/soundEngine';

interface TeamBuilderProps {
  onStart: (teamIds: string[], items: Record<string, string>, moves: Record<string, string[]>, mode: GameMode) => void;
  onBack: () => void;
  format: GameFormat;
  spriteMode?: '3d' | '2d';
}

type EditorTab = 'stats' | 'items' | 'moves';

const TeamBuilder: React.FC<TeamBuilderProps> = ({ onStart, onBack, format: initialFormat, spriteMode = '3d' }) => {
  const [team, setTeam] = useState<string[]>([]);
  const [heldItems, setHeldItems] = useState<Record<string, string>>({}); 
  const [customMoves, setCustomMoves] = useState<Record<string, string[]>>({});
  const [itemSearch, setItemSearch] = useState('');
  const [pokeSearch, setPokeSearch] = useState('');
  
  const [selectedFormat, setSelectedFormat] = useState<GameFormat>('1v1');
  const [showPresets, setShowPresets] = useState(false);
  const [isTraining, setIsTraining] = useState(false);

  const [viewState, setViewState] = useState<{ mode: 'roster' | 'edit', pokemonId: string | null }>({ mode: 'roster', pokemonId: null });
  const [editorTab, setEditorTab] = useState<EditorTab>('stats');

  const maxTeamSize = 6;
  
  const requiredSize = useMemo(() => {
    switch(selectedFormat) {
        case '1v1': return 1;
        case 'singles': return 3;
        case 'doubles': return 4;
        case '6v6': return 6;
        default: return 3;
    }
  }, [selectedFormat]);
  
  const ALL_POKEMON = DataLoader.getAllPokemon() || [];
  const ALL_ITEMS = DataLoader.getAllItems() || [];

  const filteredItems = useMemo(() => {
    const lowerSearch = itemSearch.toLowerCase();
    let pool = ALL_ITEMS;
    return pool.filter(item => 
        (item.name || '').toLowerCase().includes(lowerSearch) || 
        (item.description || '').toLowerCase().includes(lowerSearch)
    ).slice(0, 50);
  }, [ALL_ITEMS, itemSearch]);

  const filteredPokemon = useMemo(() => {
    const lowerSearch = pokeSearch.toLowerCase();
    let pool = ALL_POKEMON;
    
    pool = pool.filter(p => 
        p.id && 
        !p.id.includes('-gear-') && 
        !p.id.endsWith('-mega') &&
        !p.id.endsWith('-boundman') &&
        !p.id.endsWith('-snakeman') &&
        !p.id.endsWith('-hybrid') && 
        !p.id.endsWith('-beast') &&  
        !p.id.includes('king-of-hell') &&
        !p.id.includes('germa') && 
        p.id !== 'kaido-mega'
    );

    if (!lowerSearch) return pool.slice(0, 50);
    return pool.filter(p => 
        (p.name && p.name.toLowerCase().includes(lowerSearch)) ||
        (p.types && p.types.some(t => t.toLowerCase().includes(lowerSearch)))
    ).slice(0, 50);
  }, [ALL_POKEMON, pokeSearch]);

  const addPokemon = (id: string) => {
    if (team.length < maxTeamSize && !team.includes(id)) {
        SoundEngine.playUi('confirm');
        setTeam(prev => [...prev, id]);
        const p = ALL_POKEMON.find(pk => pk.id === id);
        if (p) setCustomMoves(prev => ({ ...prev, [id]: p.learnableMoves.slice(0, 4) }));
        setViewState({ mode: 'edit', pokemonId: id });
        setEditorTab('stats'); 
    } else {
        SoundEngine.playUi('click'); // Error sound ideally
    }
  };

  const removePokemon = (id: string) => {
      SoundEngine.playUi('back');
      setTeam(prev => prev.filter(x => x !== id));
      const nextItems = { ...heldItems }; delete nextItems[id]; setHeldItems(nextItems);
      const nextMoves = { ...customMoves }; delete nextMoves[id]; setCustomMoves(nextMoves);
      if (viewState.pokemonId === id) setViewState({ mode: 'roster', pokemonId: null });
  };

  const toggleMove = (pokeId: string, moveId: string) => {
      SoundEngine.playUi('click');
      const current = customMoves[pokeId] || [];
      if (current.includes(moveId)) {
          if (current.length > 1) setCustomMoves(prev => ({ ...prev, [pokeId]: current.filter(m => m !== moveId) }));
      } else {
          if (current.length < 4) setCustomMoves(prev => ({ ...prev, [pokeId]: [...current, moveId] }));
      }
  };

  const loadPreset = (presetName: string) => {
      SoundEngine.playUi('confirm');
      let newTeamIds: string[] = [];
      
      if (presetName === 'Straw Hats') {
          newTeamIds = ['luffy-base', 'zoro-ts', 'sanji-ts', 'chopper-ts', 'robin-ts', 'brook-ts'];
      } else if (presetName === 'Emperors') {
          newTeamIds = ['kaido', 'big-mom', 'shanks', 'luffy-base'];
      } else if (presetName === 'Supernovas') {
          newTeamIds = ['law', 'luffy-base', 'zoro-ts', 'kid'];
      }

      const validIds = newTeamIds.filter(id => ALL_POKEMON.some(p => p.id === id));
      
      setTeam(validIds);
      setHeldItems({});
      const moves: Record<string, string[]> = {};
      validIds.forEach(id => {
           const p = ALL_POKEMON.find(pk => pk.id === id);
           if (p) moves[id] = p.learnableMoves.slice(0, 4);
      });
      setCustomMoves(moves);
      setShowPresets(false);
  };

  const editingPokemon = viewState.pokemonId ? ALL_POKEMON.find(p => p.id === viewState.pokemonId) : null;
  const isEditing = viewState.mode === 'edit' && editingPokemon;

  const startGame = () => {
      SoundEngine.playUi('start');
      const finalTeam = team.slice(0, selectedFormat === '6v6' ? 6 : requiredSize);
      onStart(finalTeam, heldItems, customMoves, isTraining ? 'training' : 'standard');
  };

  const goBack = () => {
      SoundEngine.playUi('back');
      if (isEditing) {
          setViewState({ mode: 'roster', pokemonId: null });
      } else {
          onBack();
      }
  };

  return (
    <div className="h-full w-full bg-slate-900 flex flex-col font-sans text-white relative overflow-hidden">
        {/* HEADER */}
        <div className="shrink-0 p-3 bg-slate-800 border-b border-slate-700 flex justify-between items-center z-50 shadow-md">
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                    {isEditing && (
                        <button onClick={goBack} className="md:hidden text-slate-400 hover:text-white mr-2">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                        </button>
                    )}
                    <h2 className="text-lg font-bold tracking-tight text-slate-200">
                        {isEditing ? 'EDIT CREW MEMBER' : 'TEAM BUILDER'}
                    </h2>
                </div>
            </div>
            <div className="flex gap-2">
                {!isEditing && (
                    <>
                        <button onClick={goBack} className="text-slate-400 hover:text-white font-bold text-xs px-3 py-1.5 bg-slate-700 rounded transition-colors">EXIT</button>
                        <button 
                            disabled={team.length < requiredSize}
                            onClick={startGame}
                            className={`px-4 py-1.5 rounded font-bold text-xs tracking-wider shadow-lg transition-all ${team.length >= requiredSize ? (isTraining ? 'bg-green-600 hover:bg-green-500' : 'bg-indigo-600 hover:bg-indigo-500') + ' text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
                        >
                            {isTraining ? 'TRAIN' : 'BATTLE'}
                        </button>
                    </>
                )}
            </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 flex overflow-hidden relative">
            
            {/* COLUMN 1: ROSTER & PICKER */}
            <div className={`flex-col bg-slate-900 w-full md:w-96 shrink-0 transition-transform duration-300 absolute inset-0 md:relative md:transform-none z-10 
                ${isEditing ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}
            `}>
                 {/* FORMAT SELECTOR */}
                 <div className="p-3 border-b border-slate-700 bg-slate-800/50 flex gap-2 overflow-x-auto no-scrollbar">
                    <select 
                        value={selectedFormat} 
                        onChange={(e) => { SoundEngine.playUi('click'); setSelectedFormat(e.target.value as GameFormat); }}
                        className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs font-bold uppercase focus:outline-none focus:border-indigo-500 text-slate-300"
                    >
                        <option value="1v1">1 vs 1</option>
                        <option value="singles">3 vs 3</option>
                        <option value="doubles">4 vs 4</option>
                        <option value="6v6">6 vs 6</option>
                    </select>
                    <button 
                        onClick={() => { SoundEngine.playUi('click'); setIsTraining(!isTraining); }}
                        className={`text-xs px-2 py-1 rounded border font-bold uppercase whitespace-nowrap ${isTraining ? 'bg-green-900/50 text-green-400 border-green-700' : 'bg-slate-900 text-slate-400 border-slate-700'}`}
                    >
                        {isTraining ? 'Training Mode' : 'Training Off'}
                    </button>
                    <div className="relative">
                        <button 
                            onClick={() => { SoundEngine.playUi('click'); setShowPresets(!showPresets); }}
                            className="text-xs bg-yellow-900/30 hover:bg-yellow-900/50 text-yellow-500 px-2 py-1 rounded border border-yellow-700/50 font-bold whitespace-nowrap"
                        >
                            PRESETS
                        </button>
                        {showPresets && (
                            <div className="absolute left-0 top-full mt-2 w-40 bg-slate-800 border border-slate-600 rounded shadow-xl z-[100] flex flex-col overflow-hidden animate-zoom-in">
                                {['Straw Hats', 'Emperors', 'Supernovas'].map(p => (
                                    <button 
                                        key={p} 
                                        onClick={() => loadPreset(p)}
                                        className="text-left px-3 py-2 hover:bg-slate-700 text-xs font-bold border-b border-slate-700 last:border-0 text-white"
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                 </div>

                 {/* TEAM LIST */}
                 <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-slate-900">
                    <div className="text-[10px] font-bold text-slate-500 px-1 uppercase tracking-wider mb-1">Your Team ({team.length}/{maxTeamSize})</div>
                    
                    {/* Render existing team members */}
                    {team.map((id, index) => {
                        const p = ALL_POKEMON.find(pk => pk.id === id);
                        if (!p) return null;
                        
                        const item = heldItems[id] ? DataLoader.getItem(heldItems[id]) : null;
                        const moves = customMoves[id] || [];
                        const isParticipation = index < requiredSize;

                        return (
                            <div key={id} 
                                 onClick={() => { SoundEngine.playUi('click'); setViewState({ mode: 'edit', pokemonId: id }); setEditorTab('stats'); }}
                                 className={`relative group bg-slate-800 border border-slate-700 rounded-md p-2 flex items-center cursor-pointer hover:border-indigo-500 transition-all ${!isParticipation ? 'opacity-60 grayscale-[0.5]' : ''}`}>
                                <PokemonSprite src={p.spriteFront} alt={p.name} types={p.types} className="w-14 h-14 mr-3 bg-slate-900/50 rounded-full" source={p.source} spriteMode={spriteMode} />
                                
                                <div className="flex-1 min-w-0 flex flex-col justify-center">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm text-white truncate">{p.name}</span>
                                        <div className="flex gap-0.5">
                                            {p.types.map(t => <div key={t} className="w-2 h-2 rounded-full" style={{backgroundColor: TYPE_COLORS[t]}} />)}
                                        </div>
                                    </div>
                                    <div className="text-xs text-slate-400 truncate mt-0.5">
                                        {item ? <span className="text-indigo-300">{item.name}</span> : <span className="text-slate-600">No Item</span>}
                                    </div>
                                    <div className="flex gap-1 mt-1.5">
                                        {moves.map(mId => {
                                            const m = DataLoader.getMove(mId);
                                            if (!m) return null;
                                            return (
                                                <div key={mId} className="w-4 h-1.5 rounded-sm" style={{backgroundColor: TYPE_COLORS[m.type]}} title={m.name} />
                                            )
                                        })}
                                        {Array.from({length: 4 - moves.length}).map((_, i) => <div key={i} className="w-4 h-1.5 rounded-sm bg-slate-700" />)}
                                    </div>
                                </div>

                                <div 
                                    onClick={(e) => { e.stopPropagation(); removePokemon(id); }} 
                                    className="absolute -top-2 -right-2 bg-slate-800 rounded-full p-1 border border-slate-600 text-slate-400 hover:text-red-500 hover:border-red-500 cursor-pointer shadow-md z-20"
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                                </div>
                                {!isParticipation && <div className="absolute bottom-1 right-2 text-[9px] font-bold text-slate-500">BENCH</div>}
                            </div>
                        )
                    })}

                    {/* Add Button */}
                    {team.length < maxTeamSize && (
                        <div className="bg-slate-800/30 border border-dashed border-slate-700 rounded-md p-4 flex flex-col items-center justify-center text-slate-500 h-20">
                            <span className="text-xs font-bold">Select below to add</span>
                        </div>
                    )}

                    <div className="pt-4 pb-2 sticky top-0 bg-slate-900 z-10">
                        <input 
                            type="text"
                            placeholder="Search Pokemon..."
                            value={pokeSearch}
                            onChange={(e) => setPokeSearch(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none text-white"
                        />
                    </div>
                    
                    <div className="grid grid-cols-4 gap-1 pb-10">
                         {filteredPokemon.map(p => (
                             <button key={p.id} onClick={() => addPokemon(p.id)} disabled={team.includes(p.id)}
                                className={`flex flex-col items-center p-1 rounded hover:bg-slate-800 transition-all ${team.includes(p.id) ? 'opacity-20' : ''}`}>
                                 <PokemonSprite src={p.spriteFront} alt={p.name} types={p.types} className="w-10 h-10" source={p.source} spriteMode={spriteMode} />
                                 <span className="text-[9px] font-medium mt-1 truncate w-full text-center text-slate-400">{p.name}</span>
                             </button>
                         ))}
                    </div>
                 </div>
            </div>

            {/* COLUMN 2: EDITOR (Overlay on mobile, Right pane on desktop) */}
            <div className={`flex-1 bg-slate-950 flex flex-col absolute inset-0 md:relative z-20 md:z-0 transition-transform duration-300 transform 
                ${isEditing ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
            `}>
                 {editingPokemon ? (
                    <>
                        <div className="shrink-0 bg-slate-900 border-b border-slate-800 flex flex-col p-4 shadow-sm">
                            <div className="flex items-start gap-4">
                                <PokemonSprite src={editingPokemon.spriteFront} alt={editingPokemon.name} types={editingPokemon.types} className="w-20 h-20 bg-slate-950/50 rounded-lg" source={editingPokemon.source} spriteMode={spriteMode} />
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h1 className="text-2xl font-black text-white leading-none">{editingPokemon.name}</h1>
                                        <button onClick={goBack} className="md:hidden text-slate-500 p-1">✕</button>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        {editingPokemon.types.map(t => (
                                            <span key={t} className="px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white shadow-sm tracking-wide" style={{ backgroundColor: TYPE_COLORS[t] }}>{t}</span>
                                        ))}
                                    </div>
                                    <div className="text-xs text-slate-400 mt-2 font-mono flex items-center gap-2">
                                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold text-slate-500">ABILITY</span>
                                        <span className="text-indigo-300">{editingPokemon.ability}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* TABS */}
                        <div className="flex border-b border-slate-800 bg-slate-900 shrink-0">
                            {(['stats', 'items', 'moves'] as const).map(tab => (
                                <button 
                                    key={tab} 
                                    onClick={() => { SoundEngine.playUi('click'); setEditorTab(tab); }}
                                    className={`flex-1 py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors
                                        ${editorTab === tab ? 'border-indigo-500 text-indigo-400 bg-slate-800/50' : 'border-transparent text-slate-500 hover:text-slate-300'}
                                    `}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 overflow-y-auto bg-slate-950 p-4">
                            {/* STATS TAB */}
                            {editorTab === 'stats' && (
                                <div className="max-w-xl mx-auto space-y-4">
                                    <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
                                        <h3 className="text-xs font-bold text-slate-500 mb-4 uppercase tracking-wider">Base Stats (Lv. 50)</h3>
                                        <div className="space-y-3">
                                            {Object.entries(editingPokemon.stats).map(([key, val]) => (
                                                <div key={key} className="flex items-center text-xs">
                                                    <span className="w-10 font-mono text-slate-500 uppercase font-bold text-[10px]">{key}</span>
                                                    <div className="flex-1 h-2 bg-slate-950 rounded-full mx-3 overflow-hidden border border-slate-800">
                                                        <div className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400" style={{ width: `${Math.min(100, (val as number)/200*100)}%` }}></div>
                                                    </div>
                                                    <span className="w-8 font-bold text-right text-slate-200">{val}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded bg-slate-900 border border-slate-800 text-center">
                                        <div className="text-xs text-slate-500">Total BST</div>
                                        <div className="text-xl font-bold text-white">{(Object.values(editingPokemon.stats) as number[]).reduce((a,b)=>a+b,0)}</div>
                                    </div>
                                </div>
                            )}

                            {/* ITEMS TAB */}
                            {editorTab === 'items' && (
                                <div className="max-w-xl mx-auto flex flex-col h-full">
                                    <div className="flex gap-2 mb-4">
                                        <input 
                                            type="text"
                                            placeholder="Search Items..."
                                            value={itemSearch}
                                            onChange={(e) => setItemSearch(e.target.value)}
                                            className="flex-1 bg-slate-900 border border-slate-700 rounded px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none text-white"
                                        />
                                        {heldItems[editingPokemon.id] && (
                                            <button 
                                                onClick={() => { SoundEngine.playUi('back'); const ni={...heldItems}; delete ni[editingPokemon.id]; setHeldItems(ni)}}
                                                className="px-3 bg-red-900/30 border border-red-900/50 text-red-400 rounded text-xs font-bold"
                                            >
                                                Unequip
                                            </button>
                                        )}
                                    </div>
                                    
                                    <div className="grid grid-cols-1 gap-2 pb-10">
                                        {filteredItems.map(item => (
                                            <button key={item.id} 
                                                onClick={() => { SoundEngine.playUi('confirm'); setHeldItems(prev => ({ ...prev, [editingPokemon.id]: item.id })); }}
                                                className={`p-3 rounded text-left border transition-all active:scale-[0.98] flex flex-col gap-1 
                                                    ${heldItems[editingPokemon.id] === item.id 
                                                        ? 'bg-indigo-900/30 border-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.15)]' 
                                                        : 'bg-slate-900 border-slate-800 hover:border-slate-600'}
                                                `}
                                            >
                                                <div className={`font-bold text-xs ${heldItems[editingPokemon.id] === item.id ? 'text-indigo-300' : 'text-slate-300'}`}>{item.name}</div>
                                                <div className="text-[10px] text-slate-500 leading-tight">{item.description}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* MOVES TAB */}
                            {editorTab === 'moves' && (
                                <div className="max-w-xl mx-auto h-full flex flex-col">
                                     <div className="text-xs font-bold text-slate-500 mb-2 flex justify-between items-center bg-slate-950 sticky top-0 z-10 py-2">
                                        <span>LEARNABLE MOVES</span>
                                        <span className={`px-2 py-0.5 rounded ${customMoves[editingPokemon.id]?.length === 4 ? "bg-green-900/50 text-green-400 border border-green-800" : "bg-slate-900 text-slate-400 border border-slate-800"}`}>
                                            {customMoves[editingPokemon.id]?.length || 0}/4
                                        </span>
                                     </div>
                                     <div className="space-y-2 pb-20">
                                         {editingPokemon.learnableMoves && editingPokemon.learnableMoves.map(moveId => {
                                             const move = DataLoader.getMove(moveId);
                                             if (!move) return null;
                                             
                                             const isSelected = (customMoves[editingPokemon.id] || []).includes(moveId);
                                             const isStab = editingPokemon.types.includes(move.type);
        
                                             return (
                                                 <button key={moveId} 
                                                    onClick={() => toggleMove(editingPokemon.id, moveId)}
                                                    className={`w-full flex items-center p-2 rounded border transition-all active:scale-[0.99] group
                                                        ${isSelected ? 'bg-slate-900 border-indigo-500 shadow-md ring-1 ring-indigo-500/50' : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:bg-slate-800'}
                                                    `}>
                                                     
                                                     <div className="w-12 flex flex-col items-center mr-3 shrink-0">
                                                        <div className="w-full text-[9px] font-bold uppercase p-0.5 rounded text-center text-white shadow-sm mb-1" style={{ backgroundColor: TYPE_COLORS[move.type] }}>
                                                            {move.type.slice(0,3)}
                                                        </div>
                                                        <div className="text-[8px] font-mono opacity-50">{move.category === 'status' ? 'STAT' : move.category === 'physical' ? 'PHYS' : 'SPEC'}</div>
                                                     </div>

                                                     <div className="flex-1 min-w-0 text-left">
                                                         <div className="font-bold text-xs truncate flex items-center">
                                                             <span className={isSelected ? 'text-indigo-200' : 'text-slate-300'}>{move.name}</span>
                                                             {isStab && <span className="ml-2 text-[8px] bg-slate-800 text-slate-500 px-1 rounded border border-slate-700">STAB</span>}
                                                         </div>
                                                         <div className="text-[10px] opacity-60 truncate mt-0.5">{move.description}</div>
                                                     </div>

                                                     <div className="flex flex-col items-end w-12 shrink-0 font-mono text-[9px] border-l border-white/5 pl-2 ml-2 gap-1">
                                                         <div className={move.power > 0 ? 'text-slate-200' : 'text-slate-600'}>
                                                            {move.category === 'status' ? '--' : `${move.power}`}
                                                         </div>
                                                         <div className="text-slate-500">
                                                            {move.accuracy === 100 ? '--' : `${move.accuracy}%`}
                                                         </div>
                                                     </div>
                                                 </button>
                                             )
                                         })}
                                     </div>
                                </div>
                            )}
                        </div>
                    </>
                 ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-600 italic p-8 text-center h-full">
                        <div className="w-16 h-16 rounded-full bg-slate-900 flex items-center justify-center mb-4 text-2xl animate-pulse">
                            ⚓
                        </div>
                        <div className="text-lg font-bold text-slate-500 mb-2">Select a Crew Member</div>
                        <p className="text-xs max-w-xs leading-relaxed">Choose a pirate from your roster on the left to edit their stats, items, and moves.</p>
                    </div>
                 )}
            </div>
        </div>
    </div>
  );
};

export default TeamBuilder;
