const mongoose = require('mongoose');
require('./server/models/Gym');

const Gym = mongoose.model('Gym');

// 150 comuni italiani principali
const comuni = [
    // Lombardia (10)
    { nome: "Milano", lat: 45.4642, lng: 9.1900 },
    { nome: "Bergamo", lat: 45.6983, lng: 9.6773 },
    { nome: "Brescia", lat: 45.5416, lng: 10.2118 },
    { nome: "Monza", lat: 45.5845, lng: 9.2744 },
    { nome: "Como", lat: 45.8081, lng: 9.0852 },
    { nome: "Varese", lat: 45.8206, lng: 8.8250 },
    { nome: "Pavia", lat: 45.1847, lng: 9.1582 },
    { nome: "Cremona", lat: 45.1333, lng: 10.0228 },
    { nome: "Mantova", lat: 45.1564, lng: 10.7914 },
    { nome: "Lecco", lat: 45.8536, lng: 9.3931 },

    // Piemonte (10)
    { nome: "Torino", lat: 45.0703, lng: 7.6869 },
    { nome: "Alessandria", lat: 44.9133, lng: 8.6153 },
    { nome: "Asti", lat: 44.9008, lng: 8.2064 },
    { nome: "Cuneo", lat: 44.3841, lng: 7.5426 },
    { nome: "Novara", lat: 45.4469, lng: 8.6219 },
    { nome: "Verbania", lat: 45.9214, lng: 8.5514 },
    { nome: "Vercelli", lat: 45.3206, lng: 8.4186 },
    { nome: "Biella", lat: 45.5629, lng: 8.0583 },
    { nome: "Ivrea", lat: 45.4658, lng: 7.8756 },
    { nome: "Moncalieri", lat: 45.0000, lng: 7.6833 },

    // Veneto (10)
    { nome: "Venezia", lat: 45.4408, lng: 12.3155 },
    { nome: "Verona", lat: 45.4384, lng: 10.9916 },
    { nome: "Padova", lat: 45.4064, lng: 11.8768 },
    { nome: "Vicenza", lat: 45.5455, lng: 11.5354 },
    { nome: "Treviso", lat: 45.6669, lng: 12.2430 },
    { nome: "Rovigo", lat: 45.0703, lng: 11.7900 },
    { nome: "Belluno", lat: 46.1388, lng: 12.2166 },
    { nome: "Bassano del Grappa", lat: 45.7669, lng: 11.7344 },
    { nome: "Mestre", lat: 45.4953, lng: 12.2417 },
    { nome: "Chioggia", lat: 45.2189, lng: 12.2783 },

    // Lazio (10)
    { nome: "Roma", lat: 41.9028, lng: 12.4964 },
    { nome: "Latina", lat: 41.4677, lng: 12.9036 },
    { nome: "Frosinone", lat: 41.6400, lng: 13.3508 },
    { nome: "Rieti", lat: 42.4025, lng: 12.8617 },
    { nome: "Viterbo", lat: 42.4173, lng: 12.1078 },
    { nome: "Civitavecchia", lat: 42.0942, lng: 11.7961 },
    { nome: "Tivoli", lat: 41.9626, lng: 12.7972 },
    { nome: "Anzio", lat: 41.4500, lng: 12.6333 },
    { nome: "Velletri", lat: 41.6867, lng: 12.7783 },
    { nome: "Fiumicino", lat: 41.7694, lng: 12.2381 },

    // Campania (10)
    { nome: "Napoli", lat: 40.8518, lng: 14.2681 },
    { nome: "Salerno", lat: 40.6824, lng: 14.7681 },
    { nome: "Caserta", lat: 41.0732, lng: 14.3329 },
    { nome: "Avellino", lat: 40.9142, lng: 14.7906 },
    { nome: "Benevento", lat: 41.1297, lng: 14.7828 },
    { nome: "Pompei", lat: 40.7461, lng: 14.4989 },
    { nome: "Sorrento", lat: 40.6264, lng: 14.3758 },
    { nome: "Pozzuoli", lat: 40.8272, lng: 14.1217 },
    { nome: "Castellammare di Stabia", lat: 40.7025, lng: 14.4850 },
    { nome: "Torre del Greco", lat: 40.7886, lng: 14.3681 },

    // Sicilia (10)
    { nome: "Palermo", lat: 38.1157, lng: 13.3615 },
    { nome: "Catania", lat: 37.5079, lng: 15.0830 },
    { nome: "Messina", lat: 38.1938, lng: 15.5540 },
    { nome: "Siracusa", lat: 37.0755, lng: 15.2866 },
    { nome: "Ragusa", lat: 36.9269, lng: 14.7256 },
    { nome: "Trapani", lat: 38.0176, lng: 12.5365 },
    { nome: "Agrigento", lat: 37.3110, lng: 13.5765 },
    { nome: "Caltanissetta", lat: 37.4908, lng: 14.0628 },
    { nome: "Enna", lat: 37.5671, lng: 14.2792 },
    { nome: "Marsala", lat: 37.7978, lng: 12.4358 },

    // Emilia-Romagna (10)
    { nome: "Bologna", lat: 44.4949, lng: 11.3426 },
    { nome: "Modena", lat: 44.6471, lng: 10.9252 },
    { nome: "Parma", lat: 44.8015, lng: 10.3279 },
    { nome: "Reggio Emilia", lat: 44.6989, lng: 10.6297 },
    { nome: "Ravenna", lat: 44.4184, lng: 12.2035 },
    { nome: "Ferrara", lat: 44.8381, lng: 11.6198 },
    { nome: "Rimini", lat: 44.0678, lng: 12.5695 },
    { nome: "Piacenza", lat: 45.0526, lng: 9.6924 },
    { nome: "Forlì", lat: 44.2225, lng: 12.0408 },
    { nome: "Cesena", lat: 44.1397, lng: 12.2431 },

    // Toscana (10)
    { nome: "Firenze", lat: 43.7696, lng: 11.2558 },
    { nome: "Pisa", lat: 43.7228, lng: 10.4017 },
    { nome: "Livorno", lat: 43.5485, lng: 10.3106 },
    { nome: "Siena", lat: 43.3188, lng: 11.3308 },
    { nome: "Arezzo", lat: 43.4632, lng: 11.8796 },
    { nome: "Grosseto", lat: 42.7638, lng: 11.1139 },
    { nome: "Prato", lat: 43.8777, lng: 11.0955 },
    { nome: "Pistoia", lat: 43.9333, lng: 10.9167 },
    { nome: "Lucca", lat: 43.8376, lng: 10.4950 },
    { nome: "Massa", lat: 44.0366, lng: 10.1411 },

    // Puglia (10)
    { nome: "Bari", lat: 41.1171, lng: 16.8719 },
    { nome: "Taranto", lat: 40.4762, lng: 17.2403 },
    { nome: "Foggia", lat: 41.4621, lng: 15.5444 },
    { nome: "Lecce", lat: 40.3515, lng: 18.1750 },
    { nome: "Brindisi", lat: 40.6384, lng: 17.9445 },
    { nome: "Andria", lat: 41.2270, lng: 16.2958 },
    { nome: "Barletta", lat: 41.3208, lng: 16.2814 },
    { nome: "Trani", lat: 41.2775, lng: 16.4167 },
    { nome: "Monopoli", lat: 40.9538, lng: 17.3025 },
    { nome: "Altamura", lat: 40.8267, lng: 16.5525 },

    // Calabria (8)
    { nome: "Reggio Calabria", lat: 38.1113, lng: 15.6619 },
    { nome: "Catanzaro", lat: 38.9097, lng: 16.5878 },
    { nome: "Cosenza", lat: 39.2986, lng: 16.2522 },
    { nome: "Crotone", lat: 39.0803, lng: 17.1272 },
    { nome: "Vibo Valentia", lat: 38.6756, lng: 16.1019 },
    { nome: "Lamezia Terme", lat: 38.9656, lng: 16.3097 },
    { nome: "Rende", lat: 39.3333, lng: 16.1833 },
    { nome: "Gioia Tauro", lat: 38.4256, lng: 15.8969 },

    // Sardegna (8)
    { nome: "Cagliari", lat: 39.2238, lng: 9.1217 },
    { nome: "Sassari", lat: 40.7259, lng: 8.5594 },
    { nome: "Olbia", lat: 40.9237, lng: 9.4964 },
    { nome: "Nuoro", lat: 40.3211, lng: 9.3303 },
    { nome: "Oristano", lat: 39.9042, lng: 8.5914 },
    { nome: "Quartu Sant'Elena", lat: 39.2408, lng: 9.1794 },
    { nome: "Alghero", lat: 40.5586, lng: 8.3158 },
    { nome: "Carbonia", lat: 39.1667, lng: 8.5167 },

    // Liguria (7)
    { nome: "Genova", lat: 44.4056, lng: 8.9463 },
    { nome: "La Spezia", lat: 44.1025, lng: 9.8244 },
    { nome: "Savona", lat: 44.3076, lng: 8.4814 },
    { nome: "Imperia", lat: 43.8878, lng: 8.0278 },
    { nome: "Sanremo", lat: 43.8167, lng: 7.7747 },
    { nome: "Rapallo", lat: 44.3497, lng: 9.2289 },
    { nome: "Chiavari", lat: 44.3167, lng: 9.3167 },

    // Friuli-Venezia Giulia (5)
    { nome: "Trieste", lat: 45.6495, lng: 13.7768 },
    { nome: "Udine", lat: 46.0631, lng: 13.2345 },
    { nome: "Pordenone", lat: 45.9564, lng: 12.6597 },
    { nome: "Gorizia", lat: 45.9411, lng: 13.6222 },
    { nome: "Monfalcone", lat: 45.8075, lng: 13.5333 },

    // Trentino-Alto Adige (5)
    { nome: "Trento", lat: 46.0664, lng: 11.1257 },
    { nome: "Bolzano", lat: 46.4983, lng: 11.3548 },
    { nome: "Rovereto", lat: 45.8900, lng: 11.0383 },
    { nome: "Merano", lat: 46.6692, lng: 11.1603 },
    { nome: "Bressanone", lat: 46.7167, lng: 11.6556 },

    // Marche (6)
    { nome: "Ancona", lat: 43.6158, lng: 13.5189 },
    { nome: "Pesaro", lat: 43.9094, lng: 12.9130 },
    { nome: "Ascoli Piceno", lat: 42.8542, lng: 13.5756 },
    { nome: "Macerata", lat: 43.2994, lng: 13.4531 },
    { nome: "Fano", lat: 43.8414, lng: 13.0181 },
    { nome: "Jesi", lat: 43.5228, lng: 13.2444 },

    // Umbria (5)
    { nome: "Perugia", lat: 43.1107, lng: 12.3908 },
    { nome: "Terni", lat: 42.5633, lng: 12.6431 },
    { nome: "Foligno", lat: 42.9564, lng: 12.7044 },
    { nome: "Città di Castello", lat: 43.4567, lng: 12.2394 },
    { nome: "Spoleto", lat: 42.7333, lng: 12.7333 }
];

