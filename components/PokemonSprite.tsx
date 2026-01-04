
import React, { useState, useEffect } from 'react';
import { TYPE_COLORS } from '../constants';
import { ElementType } from '../types';

interface PokemonSpriteProps {
  src: string;
  alt: string;
  types: ElementType[];
  className?: string;
  style?: React.CSSProperties;
  isBack?: boolean;
  source?: 'pokemon' | 'onepiece';
  spriteMode?: '3d' | '2d';
}

const PokemonSprite: React.FC<PokemonSpriteProps> = ({ src, alt, types, className, style, isBack, spriteMode = '2d' }) => {
  const [error, setError] = useState(false);
  const [imageSrc, setImageSrc] = useState(src);

  useEffect(() => {
    setError(false);
    
    let finalSrc = src;
    
    // Force Gen 5 sprites if 2D mode is active (default)
    // The database uses /ani/ (3D) by default, so we swap it here.
    if (spriteMode === '2d' && src) {
        if (src.includes('/sprites/ani/')) {
            finalSrc = src.replace('/sprites/ani/', '/sprites/gen5ani/');
        } else if (src.includes('/sprites/ani-back/')) {
            finalSrc = src.replace('/sprites/ani-back/', '/sprites/gen5ani-back/');
        }
    } else if (spriteMode === '3d' && src) {
        // Reverse mapping if needed, though DB is 3D by default
        if (src.includes('/sprites/gen5ani/')) {
            finalSrc = src.replace('/sprites/gen5ani/', '/sprites/ani/');
        } else if (src.includes('/sprites/gen5ani-back/')) {
            finalSrc = src.replace('/sprites/gen5ani-back/', '/sprites/ani-back/');
        }
    }

    setImageSrc(finalSrc);
  }, [src, spriteMode]);

  const handleOnError = () => {
      // Fallback: If Gen 5 animated fails, try static Gen 5, then default 3D
      if (imageSrc.includes('gen5ani')) {
          setImageSrc(imageSrc.replace('gen5ani', 'gen5')); // Try static gen 5
      } else if (imageSrc.includes('gen5')) {
          // If even static gen 5 fails, revert to original 3D (ani) as last resort
          if (imageSrc.includes('-back')) setImageSrc(src); 
          else setImageSrc(src);
      } else {
          setError(true);
      }
  };

  // Safety check to prevent crashes if data is missing
  if (!types || types.length === 0) {
      return <div className={`${className} bg-slate-800/50 rounded-full`} style={style} />;
  }

  if (error || !src) {
    // Fallback Pixel Art Doll
    const primaryColor = TYPE_COLORS[types[0]] || '#777';
    const secondaryColor = types[1] ? TYPE_COLORS[types[1]] : primaryColor;

    return (
      <div 
        className={`${className} flex items-center justify-center relative overflow-hidden`} 
        style={{ ...style, minWidth: '40px', minHeight: '40px' }}
        title={`${alt} (No Sprite)`}
      >
        <div className="relative w-full h-full scale-75 origin-center opacity-80">
            <div 
                className="absolute top-[10%] left-[15%] w-[70%] h-[60%] rounded-t-md border-2 border-black/20 shadow-inner"
                style={{ backgroundColor: primaryColor }}
            />
            <div 
                className="absolute top-[60%] left-[5%] w-[90%] h-[30%] rounded-b-lg border-2 border-black/20"
                style={{ backgroundColor: secondaryColor }}
            />
        </div>
      </div>
    );
  }

  return (
    <img 
      src={imageSrc} 
      alt={alt} 
      className={className} 
      style={{
          ...style,
          // Crucial for Gen 5 Look: Nearest Neighbor Scaling
          imageRendering: 'pixelated' 
      }}
      onError={handleOnError}
      loading="lazy"
    />
  );
};

export default PokemonSprite;
