const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
const BASE_PATH = path.join(__dirname, '../raw_data/v2');
const ITEM_DIR = path.join(BASE_PATH, 'item');
const OUTPUT_DIR = path.join(__dirname, '../public/data');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

console.log(`Reading Items from: ${ITEM_DIR}`);
console.log(`Output to: ${OUTPUT_DIR}`);

const itemsList = [];

if (fs.existsSync(ITEM_DIR)) {
    // Get all numerical folders (1, 2, 3...)
    const files = fs.readdirSync(ITEM_DIR).filter(f => !isNaN(f));
    console.log(`Found ${files.length} item folders.`);

    let processedCount = 0;
    let skippedCount = 0;

    files.forEach(folder => {
        try {
            const filePath = path.join(ITEM_DIR, folder, 'index.json');
            if (!fs.existsSync(filePath)) return;

            const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            
            // Safe Access to Category
            const cat = raw.category?.name || 'misc';
            const name = raw.name || `item-${folder}`;
            
            // --- CATEGORY FILTERING & MAPPING ---
            let effectType = 'misc'; 
            
            if (cat === 'mega-stones') effectType = 'mega_stone';
            else if (cat === 'z-crystals') effectType = 'z_crystal';
            else if (cat === 'healing') effectType = 'heal_low';
            else if (cat === 'status-cures') effectType = 'cure_status';
            else if (cat === 'pp-recovery') effectType = 'pp_restore';
            else if (cat === 'stat-boosts') effectType = 'stat_boost';
            else if (cat === 'plates') effectType = 'plate';
            else if (cat === 'jewels') effectType = 'gem';
            else if (cat === 'held-items') effectType = 'held_generic';
            else if (cat === 'choice') effectType = 'choice';
            else if (cat === 'effort-training') effectType = 'ev_train';
            else if (cat === 'bad-held-items') effectType = 'bad_held';
            else if (cat === 'type-enhancement') effectType = 'type_boost';
            
            // Specific overrides
            if (name === 'leftovers') effectType = 'heal_turn';
            if (name === 'life-orb') effectType = 'damage_boost';
            if (name === 'rocky-helmet') effectType = 'recoil_hit';
            if (name === 'assault-vest') effectType = 'spdef_boost';
            if (name === 'eviolite') effectType = 'defense_boost';
            if (name === 'expert-belt') effectType = 'super_effective_boost';
            if (name.includes('berry')) effectType = 'berry';

            // --- Z-CRYSTAL TYPE MAPPING ---
            let zMoveType = undefined;
            if (effectType === 'z_crystal' && name.endsWith('-z')) {
                const nameBase = name.replace('-z', ''); 
                const typeMap = {
                    'firium': 'fire', 'waterium': 'water', 'grassium': 'grass',
                    'electrium': 'electric', 'icium': 'ice', 'fightinium': 'fighting',
                    'poisonium': 'poison', 'groundium': 'ground', 'flyinium': 'flying',
                    'psychium': 'psychic', 'buginium': 'bug', 'rockium': 'rock',
                    'ghostium': 'ghost', 'dragonium': 'dragon', 'darkinium': 'dark',
                    'steelium': 'steel', 'fairium': 'fairy', 'normalium': 'normal',
                    'aloraichium': 'electric', 'decidium': 'ghost', 'eevium': 'normal',
                    'incinium': 'dark', 'kommonium': 'dragon', 'lunalium': 'ghost',
                    'lycanium': 'rock', 'marshadium': 'ghost', 'mewnium': 'psychic',
                    'mimikium': 'fairy', 'pikanium': 'electric', 'pikashunium': 'electric',
                    'primarium': 'water', 'snorlium': 'normal', 'solganium': 'steel',
                    'tapunium': 'fairy'
                };
                zMoveType = typeMap[nameBase] || undefined;
            }

            // Categories to keep (Generous filter)
            const keepCategories = [
                'mega-stones', 'z-crystals', 'held-items', 'berries', 
                'healing', 'status-cures', 'revival', 'pp-recovery', 
                'stat-boosts', 'choice', 'bad-held-items', 'type-enhancement',
                'plates', 'jewels', 'species-specific', 'standard-balls', 'special-balls'
            ];

            // Allow most items, but skip purely plot items if possible
            if (keepCategories.includes(cat) || effectType !== 'misc') {
                 // Safe Access for english name
                 const englishName = raw.names?.find(n => n.language.name === 'en')?.name || name;
                 
                 // Safe Access for description
                 const descEntry = raw.flavor_text_entries?.find(f => f.language.name === 'en');
                 const description = descEntry ? descEntry.flavor_text.replace(/[\n\f]/g, ' ') : '';

                 itemsList.push({
                    id: name,
                    name: englishName,
                    description: description,
                    effectType,
                    zMoveType,
                    value: 0 // Placeholder
                });
                processedCount++;
            } else {
                skippedCount++;
            }
        } catch (e) {
            console.warn(`⚠️ Failed to process folder ${folder}: ${e.message}`);
        }
    });

    // Sort alphabetically
    itemsList.sort((a, b) => a.name.localeCompare(b.name));

    fs.writeFileSync(path.join(OUTPUT_DIR, 'items.json'), JSON.stringify(itemsList));
    console.log(`\n✓ SUCCESS: Saved ${itemsList.length} items to items.json`);
    console.log(`  (Processed: ${processedCount}, Skipped: ${skippedCount})`);

} else {
    console.error(`ERROR: Could not find item folder at ${ITEM_DIR}`);
}