
import React, { useState } from 'react';
import { GameFormat, GameMode } from '../types';
import { SoundEngine } from '../services/soundEngine';

interface MainMenuProps {
    onRoguelike: () => void;
    onTeamBuilder: () => void;
    onQuickPlay: (format: GameFormat, mode: GameMode) => void;
    onPokedex: () => void;
    spriteMode: '3d' | '2d';
    setSpriteMode: (mode: '3d' | '2d') => void;
}

type MenuView = 'home' | 'random_formats' | 'settings';

const MainMenu: React.FC<MainMenuProps> = ({ onRoguelike, onTeamBuilder, onQuickPlay, onPokedex, spriteMode, setSpriteMode }) => {
    const [view, setView] = useState<MenuView>('home');

    // --- HOME VIEW ---
    const renderHome = () => (
        <div className="w-full max-w-4xl animate-fade-in-right">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-wide uppercase">Grand Line Showdown</h2>
                    <p className="text-slate-400 text-xs tracking-widest uppercase">Select Activity</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button 
                    onClick={() => { SoundEngine.playUi('confirm'); onRoguelike(); }} 
                    className="group relative overflow-hidden rounded-xl p-6 border transition-all hover:brightness-110 text-left md:col-span-2 h-32 flex flex-col justify-center bg-gradient-to-r from-orange-900 to-red-900 border-red-700 active:scale-[0.98]"
                >
                    <h3 className="text-3xl font-bold text-white mb-1">ROGUELIKE RUN</h3>
                    <p className="text-white/70 font-medium">Draft a pirate crew. Climb floors. Earn rewards.</p>
                </button>

                <button 
                    onClick={() => { SoundEngine.playUi('click'); setView('random_formats'); }} 
                    className="group relative overflow-hidden rounded-xl p-6 bg-slate-800 border border-slate-700 hover:border-blue-500 transition-all text-left h-32 flex flex-col justify-center active:scale-[0.98]"
                >
                    <h3 className="text-xl font-bold text-blue-400 mb-1">QUICK BATTLE</h3>
                    <p className="text-slate-400 text-xs">Jump in with randomized crews.</p>
                </button>

                <button 
                    onClick={() => { SoundEngine.playUi('confirm'); onTeamBuilder(); }} 
                    className="group relative overflow-hidden rounded-xl p-6 bg-slate-800 border border-slate-700 hover:border-purple-500 transition-all text-left h-32 flex flex-col justify-center active:scale-[0.98]"
                >
                    <h3 className="text-xl font-bold text-purple-400 mb-1">CREW BUILDER</h3>
                    <p className="text-slate-400 text-xs">Construct your ultimate pirate crew.</p>
                </button>
            </div>
            
             <button 
                onClick={() => { SoundEngine.playUi('click'); onPokedex(); }} 
                className="mt-8 px-8 py-3 w-full rounded-full bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 font-bold text-sm tracking-widest transition-all active:scale-[0.98]"
            >
                VIEW DATABASE
            </button>
        </div>
    );

    // --- RANDOM FORMATS VIEW ---
    const renderRandomFormats = () => (
        <div className="w-full max-w-2xl animate-fade-in-right">
             <div className="flex items-center mb-6">
                <button onClick={() => { SoundEngine.playUi('back'); setView('home'); }} className="mr-4 p-2 rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700">‹</button>
                <h2 className="text-2xl font-bold text-white uppercase">Battle Formats</h2>
            </div>
            <div className="grid grid-cols-1 gap-3">
                <button onClick={() => { SoundEngine.playUi('start'); onQuickPlay('6v6', 'standard'); }} className="p-4 bg-slate-800 rounded-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-between transition-all active:scale-[0.98]">
                    <div>
                        <span className="text-lg font-bold text-white block">Full Crew Battle (6 vs 6)</span>
                        <span className="text-xs text-slate-400">Standard Match</span>
                    </div>
                    <span className="text-2xl">🏴‍☠️</span>
                </button>
                <button onClick={() => { SoundEngine.playUi('start'); onQuickPlay('singles', 'standard'); }} className="p-4 bg-slate-800 rounded-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-between transition-all active:scale-[0.98]">
                    <div>
                        <span className="text-lg font-bold text-white block">Skirmish (3 vs 3)</span>
                        <span className="text-xs text-slate-400">Quick Match</span>
                    </div>
                    <span className="text-2xl">⚔️</span>
                </button>
                <button onClick={() => { SoundEngine.playUi('start'); onQuickPlay('1v1', 'standard'); }} className="p-4 bg-slate-800 rounded-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-between transition-all active:scale-[0.98]">
                    <div>
                        <span className="text-lg font-bold text-white block">Duel (1 vs 1)</span>
                        <span className="text-xs text-slate-400">1 on 1 Showdown</span>
                    </div>
                    <span className="text-2xl">🥊</span>
                </button>
            </div>
        </div>
    );

    // --- SETTINGS VIEW ---
    const renderSettings = () => (
        <div className="w-full max-w-lg animate-fade-in-up bg-slate-900 p-6 rounded-xl border border-slate-700 shadow-2xl relative">
            <button onClick={() => { SoundEngine.playUi('back'); setView('home'); }} className="absolute top-4 right-4 text-slate-400 hover:text-white">✕</button>
            
            <h2 className="text-2xl font-bold text-white mb-6 uppercase tracking-wider border-b border-slate-800 pb-2">Settings</h2>
            
            <div className="space-y-6">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-slate-400 uppercase">Sprite Style</label>
                    <div className="grid grid-cols-2 gap-2 bg-slate-800 p-1 rounded-lg">
                        <button 
                            onClick={() => { SoundEngine.playUi('click'); setSpriteMode('3d'); }}
                            className={`py-2 text-sm font-bold rounded-md transition-all ${spriteMode === '3d' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:bg-slate-700'}`}
                        >
                            Modern (3D)
                        </button>
                        <button 
                            onClick={() => { SoundEngine.playUi('click'); setSpriteMode('2d'); }}
                            className={`py-2 text-sm font-bold rounded-md transition-all ${spriteMode === '2d' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:bg-slate-700'}`}
                        >
                            Retro (Pixel)
                        </button>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                        Select between modern animated models or classic Generation 5 pixel art.
                    </p>
                </div>
            </div>

            <button onClick={() => { SoundEngine.playUi('confirm'); setView('home'); }} className="w-full mt-8 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded border border-slate-600">
                Close
            </button>
        </div>
    );

    return (
        <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-slate-950 text-white p-6 relative font-sans overflow-hidden">
             {/* Simple Radial Gradient Background */}
             <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-900/40 via-slate-950 to-black pointer-events-none" />

            {/* SETTINGS BUTTON */}
            {view === 'home' && (
                <button 
                    onClick={() => { SoundEngine.playUi('click'); setView('settings'); }}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white transition-colors z-20"
                    title="Settings"
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                </button>
            )}

            {/* TITLE */}
            <div className={`relative z-10 flex flex-col items-center w-full transition-all duration-500 mb-12 ${view === 'settings' ? 'blur-sm opacity-50' : ''}`}>
                 <div className="text-center space-y-1">
                     <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-br from-red-500 to-orange-600 tracking-tighter drop-shadow-2xl">
                         GRAND<br/><span className="text-4xl md:text-6xl text-slate-200">LINE</span>
                     </h1>
                     <p className="text-slate-500 tracking-[0.5em] text-[10px] font-bold uppercase">One Piece Battle Simulator</p>
                 </div>
            </div>

            {/* CONTENT AREA */}
            <div className="relative z-10 w-full flex justify-center min-h-[300px]">
                {view === 'home' && renderHome()}
                {view === 'random_formats' && renderRandomFormats()}
                {view === 'settings' && renderSettings()}
            </div>
        </div>
    );
};

export default MainMenu;
