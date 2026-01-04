
import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { BattlePokemon, GameFormat, WeatherType, ElementType, TerrainType, Side } from '../types';
import { TYPE_COLORS } from '../constants';
import HealthBar from './HealthBar';
import PokemonSprite from './PokemonSprite';
import { SoundEngine } from '../services/soundEngine';

export type AnimationType = string; 

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
    type: 'fire' | 'spark' | 'bubble' | 'dust' | 'debris' | 'text';
    text?: string; 
    fontSize?: number;
}

interface BattleSceneProps {
  playerTeam: BattlePokemon[];
  opponentTeam: BattlePokemon[];
  activePlayerIds: string[];
  activeOpponentIds: string[];
  playerAnim: Record<string, AnimationType>;
  opponentAnim: Record<string, AnimationType>;
  format: GameFormat;
  weather?: WeatherType;
  terrain?: TerrainType;
  weatherTurns?: number;
  terrainTurns?: number;
  playerSide?: Side;
  opponentSide?: Side;
  spriteMode?: '3d' | '2d';
}

// --- DYNAMIC FX COMPONENT (GEN 5 PIXEL STYLE) ---
const DynamicMoveFx: React.FC<{ anim: string, attackerId: string, defenderId: string, isPlayer: boolean }> = ({ anim, attackerId, defenderId, isPlayer }) => {
    const [style, setStyle] = useState<React.CSSProperties | null>(null);
    const [targetPos, setTargetPos] = useState<{x: number, y: number} | null>(null);
    const [moveId, setMoveId] = useState('');
    const [moveType, setMoveType] = useState<string>('');
    const [category, setCategory] = useState<'physical' | 'special' | 'status'>('physical');
    const [distance, setDistance] = useState(0);

    useLayoutEffect(() => {
        const parts = anim.split(':');
        const mId = parts[1];
        if (mId === 'room' || mId === 'tact') {
            setMoveId(mId);
            return;
        }

        const attackerEl = document.getElementById(`unit-${attackerId}`);
        const defenderEl = document.getElementById(`unit-${defenderId}`);

        if (!attackerEl || !defenderEl) return;

        const aRect = attackerEl.getBoundingClientRect();
        const dRect = defenderEl.getBoundingClientRect();

        // Target torso center (roughly 40% from bottom for better visual impact)
        const startX = aRect.left + aRect.width / 2;
        const startY = aRect.top + aRect.height * 0.6; 
        const endX = dRect.left + dRect.width / 2;
        const endY = dRect.top + dRect.height * 0.6;

        setTargetPos({ x: endX, y: endY });

        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

        setDistance(dist);
        setMoveId(parts[1]);
        setMoveType(parts[2] || 'normal');
        setCategory(parts[3] as any || 'physical');

        setStyle({
            position: 'fixed',
            left: startX,
            top: startY,
            width: dist,
            height: '0px',
            transform: `rotate(${angle}deg)`,
            transformOrigin: 'left center',
            zIndex: 100,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            '--dist': `${dist}px`,
            '--angle': `${angle}deg`
        } as React.CSSProperties);

        // --- PIXEL LUNGE ANIMATION ---
        const isRubber = mId.includes('gum-gum') || mId.includes('pistol') || mId.includes('bullet') || mId.includes('rocket') || mId.includes('gatling') || mId.includes('organ') || mId.includes('cobra') || mId.includes('mamba') || mId.includes('culverin');
        const isRanged = mId.includes('air') || mId.includes('wind') || mId.includes('shuriken') || mId.includes('rankyaku') || mId.includes('fire-fist') || mId.includes('red-roc') || mId.includes('sky-slicer') || mId.includes('chaser-bullet') || mId.includes('fresh-fire') || mId.includes('coup-de-vent') || mId.includes('blast-breath') || mId.includes('radical-beam') || mId.includes('flash-cannon') || mId.includes('beam');
        
        if (parts[3] === 'physical' && !isRubber && !isRanged && !mId.includes('rokuogan')) {
            const lungeDistX = deltaX * 0.6; 
            const lungeDistY = deltaY * 0.6;
            
            // Adjust scale during lunge based on player/opponent sizing
            const scale = isPlayer ? 1.0 : 0.85;

            attackerEl.animate([
                { transform: `translate(0, 0) scale(${scale})` }, 
                { transform: `translate(${lungeDistX * -0.1}px, ${lungeDistY * -0.1}px) scale(${scale * 0.95})`, offset: 0.2 }, // Windup
                { transform: `translate(${lungeDistX}px, ${lungeDistY}px) scale(${scale * 1.05})`, offset: 0.5 }, // Impact
                { transform: `translate(0, 0) scale(${scale})` } // Return
            ], {
                duration: 300,
                easing: 'cubic-bezier(0.2, 0.8, 0.2, 1.2)', 
            });
        }

    }, [anim, attackerId, defenderId, isPlayer]);

    if (moveId === 'room' || moveId === 'tact') {
        return (
            <div style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', zIndex: 90, pointerEvents: 'none' }}>
                <div className="fx-room-dome w-[800px] h-[800px] border-4 border-dashed border-blue-400 opacity-50 animate-spin-slow" />
            </div>
        );
    }

    if (!style || !targetPos) return null;

    const color = TYPE_COLORS[moveType as ElementType] || '#fff';
    
    // PHYSICAL IMPACT FX
    if (category === 'physical') { 
        const isSlash = moveId.includes('slash') || moveId.includes('cut') || moveId.includes('sword') || moveId.includes('blade') || moveId.includes('claw') || moveId.includes('scythe');
        
        const targetStyle = { 
            ...style, 
            width: '120px', height: '120px', 
            left: targetPos.x - 60, top: targetPos.y - 60, 
            transform: `rotate(${Math.random() * 360}deg)`, 
            zIndex: 150 
        }; 
        
        return (
            <div style={targetStyle}>
                {isSlash ? (
                    // SLASH ANIMATION
                    <>
                        <div className="absolute top-1/2 left-0 w-full h-2 bg-white origin-center animate-ping" 
                             style={{ 
                                 boxShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
                                 transform: 'rotate(-45deg)',
                                 animationDuration: '0.2s'
                             }} 
                        />
                        <div className="absolute top-1/2 left-0 w-full h-1 bg-white origin-center delay-75 animate-ping" 
                             style={{ 
                                 transform: 'rotate(-45deg) scaleY(0.5)',
                                 animationDuration: '0.3s'
                             }} 
                        />
                    </>
                ) : (
                    // IMPACT ANIMATION
                    <>
                        <div className="absolute inset-0 bg-white animate-ping" style={{ clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }} />
                        <div className="absolute inset-2 bg-transparent border-4 border-white rounded-full animate-ping delay-75" style={{ borderColor: color }} />
                    </>
                )}
            </div>
        ); 
    }
    
    // SPECIAL / BEAM FX
    const isBeam = moveId.includes('beam') || moveId.includes('cannon') || moveId.includes('flash') || moveId.includes('pulse') || moveId.includes('roar');

    if (isBeam) {
        return (
            <div style={style}>
                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-8 bg-white origin-left animate-pulse" 
                     style={{ 
                         width: '100%', 
                         backgroundColor: color, 
                         boxShadow: `0 0 15px ${color}`,
                         opacity: 0.8,
                         animation: 'beamExpand 0.4s ease-out forwards'
                     }} 
                >
                    <style>{`@keyframes beamExpand { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); opacity: 0; } }`}</style>
                    <div className="absolute inset-0 bg-white scale-y-50 mix-blend-overlay" />
                </div>
            </div>
        );
    }

    return (
        <div style={style}>
            <style>{`@keyframes shoot { from { left: 0; } to { left: var(--dist); } }`}</style>
            <div className="absolute flex items-center" style={{ animation: 'shoot 0.3s steps(10) forwards' }}>
                <div className="w-8 h-8 rounded-full border-2 border-black" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}`, imageRendering: 'pixelated' }} />
                <div className="w-24 h-6 -ml-4" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
            </div>
        </div>
    );
};


const BattleScene: React.FC<BattleSceneProps> = ({ 
  playerTeam, opponentTeam, activePlayerIds, activeOpponentIds,
  playerAnim, opponentAnim, format, weather, terrain, spriteMode = '2d'
}) => {
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number>();
  const [flash, setFlash] = useState(false);
  const [screenShake, setScreenShake] = useState<'none' | 'light' | 'heavy'>('none');
  const [cameraZoom, setCameraZoom] = useState(1);

  // --- GEN 5 CAMERA & SHAKE LOGIC ---
  useEffect(() => {
      const playerAnimValues = Object.values(playerAnim) as string[];
      const opponentAnimValues = Object.values(opponentAnim) as string[];
      
      const anyAttack = playerAnimValues.some(a => a.startsWith('move:')) || opponentAnimValues.some(a => a.startsWith('move:'));
      if (anyAttack) {
          setCameraZoom(1.05); 
          setTimeout(() => setCameraZoom(1), 600);
      }
  }, [playerAnim, opponentAnim]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true }); 
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    let isActive = true;

    const animate = () => {
      if (!isActive || !canvas || !ctx) return;
      if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) {
          canvas.width = canvas.offsetWidth;
          canvas.height = canvas.offsetHeight;
          ctx.imageSmoothingEnabled = false; 
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx; p.y += p.vy;
          
          if (p.type === 'debris') p.vy += 0.8; 
          else p.vy -= 0.1;

          p.life -= 0.04;

          if (p.life <= 0) {
              particles.splice(i, 1);
              continue;
          }

          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          
          const size = Math.max(2, p.size);
          ctx.fillRect(Math.floor(p.x), Math.floor(p.y), Math.floor(size), Math.floor(size));
      }
      requestRef.current = requestAnimationFrame(animate);
    };
    requestRef.current = requestAnimationFrame(animate);
    return () => { isActive = false; if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, []);

  const spawnParticles = (xPct: number, yPct: number, color: string, count: number, type: Particle['type'] = 'dust') => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const startX = (xPct / 100) * canvas.width;
      const startY = (yPct / 100) * canvas.height;
      for (let i = 0; i < count; i++) {
          particlesRef.current.push({
              x: startX, y: startY,
              vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20,
              life: 1.0, color: color, size: Math.random() * 8 + 4, type
          });
      }
  };

  useEffect(() => {
      const handleAnim = (anim: string, side: 'player' | 'opponent') => {
          if(!anim) return;
          if (anim.startsWith('move:')) {
              const parts = anim.split(':');
              SoundEngine.playSound(parts[1], parts[2], parts[3], side);
          }
          if (anim.startsWith('damage')) {
              const parts = anim.split(':');
              const type = parts[1] as ElementType;
              const color = TYPE_COLORS[type] || '#ff0000';
              const isPlayerSide = side === 'player'; 
              
              // Positioning for particles
              const x = isPlayerSide ? 20 : 80; 
              const y = isPlayerSide ? 60 : 30; 
              
              spawnParticles(x, y, color, 25, 'debris'); 
              setFlash(true); 
              
              // DEPTH-BASED SHAKE: Player hit = Closer = Stronger Shake
              if (isPlayerSide) {
                  setScreenShake('heavy');
              } else {
                  setScreenShake('light');
              }
              
              SoundEngine.playHit(type); 
              setTimeout(() => { setFlash(false); setScreenShake('none'); }, 200); 
          }
      };
      Object.entries(playerAnim).forEach(([id, anim]) => { if(activePlayerIds.includes(id)) handleAnim(anim as string, 'player') });
      Object.entries(opponentAnim).forEach(([id, anim]) => { if(activeOpponentIds.includes(id)) handleAnim(anim as string, 'opponent') });
  }, [playerAnim, opponentAnim, activePlayerIds, activeOpponentIds]);

  const shakeClass = screenShake === 'heavy' ? 'animate-shake-heavy' : screenShake === 'light' ? 'animate-shake-light' : '';

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-900 select-none ${shakeClass}`}>
        {flash && <div className="fx-impact-flash mix-blend-hard-light opacity-50" />}

        {/* === SCENE CONTAINER (Camera Zoom) === */}
        <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: `scale(${cameraZoom})` }}>
            
            {/* === 3D STAGE LAYER (Pixelated Grid with Forced Perspective) === */}
            <div className="absolute inset-0 z-0 flex flex-col" style={{ perspective: '800px', transformStyle: 'preserve-3d' }}>
                {/* SKYBOX (Smaller to increase ground length feeling) */}
                <div className={`h-[30%] w-full bg-gradient-to-b from-[#1a202c] to-[#2d3748] relative z-0 border-b-2 border-black/10`}>
                    {weather === 'rain' && <div className="absolute inset-0 bg-blue-900/30 animate-pulse" />}
                    {weather === 'sun' && <div className="absolute inset-0 bg-orange-500/10 animate-pulse" />}
                </div>
                
                {/* GROUND PLANE - Tilted for Depth (Increased Height to 80%) */}
                <div className={`absolute bottom-0 w-full h-[80%] overflow-hidden z-10 origin-bottom`}>
                    <div className="absolute inset-0 bg-[#2f3e46]" 
                        style={{ 
                            transform: 'rotateX(25deg) scale(1.6)', 
                            transformOrigin: 'top center',
                            boxShadow: 'inset 0 20px 50px rgba(0,0,0,0.5)' // Fake horizon shadow
                        }}
                    >
                        {/* Retro Grid - Compressed vertically towards horizon */}
                        <div className="absolute inset-0 opacity-20" 
                            style={{ 
                                backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
                                backgroundSize: '40px 40px',
                                transform: 'perspective(300px) rotateX(40deg)', // Perspective compression
                                transformOrigin: 'top center',
                                imageRendering: 'pixelated'
                            }} 
                        />
                    </div>
                </div>
            </div>

            {/* === SPRITE LAYER === */}
            <div className="absolute inset-0 z-20 pointer-events-none">
                
                {/* OPPONENT (FAR - Top Right) - Pushed further right and up */}
                {activeOpponentIds.map((id) => {
                    const mon = opponentTeam.find(p => p.instanceId === id);
                    if (!mon) return null;
                    const anim = opponentAnim[id] || '';
                    return (
                        <React.Fragment key={id}>
                            <div id={`unit-${id}`}
                                className={`absolute flex flex-col items-center justify-end transition-transform origin-bottom
                                    ${anim.includes('attack') ? '' : ''} 
                                    ${anim.includes('damage') ? 'brightness-200 contrast-200 opacity-50' : ''} 
                                    ${mon.currentHp <= 0 ? 'opacity-0 translate-y-10' : ''}
                                `}
                                style={{ 
                                    top: '12%', 
                                    right: '2%', // Far Right
                                    width: '130px', 
                                    height: '130px', 
                                    zIndex: 10,
                                    transform: `scale(${mon.isDynamax ? 1.0 : 0.85})`, 
                                    transitionDuration: mon.currentHp <= 0 ? '0.5s' : '0.1s' 
                                }}>
                                {/* Distant Shadow - Centered and anchored */}
                                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-[70%] h-[15%] bg-black/30 rounded-[100%] scale-y-50 z-0 blur-[1px]" />
                                <PokemonSprite src={mon.spriteFront} alt={mon.name} types={mon.types} spriteMode={spriteMode} className={`w-full h-full object-contain relative z-10`} />
                            </div>
                            <div className="absolute top-16 left-4 z-30 pointer-events-auto scale-90 origin-top-left opacity-100">
                                <HealthBar current={mon.currentHp} max={mon.maxHp} label={mon.name} types={mon.types} status={mon.status} statStages={mon.statStages} />
                            </div>
                        </React.Fragment>
                    );
                })}

                {/* PLAYER (NEAR - Bottom Left) - Pushed further left */}
                {activePlayerIds.map((id) => {
                    const mon = playerTeam.find(p => p.instanceId === id);
                    if (!mon) return null;
                    const anim = playerAnim[id] || '';
                    return (
                        <React.Fragment key={id}>
                            <div id={`unit-${id}`}
                                className={`absolute flex flex-col items-center justify-end transition-transform origin-bottom
                                    ${anim.includes('attack') ? '' : ''} 
                                    ${anim.includes('damage') ? 'brightness-200 contrast-200 opacity-50' : ''}
                                    ${mon.currentHp <= 0 ? 'opacity-0 translate-y-10' : ''}
                                `}
                                style={{ 
                                    bottom: '32%', // Adjusted slightly up for perspective
                                    left: '-10%',   // Moved right (from -18% to -10%)
                                    width: '250px', 
                                    height: '250px', 
                                    zIndex: 30,
                                    transform: `scale(${mon.isDynamax ? 1.4 : 1.0})`, 
                                    transitionDuration: mon.currentHp <= 0 ? '0.5s' : '0.1s'
                                }}>
                                {/* Close Shadow - Centered and anchored at bottom */}
                                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[80%] h-[15%] bg-black/60 rounded-[100%] scale-y-30 z-0 blur-[1px]" />
                                <PokemonSprite src={mon.spriteBack} alt={mon.name} types={mon.types} isBack={true} spriteMode={spriteMode} className={`w-full h-full object-contain origin-bottom relative z-10`} />
                            </div>
                            <div className="absolute bottom-[40%] right-2 z-30 pointer-events-auto scale-100 origin-bottom-right">
                                <HealthBar isPlayer current={mon.currentHp} max={mon.maxHp} label={mon.name} types={mon.types} status={mon.status} statStages={mon.statStages} />
                            </div>
                        </React.Fragment>
                    );
                })}
            </div>
        </div>

        <div className="absolute inset-0 z-50 pointer-events-none fx-container">
            {Object.entries(playerAnim).map(([id, anim]) => ((anim as string).startsWith('move:') && activePlayerIds.includes(id)) && 
                <DynamicMoveFx key={`fx-${id}`} anim={anim as string} attackerId={id} defenderId={activeOpponentIds[0]} isPlayer={true} />
            )}
            {Object.entries(opponentAnim).map(([id, anim]) => ((anim as string).startsWith('move:') && activeOpponentIds.includes(id)) && 
                <DynamicMoveFx key={`fx-${id}`} anim={anim as string} attackerId={id} defenderId={activePlayerIds[0]} isPlayer={false} />
            )}
        </div>

        <canvas ref={canvasRef} className="absolute inset-0 z-40 pointer-events-none w-full h-full" />
    </div>
  );
};

export default BattleScene;
