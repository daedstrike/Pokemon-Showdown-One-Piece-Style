
import React from 'react';
import { BattleMove, ElementType } from '../types';
import { TYPE_COLORS } from '../constants';

interface MoveButtonProps {
  move: BattleMove;
  onClick: () => void;
  disabled?: boolean;
  effectiveness?: number;
}

const MoveButton: React.FC<MoveButtonProps> = ({ move, onClick, disabled, effectiveness }) => {
  const typeColor = TYPE_COLORS[move.type as ElementType] || '#777';

  // Effectiveness Badge
  let effBadge = null;
  if (effectiveness !== undefined && move.category !== 'status') {
    if (effectiveness > 1) {
      effBadge = <span className="text-[9px] bg-green-600 text-white px-1 rounded shadow ml-1">Sup. Eff.</span>;
    } else if (effectiveness === 0) {
      effBadge = <span className="text-[9px] bg-slate-600 text-white px-1 rounded shadow ml-1">Immune</span>;
    } else if (effectiveness < 1) {
      effBadge = <span className="text-[9px] bg-red-600 text-white px-1 rounded shadow ml-1">Not Very Eff.</span>;
    }
  }

  // PP Color logic
  let ppColor = 'text-slate-400';
  if (move.currentPp === 0) ppColor = 'text-red-500 font-bold';
  else if (move.currentPp <= move.pp * 0.3) ppColor = 'text-yellow-500 font-bold';

  return (
    <button
      onClick={onClick}
      disabled={disabled || move.currentPp === 0}
      className={`
        relative overflow-hidden rounded-xl p-2 sm:p-3 
        flex flex-col justify-center items-start 
        transition-all duration-150 active:scale-95
        shadow-lg border-2 border-white/5 hover:border-white/20
        ${(disabled || move.currentPp === 0) ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:brightness-110'}
        bg-slate-800
      `}
      style={{
        backgroundImage: `linear-gradient(135deg, ${typeColor}22 0%, transparent 100%)`
      }}
    >
      {/* Type Indicator Strip */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-1.5" 
        style={{ backgroundColor: typeColor }}
      />

      {/* Header: Name + Type */}
      <div className="flex justify-between items-center w-full mb-1 pl-2">
        <span className="font-bold text-sm sm:text-base text-white font-sans leading-none text-left truncate mr-1">{move.name}</span>
        <span 
          className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded text-white/90 shadow-sm whitespace-nowrap"
          style={{ backgroundColor: typeColor }}
        >
          {move.type}
        </span>
      </div>

      {/* Middle: Stats & PP */}
      <div className="flex justify-between items-end w-full text-[10px] font-mono pl-2 mt-1">
         <div className="flex flex-col items-start">
            <span className="text-slate-300">{move.category === 'status' ? '--' : `PWR ${move.power}`}</span>
            <span className="text-slate-500 opacity-70 capitalize">{move.category}</span>
         </div>
         <div className="flex flex-col items-end">
             {effBadge}
             <span className={`${ppColor} mt-0.5`}>{move.currentPp}/{move.pp} PP</span>
         </div>
      </div>
    </button>
  );
};

export default MoveButton;
