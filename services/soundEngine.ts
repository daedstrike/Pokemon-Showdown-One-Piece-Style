
import { Howl } from 'howler';

const FX_BASE_URL = 'https://play.pokemonshowdown.com/audio/sound/';

// --- SOUND MAPPING ---
// Maps One Piece custom moves to the best-fitting Pokemon move sound effect.
const MOVE_MAP: Record<string, string> = {
    // Luffy
    'gum-gum-pistol': 'machpunch',
    'gum-gum-rocket': 'doubleedge',
    'gum-gum-gatling': 'closecombat', // Barrage sound
    'jet-pistol': 'aeroblast', // Fast windy sound
    'jet-gatling': 'closecombat',
    'red-hawk': 'flareblitz',
    'kong-gun': 'hammerarm',
    'kong-organ': 'rockblast',
    'king-cobra': 'clangoroussoul',
    'gum-gum-red-roc': 'vcreate',

    // Zoro
    'oni-giri': 'slash',
    'purgatory-onigiri': 'sacredfire',
    'tatsu-maki': 'twister',
    'sacred-sword': 'sacredsword',
    'billion-fold-world': 'behemothblade',
    'dragon-damnation': 'dragonrush',
    'asura-dead-mans-game': 'shadowforce',

    // Sanji
    'mouton-shot': 'jumpkick',
    'concasse': 'highjumpkick',
    'diable-jambe': 'flamecharge',
    'hell-memories': 'inferno',
    'ifrit-jambe': 'blueflare',
    'boeuf-burst': 'pyroball',

    // Nami & Others
    'thunder-lance-tempo': 'thunderbolt',
    'mirage-tempo': 'doubleteam',
    'zeus-breeze': 'thunder',
    'cyclone-tempo': 'gust',
    
    // Franky / Kid (Steel/Tech)
    'radical-beam': 'hyperbeam',
    'general-cannon': 'flashcannon',
    'fresh-fire': 'flamethrower',
    'coup-de-vent': 'aeroblast',
    'damned-punk': 'zapcannon',
    'punk-rotten': 'geargrind',
    'magnet-bomb': 'magnetbomb',

    // Law
    'room': 'trickroom',
    'shambles': 'teleport',
    'gamma-knife': 'psychocut',
    'injection-shot': 'poisonjab',
    'shock-wille': 'thunder',
    'counter-shock': 'discharge',

    // Ace/Sabo
    'fire-fist': 'firepunch',
    'flame-emperor': 'eruption',
    'dragon-claw-fist': 'dragonclaw',

    // Kaido/Big Mom
    'thunder-bagua': 'boltstrike',
    'ragnaraku': 'precipiceblades',
    'blast-breath': 'flamethrower',
    'destroyer-of-death': 'gigaimpact',
    'prometheus-fire': 'heatwave',
    'zeus-thunder': 'thunder',
    'ikoku-sovereignty': 'hypervoice',
    'divine-departure': 'judgement', // Shanks
    
    // Generic
    'shigan': 'bulletpunch',
    'rankyaku': 'airslash',
    'tekkai': 'irondefense',
    'soru': 'agility'
};

const TYPE_DEFAULTS: Record<string, string> = {
    'fire': 'flamethrower',
    'water': 'watergun',
    'grass': 'razorleaf',
    'electric': 'thundershock',
    'ice': 'icebeam',
    'fighting': 'karatechop',
    'poison': 'sludge',
    'ground': 'earthquake',
    'flying': 'wingattack',
    'psychic': 'psychic',
    'bug': 'bugbuzz',
    'rock': 'rockthrow',
    'ghost': 'shadowball',
    'dragon': 'dragonrage',
    'steel': 'metalclaw',
    'dark': 'bite',
    'fairy': 'disarmingvoice',
    'normal': 'tackle'
};

const HIT_SOUNDS: Record<string, string> = {
    'normal': 'tackle',
    'fighting': 'machpunch',
    'fire': 'ember',
    'water': 'bubble',
    'electric': 'spark',
    'grass': 'vinewhip',
    'ice': 'powdersnow',
    'ground': 'mudslap',
    'psychic': 'confusion',
    'rock': 'rocksmash',
    'steel': 'ironhead',
    'dragon': 'dragonbreath',
    'dark': 'pursuit',
    'ghost': 'lick'
};

// --- ENGINE ---

const cache: Record<string, Howl> = {};
let hasInteracted = false;

const loadSound = (name: string, volume: number = 0.5): Howl => {
    const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const url = `${FX_BASE_URL}${cleanName}.wav`;

    if (!cache[url]) {
        cache[url] = new Howl({
            src: [url],
            volume: volume,
            html5: false, // Force Web Audio API
            onloaderror: (id, err) => {
                console.warn(`Sound load error for ${cleanName} (${url}):`, err);
                // If specific sound fails, map it to tackle so future calls use tackle
                cache[url] = loadSound('tackle', volume); 
            }
        });
    }
    return cache[url];
};

export const SoundEngine = {
    init: () => {
        if (!hasInteracted) {
            // Unlock audio context on first user interaction
            const dummy = new Howl({ src: ['data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'], volume: 0 });
            dummy.play();
            hasInteracted = true;
        }
    },

    playSound: (moveId: string, type: string, category: string, side: 'player' | 'opponent' | 'center' = 'center') => {
        let soundName = 'tackle'; 
        
        if (MOVE_MAP[moveId]) {
            soundName = MOVE_MAP[moveId];
        } 
        else if (category !== 'status' && TYPE_DEFAULTS[type]) {
            soundName = TYPE_DEFAULTS[type];
        }
        else if (category === 'status') {
            soundName = 'recover'; 
            if (moveId.includes('dance')) soundName = 'swordsdance';
            if (moveId.includes('defense') || moveId.includes('guard')) soundName = 'protect';
        }

        const sound = loadSound(soundName, 0.7); // Boosted volume
        
        const pan = side === 'player' ? -0.3 : side === 'opponent' ? 0.3 : 0;
        sound.stereo(pan);
        sound.rate(1.0); 
        sound.play();
    },

    playHit: (type: string) => {
        let soundName = HIT_SOUNDS[type] || 'tackle';
        
        const sound = loadSound(soundName, 0.6);
        sound.rate(0.9 + Math.random() * 0.2); 
        sound.stereo(0);
        sound.play();
    },

    playCry: (pokemonId: string) => {
        const sound = loadSound('splash', 0.2);
        sound.rate(1.0);
        sound.play();
    },

    playUi: (type: 'click' | 'confirm' | 'back' | 'start') => {
        let soundName = 'tackle';
        let rate = 2.0;
        let volume = 0.3;

        if (type === 'click') {
            soundName = 'vicegrip'; 
            rate = 3.0; 
            volume = 0.2;
        } else if (type === 'confirm') {
            soundName = 'recover';
            rate = 1.5;
            volume = 0.25;
        } else if (type === 'back') {
            soundName = 'tackle';
            rate = 0.8;
            volume = 0.2;
        } else if (type === 'start') {
            soundName = 'morningsun';
            rate = 1.0;
            volume = 0.4;
        }

        const sound = loadSound(soundName, volume);
        sound.rate(rate);
        sound.stereo(0);
        sound.play();
    }
};