const prefissi = [
    "Fit", "Power", "Iron", "Strong", "Active", "Dynamic", "Energy", "Extreme",
    "Perfect", "Top", "Elite", "Premium", "Max", "Super", "Mega", "Ultra",
    "Gold", "Silver", "Platinum", "Diamond", "Olympus", "Sparta", "Gladiator",
    "Warrior", "Champion", "Victory", "Wellness", "Body", "Muscle", "Athletic"
];

const suffissi = [
    "Gym", "Fitness", "Club", "Center", "Studio", "Arena", "Zone", "Point",
    "Lab", "Factory", "Temple", "Palace", "House", "World", "Station", "Academy"
];

const amenitiesPool = [
    'Pesi Liberi', 'Cardio', 'Spogliatoi', 'Sauna', 'WiFi', 'Parcheggio',
    'Personal Training', 'Corsi Gruppo', 'CrossFit', 'Functional Training',
    'Piscina', 'Spa', 'Massaggi', 'Yoga', 'Pilates', 'Spinning',
    'Box', 'MMA', 'Kick boxing', 'Danza', 'Zumba', 'TRX',
    'Kettlebell', 'HIIT', 'Circuit Training', 'Powerlifting', 'Bodybuilding',
    'Nutrizione', 'Bar', 'Solarium', 'Crioterapia'
];

