
import { BattlePokemon, RoguelikeOption } from "../types";
import { DataLoader } from "./dataLoader";

// Helper to get random element
const sample = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const sampleSize = <T>(arr: T[], n: number): T[] => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, n);
};

export const RoguelikeService = {
    generateEnemyTeam(floor: number): string[] {
        const allMons = DataLoader.getAllPokemon();
        // Filter valid mons similar to App.tsx randomizer
        const validMons = allMons.filter(p => 
          !p.id.endsWith('-mega') && 
          !p.id.endsWith('-megax') && 
          !p.id.endsWith('-megay') && 
          !p.id.endsWith('-gmax') && 
          !p.id.endsWith('-eternamax') && 
          !p.id.endsWith('-primal') &&
          !p.id.endsWith('-ultra') &&
          !p.id.endsWith('-totem') &&
          !p.id.includes('-cap')
        );

        const teamSize = Math.min(6, 1 + Math.floor(floor / 2)); // Floor 1=1, 2=2, 3=2, 4=3 ... 10=6
        
        // Difficulty Scaling
        let pool = validMons;
        if (floor <= 2) pool = validMons.filter(p => p.stats.hp + p.stats.atk + p.stats.spe < 300);
        else if (floor <= 5) pool = validMons.filter(p => p.stats.hp + p.stats.atk + p.stats.spe < 450);
        else if (floor >= 9) pool = validMons.filter(p => p.stats.hp + p.stats.atk + p.stats.spe > 480);

        if (pool.length < teamSize) pool = validMons; // Fallback

        const team = sampleSize(pool, teamSize).map(p => p.id);
        return team;
    },

    generateDraftOptions(): string[] {
        const allMons = DataLoader.getAllPokemon();
         const validMons = allMons.filter(p => 
          !p.id.endsWith('-mega') && 
          !p.id.endsWith('-gmax') && 
          !p.id.endsWith('-eternamax') &&
          !p.id.includes('-cap')
        );
        // Give some decent starters
        const starters = validMons.filter(p => p.stats.hp + p.stats.atk + p.stats.spe > 400);
        return sampleSize(starters, 3).map(p => p.id);
    },

    generateOptions(floor: number, currentTeamSize: number): RoguelikeOption[] {
        const options: RoguelikeOption[] = [];
        const allMons = DataLoader.getAllPokemon();
        const allItems = DataLoader.getAllItems();

        const validRecruits = allMons.filter(p => !p.id.includes('-mega') && !p.id.includes('-gmax'));

        // Option 1: Heal
        options.push({
            type: 'heal',
            title: 'Rest Stop',
            description: 'Heal 50% HP to all team members and cure status.',
            icon: '💖'
        });

        // Option 2: Recruit
        if (currentTeamSize < 6) {
            const pick = sample(validRecruits);
            options.push({
                type: 'recruit',
                title: `Recruit ${pick.name}`,
                description: `Add a Lv.50 ${pick.name} to your party.`,
                data: pick.id,
                icon: '🐾'
            });
        } else {
            // Rare Candy / Full Heal alternative
             options.push({
                type: 'heal',
                title: 'Full Restore',
                description: 'Fully heal the entire team to 100% HP.',
                data: 'full',
                icon: '✨'
            });
        }

        // Option 3: Item
        if (allItems.length > 0) {
            const item = sample(allItems);
            options.push({
                type: 'item',
                title: `Find Item: ${item.name}`,
                description: item.description,
                data: item.id,
                icon: '🎒'
            });
        }

        return options;
    }
};
