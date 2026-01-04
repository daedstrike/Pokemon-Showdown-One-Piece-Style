
import { Pokemon, Move, Ability, Item, MoveTarget } from "../types";
import { POKEMON_DB, MOVES_DB, ABILITIES_DB, ITEMS_DB } from "../constants";

declare global {
  interface Window {
    GAME_DATA: {
      pokemon: Pokemon[];
      moves: Record<string, Move>;
      abilities: Record<string, Ability>;
      items: Item[];
      loaded: boolean;
    };
  }
}

const SPRITE_BASE_URL = "https://play.pokemonshowdown.com/sprites/ani";
const SPRITE_BACK_URL = "https://play.pokemonshowdown.com/sprites/ani-back";

export const DataLoader = {
  async initialize() {
    if (window.GAME_DATA?.loaded) return;

    try {
      console.log("Initializing Grand Line Data Loader...");

      // Helper to try multiple paths
      const fetchFromPaths = async (filename: string) => {
        // In Vite, files in 'public/data/' are served at '/data/'
        const paths = [
          `/data/${filename}`,        // Absolute path (Best for Vite)
          `data/${filename}`,         // Relative path
          `./data/${filename}`,       // Explicit relative
          `/public/data/${filename}`  // Fallback
        ];

        for (const path of paths) {
          try {
            const res = await fetch(path);
            if (res.ok) {
              console.log(`Loaded ${filename} from ${path}`);
              return res;
            }
          } catch (e) {
            // Continue to next path
          }
        }
        throw new Error(`Could not find ${filename} in public/data/.`);
      };

      // Fetch all files in parallel
      // UPDATED: Pointing to the 'onepiece_' specific files where the custom data lives
      const [pokeRes, moveRes, abRes, itemRes] = await Promise.allSettled([
        fetchFromPaths('onepiece_pokedex.json'),
        fetchFromPaths('onepiece_moves.json'),
        fetchFromPaths('abilities.json'), 
        fetchFromPaths('onepiece_items.json')
      ]);

      let pokemonData: Pokemon[] = [];
      let movesData: Record<string, Move> = {};
      let abilitiesData: Record<string, Ability> = {};
      let itemsData: Item[] = [];

      // Process Characters
      if (pokeRes.status === 'fulfilled' && pokeRes.value.ok) {
          pokemonData = await pokeRes.value.json();
          pokemonData.forEach(p => p.source = 'onepiece'); // Tag all as One Piece
      } else {
          console.error("Failed to load Pokedex.json");
          throw new Error("pokedex.json missing");
      }

      // Process Moves
      if (moveRes.status === 'fulfilled' && moveRes.value.ok) {
          movesData = await moveRes.value.json();
          // Ensure self-target moves are correctly tagged
           const selfMoves = ['swords-dance','nasty-plot','calm-mind','bulk-up','coil','rock-polish','autotomize','amnesia','iron-defense','minimize','growth','meditate','sharpen','defense-curl','harden','withdraw','focus-energy','belly-drum','shell-smash','shift-gear','quiver-dance','tail-glow','cotton-guard','dragon-dance','recover','soft-boiled','milk-drink','roost','slack-off','agility'];
          selfMoves.forEach(id => { if (movesData[id]) movesData[id].targetType = 'self'; });
      } else {
           throw new Error("moves.json missing");
      }

      // Process Abilities
      if (abRes.status === 'fulfilled' && abRes.value) {
          // @ts-ignore
          abilitiesData = await abRes.value.json();
      }

      // Process Items
      if (itemRes.status === 'fulfilled' && itemRes.value) {
          // @ts-ignore
          itemsData = await itemRes.value.json();
          itemsData.forEach(i => (i as any).source = 'onepiece');
      }

      if (pokemonData.length === 0) throw new Error("pokedex.json is empty");

      // Load into memory
      window.GAME_DATA = {
        pokemon: pokemonData.length > 0 ? pokemonData : POKEMON_DB,
        moves: Object.keys(movesData).length > 0 ? movesData : MOVES_DB,
        abilities: Object.keys(abilitiesData).length > 0 ? abilitiesData : ABILITIES_DB,
        items: itemsData.length > 0 ? itemsData : ITEMS_DB,
        loaded: true
      };
      
      console.log(`Success! Total Characters Loaded: ${pokemonData.length}`);

    } catch (error) {
      console.error("Data Load Critical Failure:", error);
      throw error;
    }
  },

  getAllPokemon(): Pokemon[] {
    return window.GAME_DATA?.pokemon || [];
  },

  getAllMoves(): Move[] {
    return window.GAME_DATA?.moves ? Object.values(window.GAME_DATA.moves) : [];
  },

  getAllAbilities(): Ability[] {
    return window.GAME_DATA?.abilities ? Object.values(window.GAME_DATA.abilities) : [];
  },

  getMove(id: string): Move | undefined {
    return window.GAME_DATA?.moves?.[id];
  },

  getAbility(id: string): Ability | undefined {
    return window.GAME_DATA?.abilities?.[id];
  },

  getAllItems(): Item[] {
    return window.GAME_DATA?.items || [];
  },

  getItem(id: string): Item | undefined {
    return window.GAME_DATA?.items?.find(i => i.id === id);
  }
};