function generaNomePalestra() {
    const tipo = Math.random();
    if (tipo < 0.6) {
        const prefisso = prefissi[Math.floor(Math.random() * prefissi.length)];
        const suffisso = suffissi[Math.floor(Math.random() * suffissi.length)];
        return `${prefisso} ${suffisso}`;
    } else {
        const comuni_nomi = ["Cittadella", "Centro", "Park", "Village", "Club", "Sporting"];
        const nome = comuni_nomi[Math.floor(Math.random() * comuni_nomi.length)];
        const suffisso = suffissi[Math.floor(Math.random() * suffissi.length)];
        return `${nome} ${suffisso}`;
    }
}

function generaRating() {
    // Genera rating arrotondato a 0.5: 3.5, 4.0, 4.5, 5.0
    const ratings = [3.5, 4.0, 4.5, 5.0];
    return ratings[Math.floor(Math.random() * ratings.length)];
}

function generaAmenities() {
    const numAmenities = 4 + Math.floor(Math.random() * 6); // 4-9 amenities
    const shuffled = [...amenitiesPool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, numAmenities);
}

function generaOrari() {
    const orariPossibili = [
        { open: '06:00', close: '22:00' },
        { open: '07:00', close: '23:00' },
        { open: '06:30', close: '21:30' },
        { open: '05:00', close: '24:00' },
        { open: '07:00', close: '21:00' },
        { open: '06:00', close: '23:00' },
        { open: '05:30', close: '23:30' }
    ];
    return orariPossibili[Math.floor(Math.random() * orariPossibili.length)];
}

