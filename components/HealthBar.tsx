
import React, { useState } from 'react';
import { ElementType, StatusCondition, StatChanges } from '../types';
import { TYPE_COLORS } from '../constants';

interface HealthBarProps {
  current: number;
  max: number;
  label?: string;
  isPlayer?: boolean;
  types?: ElementType[];
  status?: StatusCondition;
  statStages?: StatChanges;
}

const STATUS_COLORS: Record<string, string> = {
  brn: 'bg-red-600',
  par: 'bg-yellow-500',
  psn: 'bg-purple-600',
  slp: 'bg-slate-400',
  frz: 'bg-cyan-400',
};

const getMultiplier = (stage: number) => {
  if (stage === 0) return '1.0';
  if (stage > 0) return (1 + 0.5 * stage).toFixed(1);
  return (2 / (2 + Math.abs(stage))).toFixed(2);
};

const HealthBar: React.FC<HealthBarProps> = ({ current, max, label, isPlayer, types, status, statStages }) => {
  const [showStats, setShowStats] = useState(false);
  
  const percentage = Math.max(0, Math.min(100, (current / max) * 100));
  
  let colorClass = 'bg-green-500';
  if (percentage < 50) colorClass = 'bg-yellow-400';
  if (percentage < 20) colorClass = 'bg-red-500';

  const activeStats = statStages ? (Object.entries(statStages).filter(([_, val]) => typeof val === 'number' && val !== 0) as [string, number][]) : [];

  return (
    <div 
      className={`flex flex-col w-[150px] sm:w-[320px] ${isPlayer ? 'items-end' : 'items-start'} font-sans pointer-events-auto select-none relative z-50 transition-all duration-300`}
      onClick={(e) => { e.stopPropagation(); setShowStats(!showStats); }}
    >
      
      {/* Name and Level Row */}
      <div className="flex justify-between items-center w-full text-white mb-1 px-1.5 sm:px-2 bg-slate-900/80 rounded-t-md py-0.5 sm:py-1 border-x border-t border-slate-600 shadow-sm backdrop-blur-sm">
        <span className="font-bold text-[10px] sm:text-base tracking-wide truncate max-w-[70%] text-white drop-shadow-md">{label}</span>
        <div className="flex gap-1 items-center shrink-0">
             {types?.map(t => (
                 <div key={t} 
                      className="w-2 h-2 sm:w-3 sm:h-3 rounded-full border border-white/40 shadow-sm" 
                      style={{ backgroundColor: TYPE_COLORS[t] }} 
                 />
             ))}
             <span className="text-slate-300 text-[9px] sm:text-xs font-mono ml-1">Lv.50</span>
        </div>
      </div>

      {/* Health Bar Container */}
      <div className="w-full bg-slate-900/90 p-1 sm:p-1.5 rounded-b-md border border-slate-600 relative shadow-lg backdrop-blur-sm">
          
          {/* STATS OVERLAY */}
          {showStats && statStages && (
            <div className="absolute inset-0 bg-slate-900/95 z-20 rounded flex flex-col justify-center items-center text-xs font-mono p-2 border border-indigo-500">
                <div className="grid grid-cols-3 gap-x-3 gap-y-1 w-full px-2">
                    {(['atk', 'def', 'spa', 'spd', 'spe'] as const).map(stat => {
                        const stage = statStages[stat] || 0;
                        const mult = getMultiplier(stage);
                        const color = stage > 0 ? 'text-green-400' : stage < 0 ? 'text-red-400' : 'text-slate-500';
                        return (
                           <div key={stat} className="flex justify-between items-center">
                               <span className="uppercase text-slate-400">{stat}</span>
                               <span className={`font-bold ${color}`}>{mult}x</span>
                           </div>
                        );
                    })}
                </div>
            </div>
          )}

          <div className="w-full h-2 sm:h-4 bg-slate-700 rounded-full overflow-hidden relative border border-slate-600">
            {/* Health Bar - Slow linear transition for 'draining' effect (4000ms) */}
            <div 
              className={`h-full ${colorClass} transition-all duration-[4000ms] ease-linear relative z-10`} 
              style={{ width: `${percentage}%` }}
            />
          </div>
          
          {/* Status Badge */}
          {status && (
            <div className={`absolute -left-1 sm:-left-2 top-1/2 -translate-y-1/2 px-1 sm:px-1.5 py-px sm:py-0.5 rounded text-[8px] sm:text-xs font-bold text-white border border-white/20 shadow-md ${STATUS_COLORS[status] || 'bg-gray-500'}`}>
              {status.toUpperCase()}
            </div>
          )}

          {/* HP Text */}
          <div className="flex justify-end mt-0.5 sm:mt-1">
             <span className={`text-[9px] sm:text-sm font-mono font-bold leading-none ${percentage < 20 ? 'text-red-400 animate-pulse' : 'text-slate-300'}`}>
                 {Math.ceil(current)}/{max}
             </span>
          </div>
      </div>

      {/* MINI STAT BADGES */}
      {!showStats && activeStats.length > 0 && (
          <div className="flex flex-wrap gap-0.5 sm:gap-1 mt-0.5 sm:mt-1 w-full justify-end px-1">
              {activeStats.map(([stat, val]) => {
                  // @ts-ignore
                  if (stat === 'accuracy' || stat === 'evasion') return null;
                  return (
                      <div key={stat} className={`px-1 py-px rounded text-[8px] sm:text-[9px] font-bold uppercase border ${val > 0 ? 'bg-green-900/80 text-green-200 border-green-700' : 'bg-red-900/80 text-red-200 border-red-700'}`}>
                          {stat} {val > 0 ? `+${val}` : val}
                      </div>
                  );
              })}
          </div>
      )}
    </div>
  );
};

export default HealthBar;