async function seedGyms() {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/myworkoutplan');
        console.log('✅ Connected to MongoDB\n');

        await Gym.deleteMany({});
        console.log('🗑️ Palestre esistenti cancellate\n');

        const palestre = [];

        for (const comune of comuni) {
            const numPalestre = Math.random() > 0.6 ? 2 : 1; // 40% di 2 palestre

            for (let i = 0; i < numPalestre; i++) {
                const latOffset = (Math.random() - 0.5) * 0.02;
                const lngOffset = (Math.random() - 0.5) * 0.02;

                palestre.push({
                    name: `${generaNomePalestra()} ${comune.nome}`,
                    location: {
                        lat: comune.lat + latOffset,
                        lng: comune.lng + lngOffset,
                        address: `Via ${['Roma', 'Garibaldi', 'Mazzini', 'Cavour', 'Verdi', 'Dante'][Math.floor(Math.random() * 6)]} ${Math.floor(Math.random() * 200) + 1}, ${comune.nome}`
                    },
                    rating: generaRating(),
                    openingHours: generaOrari(),
                    amenities: generaAmenities()
                });
            }
        }

        console.log(`📋 Creazione di ${palestre.length} palestre...\n`);

        const batchSize = 100;
        for (let i = 0; i < palestre.length; i += batchSize) {
            const batch = palestre.slice(i, i + batchSize);
            await Gym.insertMany(batch);
            console.log(`   ✓ Inserite ${Math.min(i + batchSize, palestre.length)}/${palestre.length}`);
        }

        console.log('\n' + '='.repeat(60));
        console.log('✅ PALESTRE CREATE CON SUCCESSO!');
        console.log('='.repeat(60));
        console.log(`\n📊 STATISTICHE:`);
        console.log(`   • Totale palestre: ${palestre.length}`);
        console.log(`   • Comuni coperti: ${comuni.length}`);
        console.log(`   • Media: ${(palestre.length / comuni.length).toFixed(2)} palestre/comune`);
        console.log('\n💡 Vai su "Trova Palestre" per vederle sulla mappa!\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

seedGyms();
