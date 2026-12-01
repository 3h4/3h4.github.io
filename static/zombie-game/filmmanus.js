// Manus till instruktionsfilmerna i 3D huset (max 1 minut var). Varje tagning: det som sägs och visas som bildtext,
// kamerans väg (nyckelbilder [läge, mål, synvinkel]), vilken animation som går (scen + simuleringstid) och köksstadiet.
// filmrost-sv.js skapar svenska repliker med Piper NST. Filmen använder den avkodade ljudlängden.
// Plasmas rader läses ur modelltallrikar.js (samma som fliken Skyltar).
import "./modelltallrikar.js";

const KX = 7.03, KZ = 14.7, k = (x, y, z) => [KX + x, y, KZ + z];
const P = globalThis.MODELLTALLRIKAR;
const och = a => a.length > 1 ? a.slice(0, -1).join(", ") + " och " + a[a.length - 1] : a[0];
const row = p => och(p.steps.map(s => s[3]));
const NAMES = ["Nils", "Wiktor", "Frida", "Aurora", "Albin", "Nora", "Emil", "Mats", "Bengt"];
const andEn = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
const rowEn = p => andEn(p.steps.map(s => s[3]));
const outEn = p => { const w = p.end.split(" ")[0]; return NAMES.includes(w) ? `${w} takes the finished plates to the buffert table.` : "Move the finished plate to the buffert table."; };
const ut = p => p.end.replace(/\.$/, "") + ".";

// Gemensamma kameravägar
const IN_ENTREN = [   // från tomten, in genom ytterdörren och vindfånget till entrén
  [[-17, 7, 27], [-3, 1.5, 18.09], 50],
  [[-8, 1.8, 18.09], [-2, 1.5, 18.09], 55],
  [[-2.6, 1.65, 18.09], [0, 1.45, 18.09], 64],
  [[-0.6, 1.65, 18.09], [2, 1.4, 18.09], 66],
];
const IN_HALLEN = [...IN_ENTREN, [[2.0, 2.25, 18.9], [4.6, 0.9, 16.4], 66]];   // högt, över köksraden
const DISKEN = [[k(1.6, 1.9, 3.7), k(-0.3, 1.0, 4.6), 66], [k(1.4, 1.85, 4.0), k(-0.3, 0.9, 4.6), 64]];   // inifrån köket mot dörren från hallen
// Från grinden genom entrén till stora salen.
const entrancePath = [
  [[-4, 8, 34], [0, 3.2, 17], 64],
  [[-16, 9, 23], [0, 2, 16], 57],
  [[-7, 2.2, 18.09], [-2, 1.5, 18.09], 60],
  [[-4.2, 1.65, 18.09], [-1, 1.5, 18.09], 65],
  [[-2.7, 1.65, 18.09], [0, 1.5, 18.09], 65],
  [[-1.35, 1.65, 18.09], [-1.4, 1.45, 16.3], 65],
  [[-1.45, 1.65, 15.1], [-1.35, 1.45, 13.95], 65],
  [[-1.45, 1.65, 13.95], [0.4, 1.45, 13.95], 66],
  [[0.55, 1.65, 13.95], [3.8, 1.25, 12.9], 66],
  [[3.5, 2.4, 14.15], [4.25, 0.95, 6], 70],
  [[4.25, 3.2, 14.15], [4.25, 0.8, 5.2], 72],
];

// Från ytterdörren rakt igenom serveringsrummets pardörr. En kvartscirkel leder
// sedan förbi buffertbordets östra ände och in genom öppningen till stora salen.
const servingRoomFlight = [
  entrancePath[3],
  ...[-2.7, -1.5, 0, 1.52, 2.45].map(x => [[x, 1.65, 18.09], [x + 3, 1.65, 18.09], 65]),
];
for (let i = 0; i <= 6; i++) {
  const angle = i * Math.PI / 12;
  const x = 3.6 + 1.8 * Math.sin(angle), z = 16.29 + 1.8 * Math.cos(angle);
  servingRoomFlight.push([[x, 1.65, z], [x + 3 * Math.cos(angle), 1.65, z - 3 * Math.sin(angle)], 65, i === 0 ? 1 : 0.6]);
}
servingRoomFlight.push([[5.4, 1.65, 14.55], [5.4, 1.65, 11.55], 65]);

// Anslut i rörelseriktningen och låt blicken möta salens mitt under uppstigningen.
const hallOrbit = Array.from({ length: 17 }, (_, i) => {
  const angle = Math.PI / 3 + i * Math.PI / 8;
  return [[4.25 + 2.85 * Math.sin(angle), 2.7, 8.6 + 4.35 * Math.cos(angle)], [4.25, 1.15, 8.6], 70];
});

// Håll både kameran och blicken på huvudingångens axel tills hallens pardörr är passerad.
const hostsEntrance = [-10, -6.5, -4.2, -2.6, -0.6, 1.0, 2.15].map(x =>
  [[x, 1.65, 18.09], [x + 4, 1.65, 18.09], 64]);
const buffetPickup = [
  [[3.8, 1.95, 13.9], [4.2, 1.05, 15.65], 64],
  [[4.2, 1.85, 14.15], [4.23, 0.95, 15.85], 62],
];

// Vy från halländen mot scenen, så att rad ett är till vänster i bild.
const rowOverview = [[[4.25, 3.1, 14.15], [4.25, 0.9, 8.5], 66]];
function rowAssignments(names) {
  return names.map((name, i) => ({
    row: i + 1, head: `Rad ${i + 1}`, headEn: `Row ${i + 1}`,
    say: `Rad ${i + 1}, ${name}.`, en: `Row ${i + 1}, ${name}.`, sim: 0, cam: rowOverview,
  }));
}

// Se värdarna och hela avlastningsbordet från salens öppning.
const clearingTableView = [
  [[5.05, 2.45, 13.45], [5.45, 1.15, 15.55], 68],
  [[5.15, 2.4, 13.65], [5.65, 1.12, 15.75], 68],
];

const entranceToRows = [hostsEntrance[0], ...servingRoomFlight, [[5.15, 2.15, 13.85], [4.85, 1.3, 10.1], 65], rowOverview[0]];
const rowsToBuffet = [[[3.55, 2.5, 13.35], [5.8, 1.35, 12.8], 65], ...buffetPickup];

export const FILMS = {
  rundtur: {
    name: "Directions", title: "Vägbeskrivning · Danmarks bygdegård", titleEn: "Directions · Danmarks bygdegård", shots: [
      { head: "Danmarks bygdegård", say: "Välkommen till Danmarks bygdegård! Med buss från Uppsala centralstation tar resan ungefär tolv minuter.", en: "Welcome to Danmarks bygdegård! By bus from Uppsala Central Station, the trip takes about twelve minutes.", min: 6, cam: [
        [[27, 8, 46], [4, 4.5, 14], 64], [[21, 6, 40], [4, 4.0, 14], 64]] },
      { head: "Danmarks kyrka · Buss 102", headEn: "Danmarks kyrka · Bus 102", say: "Kliv av buss hundratvå vid Danmarks kyrka, intill infarten.", en: "Get off bus one-oh-two at Danmarks kyrka, right by the entrance road.", min: 5, fly: true, cam: [
        [[17, 3.2, 38], [14, 1.9, 27.95], 62], [[15, 2.2, 33], [14, 1.8, 27.95], 62]] },
      { head: "Hemresan", headEn: "Return trip", say: "På hemvägen går bussen tillbaka till Uppsala centralstation.", en: "For the return trip, take the bus back to Uppsala Central Station.", min: 9, fly: true, cam: [
        // Fortsätt västerut längs vägen medan blicken går från hållplatsen till kyrksidan.
        [[11, 3.2, 32], [18, 2.3, 29], 64],
        [[6, 4.2, 31.7], [25, 4.1, 39], 64],
        [[0, 5.4, 31], [22, 4.5, 42], 65],
        [[-5, 7, 30], [8, 2.5, 35.6], 65]] },
      { head: "Huvudentrén", headEn: "Main entrance", say: "Innanför grinden ligger huvudentrén vid farstukvisten.", en: "Inside the gate is the main entrance, by the porch.", min: 10, fly: true, cam: [
        [[-10, 9.5, 28], [5, 5.2, 23], 65],
        [[-14, 11, 24], [4, 6.6, 14], 65],
        [[-14.5, 9, 20], [3, 6.4, 13], 65],
        [[-12, 4.7, 18.5], [-2, 2.1, 18.09], 64],
        entrancePath[2], entrancePath[3]] },
      { head: "Fördrink kl. 17", headEn: "Welcome drink at 5 pm", say: "Fortsätt rakt fram in i serveringsrummet. Här serveras fördrinken klockan fem. Sväng sedan vänster in i stora salen.", en: "Go straight into the serving room for the welcome drink at five. Then turn left into the great hall.", min: 10, cam: [
        ...servingRoomFlight.slice(0, 5),
        [[2.35, 1.65, 17.85], [3.7, 1.02, 16.9], 64],
        [[2.5, 1.65, 17.05], [3.7, 0.94, 16.85], 64, 2],
        [[2.65, 1.65, 16.05], [3.75, 0.95, 16.7], 64, 2],
        [[3.5, 1.65, 15.65], [4.5, 1.22, 15.4], 65],
        [[4.7, 1.65, 15.5], [5.4, 1.55, 14.15], 65],
        servingRoomFlight.at(-1)] },
      { head: "Stora salen", headEn: "Great hall", say: "Stora salen med scenen rakt fram. Tack!", en: "The great hall, with the stage straight ahead. Thank you!", min: 16, cam: [servingRoomFlight.at(-1), [[5.6, 2.05, 13.45], [5.2, 1.5, 10.1], 66], [[6.2, 2.45, 12.1], [4.8, 1.3, 8.9], 68], ...hallOrbit] },
    ],
  },
  heavy: {
    name: "Heavy lifters", title: "Heavy lifters · möblera om för dans", titleEn: "Heavy lifters · Preparing the hall for dancing",
    shots: [
      { say: "Heavy lifters, när sittningen är slut omkring halv nio är det dags att möblera om.", en: "Heavy lifters, when dinner ends around half past eight, rearrange the hall.", head: "Heavy lifters", min: 6, scen: "heavy", sim: 0, stage: "",
        cam: [
          ...[-10, -6.5, -4.2].map(x => [[x, 1.65, 18.09], [x + 3, 1.65, 18.09], 65]),
          ...servingRoomFlight.slice(1),
        ] },
      { say: "Först stolarna. Bär alla stolarna till sidorummet.", en: "Start with the chairs. Carry all the chairs to the side room.", head: "Sidorummet", headEn: "Side room", min: 7, sim: 0,
        cam: [servingRoomFlight.at(-1), [[5.55, 1.8, 12.5], [5.65, 1.45, 9.5], 65], [[6.4, 1.75, 5.6], [8.5, 1.3, 3.9], 64], [[8.1, 1.7, 3.9], [11, 1.2, 3.6], 66], [[10.4, 1.6, 4.15], [12.26, 0.95, 5.9], 64]] },
      { say: "Här står stolsvagnarna. Lyft haspen försiktigt när ni öppnar den. Det är en grovt svetsad stång.", en: "These are the chair trolleys. Lift the latch carefully when you open it. It is a roughly welded bar.", head: "Stolsvagnarna", headEn: "Chair trolleys", sim: 0,
        cam: [[[10.4, 1.6, 4.15], [12.26, 0.95, 5.9], 64], [[11.2, 1.4, 4.35], [12.26, 0.88, 5.9], 62]] },
      { say: "Torka av bord och stolar om de är smutsiga.", en: "Wipe the tables and chairs if they are dirty.", head: "Bord och stolar", headEn: "Tables and chairs", phase: [0, 0.55], fly: true,   // tillbaka ut genom pardörren och upp över salen
        cam: [[[9.4, 1.7, 3.85], [6, 1.2, 4.6], 66], [[7.6, 2.2, 3.9], [4, 0.5, 9], 64], [[5.0, 3.3, 3.7], [5.0, 0.3, 12], 64], [[0.8, 3.6, 5.0], [6.5, 0.3, 11], 64]] },
      { say: "Lägg stolarna på stolsvagnarna.", en: "Put the chairs on the chair trolleys.", head: "Till vagnarna", headEn: "To the trolleys", phase: [0.55, 1],
        cam: [[[7.65, 1.85, 3.85], [10, 1.35, 3.95], 65], [[9.25, 1.7, 3.85], [11.4, 1.2, 4.5], 65], [[10.2, 1.7, 4.7], [12.4, 0.95, 5.65], 66], [[10.8, 1.55, 4.55], [12.4, 0.9, 5.65], 64]] },
      { say: "Låt tre bord stå kvar i salen. Bär resten till samma sidorum och lägg dem på bordsvagnarna.", en: "Leave three tables in the hall. Take the rest to the same side room and put them on the table trolleys.", head: "Sedan borden", headEn: "Tables next", phase: [1, 3],
        cam: [[[10.85, 1.6, 4.1], [13.15, 0.95, 4.35], 64, 2], [[10.35, 1.65, 3.9], [13.15, 0.95, 4.35], 64, 2], [[9.3, 1.75, 3.85], [6.2, 1.35, 3.9], 65], [[7.7, 1.8, 3.85], [5.2, 1.2, 4.3], 65], [[4.25, 3.55, 3.3], [4.25, 0, 12.2], 62], [[2.5, 3.4, 3.4], [5.2, 0, 12.6], 64]] },
      { say: "Ställ upp tre bord på vänstersidan, sett mot scenen.", en: "Set up three tables on the left as you face the stage.", head: "Borden till vänster", headEn: "Tables on the left", min: 5.5, phase: [3, 4], cam: [
        [[4.25, 3.25, 14.1], [4.25, 0.7, 6.4], 73], [[4.25, 3.25, 14.1], [2.4, 0.7, 7.0], 70]] },
      { say: "Ta sedan ut en rad stolar och ställ dem på högersidan. Inga stolar mot dansgolvet.", en: "Then set out a row of chairs on the right. Keep the dance floor clear of chairs.", head: "Viloplatser till höger", headEn: "Seating on the right", min: 6, phase: [4, 4], cam: [
        [[4.25, 3.25, 14.1], [2.4, 0.7, 7.0], 70], [[4.25, 3.25, 14.1], [5.5, 0.7, 7.0], 72], [[4.25, 3.25, 14.1], [4.25, 0.7, 6.6], 76]] },
      { say: "Kvart i tolv städar ni undan allt. Lokalen ska vara klar kvart över tolv. Då går vi till bussen. Tack!", en: "Start clearing up at eleven forty-five. Have the hall ready by twelve fifteen, when we leave for the bus. Thank you!", head: "23.45", phase: [4, 4],
        cam: [[[4.25, 3.25, 14.1], [4.25, 0.7, 6.6], 76], [[4.25, 3.45, 13.2], [4.25, 0.6, 5.0], 72]] },   // drar sig lugnt bakåt, blicken mot scenen
    ],
  },

  solid: {
    name: "Team Solid", title: "Team Solid · tallriksvärdar", titleEn: "Team Solid · Plate service",
    shots: [
      { say: "Team Solid, ni är tallriksvärdar.", en: "Team Solid, you are the plate hosts.", head: "Team Solid", min: 5, scen: "solid", sim: 0, stage: "C", cam: entranceToRows },
      { say: "Var och en ansvarar för en rad. Sett mot scenen är rad ett längst till vänster.", en: "Each of you looks after one row. As you face the stage, row one is on your far left.", head: "Raderna", headEn: "Rows", sim: 0, cam: rowOverview },
      ...rowAssignments(["Hanna", "Sofia", "Daniel", "David", "Joar", "Alva"]),
      { say: "Hämta tallrikarna på buffertbordet, från salsidan, en i varje hand.", en: "Pick up the plates at the buffert table, from the hall side, one in each hand.", head: "Bufferten", headEn: "Buffert table", sim: [0, 40], fly: true, cam: rowsToBuffet },
      { say: "En tallrik med specialkostlapp går till gästen som står på lappen.", en: "A plate with a special diet note goes to the guest named on the note.", head: "Specialkost", headEn: "Special diets", sim: [40, 110], 
        fly: true, cam: [[[4.6, 1.85, 14.15], [4.99, 0.74, 15.8], 62], [[4.7, 1.7, 14.45], [4.99, 0.74, 15.8], 62]] },
      { say: "Bär ut förrätten från klockan fyra.", en: "Set out the starters from four o’clock.", head: "16.00 · Förrätten", headEn: "16.00 · Starter", sim: [110, 420], 
        fly: true, cam: [[[4.5, 2.15, 13.3], [6.4, 1.1, 14.0], 64], [[4.25, 2.5, 12.5], [5.7, 1.1, 9.5], 65]] },
      { say: "Kvart i sju tar ni bort förrättstallrikarna och ställer dem på avlastningsbordet. Bengt och Margareta visar var. Bär sedan ut huvudrätten.", en: "At a quarter to seven, clear the starter plates and put them on the clearing table. Bengt and Margareta will show you where. Then serve the main course.", head: "18.45 · Huvudrätten", headEn: "18.45 · Main course", sim: [420, 1000], stage: "E", 
        fly: true, cam: [[[5.9, 2.7, 13.95], [3.9, 1.05, 8.2], 64], [[5.4, 2.6, 13.95], [3.7, 1.05, 7.8], 64]] },
      { say: "Under pausen, från kvart i åtta till klockan åtta, tar ni bort huvudrättstallrikar och bestick.", en: "During the break, from a quarter to eight until eight, collect the main course plates and cutlery.", head: "19.45–20.00 · Paus", headEn: "19.45–20.00 · Break", scen: "solidClear", sim: [0, 22], stage: "F", 
        fly: true, cam: [[[5.9, 2.55, 12.9], [6.8, 1, 10.1], 64], [[5.9, 2.35, 12.5], [7, 1, 13.1], 64], [[5.2, 2.1, 13.4], [5.65, 1.05, 15.6], 64]] },
      { say: "Bär dem till avlastningsbordet.", en: "Take them to the clearing table.", head: "Avlastningsbordet", headEn: "Clearing table", sim: [22, 45], fly: true, cam: clearingTableView },
      { say: "Klockan åtta serverar ni efterrätten. När sittningen är slut omkring halv nio bär ni assietter och skedar till avlastningsbordet. Tack!", en: "At eight, serve dessert. When dinner ends around half past eight, take the dessert plates and spoons to the clearing table. Thank you!", head: "20.00 · Efterrätt / ca 20.30 · Avdukning", headEn: "20.00 · Dessert / approx. 20.30 · Clearing", sim: [45, 60],
        fly: true, cam: [[[5.32, 1.95, 14.5], [6.9, 1.1, 14.2], 64], [[5.1, 2.45, 13.6], [5.9, 1.1, 10.5], 65], [[4.6, 2.7, 13.45], [4.25, 0.9, 8.5], 66]] },
    ],
  },

  liquid: {
    name: "Team Liquid", title: "Team Liquid · glasvärdar", titleEn: "Team Liquid · Drinks service",
    shots: [
      { say: "Team Liquid, ni är dryckesvärdar.", en: "Team Liquid, you are drink hosts.", head: "Team Liquid", min: 5, scen: "liquid", sim: 0, stage: "G", cam: entranceToRows },
      { say: "Var och en ansvarar för en rad. Sett mot scenen är rad ett längst till vänster.", en: "Each of you looks after one row. As you face the stage, row one is on your far left.", head: "Raderna", headEn: "Rows", sim: 0, cam: rowOverview },
      ...rowAssignments(["Erik", "Klara", "Benjamin", "Olof", "Anna", "Elsa"]),
      { say: "Vinet står på buffertbordet. Bengt och Margareta visar er, och modellglas visar hur mycket.", en: "The wine stands on the buffert table. Bengt and Margareta will show you, and model glasses show how much.", head: "Vinet", headEn: "Wine", sim: 0, cam: rowsToBuffet },
      { say: "Servera två deciliter per glas för vitt och rött vin och en deciliter för dessertvin. För varje vinsort går ni en gång med alkohol och sedan en gång med alkoholfritt.", en: "Pour two decilitres per glass for white and red wine, and one decilitre for dessert wine. For each wine, go round once with alcohol, then once with the alcohol-free option.", head: "Flaskorna", headEn: "Bottles", sim: [0, 3], 
        cam: [[[4.6, 2.5, 12.3], [4.2, 0.75, 16.0], 64], [[4.4, 2.45, 12.7], [4.2, 0.75, 16.0], 64]] },
      { say: "Vitt vin klockan sex, så fort alla har satt sig.", en: "White wine at six, as soon as everyone is seated.", head: "18.00 · Vitt", headEn: "18.00 · White wine", sim: [3, 16], 
        cam: [[[4.7, 2.45, 13.95], [3.4, 1, 9], 64], [[4.25, 2.45, 13.95], [3.2, 1, 8.6], 64]] },
      { say: "Servera rött vin omkring tio i sju, när varmrätten är serverad. Det går bra att byta om någon vill.", en: "Serve red wine around ten to seven, once the main course is served. It is fine if someone wants to switch.", head: "Ca 18.50 · Rött vin", headEn: "Around 18.50 · Red wine", sim: [16, 45], 
        cam: [[[2.6, 2.6, 3.3], [4.1, 1, 8.1], 65], [[3.3, 2.5, 3.4], [4.25, 1, 9.0], 65]] },
      { say: "Under pausen från kvart i åtta till åtta bär ni tomma vitvins- och rödvinsglas till avlastningsbordet.", en: "During the break from a quarter to eight until eight, take the empty white and red wine glasses to the clearing table.", head: "19.45–20.00 · Paus", headEn: "19.45–20.00 · Break", scen: "liquidClear", sim: [0, 22], stage: "F", 
        cam: [[[7.6, 3.4, 6.0], [3.5, 0.3, 13.5], 64], [[4.25, 2.7, 7.0], [4.4, 0.6, 16.0], 62]] },
      { say: "Servera dessertvinet tio över åtta, när efterrätten är utdelad. Omkring tjugo över åtta bär ni ut kaffetermosarna.", en: "Serve dessert wine at ten past eight, once dessert is on the tables. Around twenty past eight, bring out the coffee flasks.", head: "Dessertvin", headEn: "Dessert wine", scen: "coffee", sim: [0, 24], 
        cam: [[[4.25, 3.0, 9.0], [4.4, 0.6, 15], 62], [[1.0, 3.2, 13.6], [5.2, 0.4, 5.0], 64]] },
      { say: "När sittningen är slut omkring halv nio bär ni dessertvinglas och kaffekoppar till avlastningsbordet. Tack!", en: "When dinner ends around half past eight, take the dessert wine glasses and coffee cups to the clearing table. Thank you!", head: "Avlastningsbordet", headEn: "Clearing table", scen: "liquidClear", sim: [22, 50], cam: clearingTableView },
    ],
  },

  plasma: {
    name: "Team Plasma", title: "Team Plasma · köket", titleEn: "Team Plasma · Kitchen",
    shots: [
      { say: "Team Plasma! Var i köket klockan fyra. Bengt och Margareta visar er.", en: "Team Plasma! Be in the kitchen at four. Bengt and Margareta will guide you.", head: "16.00", min: 8, scen: "plasma", sim: 0, stage: "A",
        cam: [[[24, 5, 17], [10, 1.5, 14.1], 50], [[14, 1.75, 14.12], [9.5, 1.5, 14.12], 56], [[10.4, 1.7, 14.12], [8.9, 1.4, 14.3], 66], [[8.95, 1.7, 14.3], [8.9, 1.2, 16.5], 66], [[8.95, 1.75, 15.6], [9.6, 0.9, 20.8], 66]] },
      { say: "Fäll ut serveringsbordet helt och flytta pianot. Ställ upp tallriksbordet, avlastningsbordet och buffertbordet. Ta fram tallrikarna.", en: "Extend the serving table fully and move the piano. Set up the plate table, side table and buffert table. Bring out the plates.", head: "Extrabord", headEn: "Extra tables", stage: "B", sim: 0, fly: true,   // genom köksdörren ut i hallen
        cam: [[k(1.4, 1.75, 3.2), k(0.5, 1.2, 4.6), 66], [k(0.6, 1.7, 4.58), k(-1.5, 1.2, 4.6), 66], [k(-0.6, 1.75, 4.58), k(-2.5, 1.0, 3.5), 68], [k(-1.3, 2.2, 5.9), k(-2.2, 0.7, 1.4), 70]] },
      { say: `Stå på entrésidan och skicka tallriken mot salen: ${row(P[0])}. ${ut(P[0])}`, en: `Stand on the entrance side and pass each starter towards the hall: ${rowEn(P[0])}. ${outEn(P[0])}`, head: "16.00 · Förrätten", headEn: "16.00 · Starter", stage: "C", sim: 0, fly: true,
        cam: [[k(-1.0, 2.2, 5.6), k(-3.4, 0.75, 3.0), 64], [k(-0.7, 2.15, 5.0), k(-3.5, 0.75, 2.8), 62]] },
      { say: "Ta undan extraborden. Lägg fram snittarna med skyltar och häll upp sparkling tea innan gästerna kommer klockan fem.", en: "Put the extra tables away. Label the canapés and pour the sparkling tea before guests arrive at five.", head: "17.00 · Fördrink", headEn: "17.00 · Welcome drinks", stage: "D", sim: 0, fly: true,   // runt bordets norra ände till entrésidan
        cam: [[k(-0.8, 2.3, 1.2), k(-3.1, 0.75, 2.4), 64], [k(-3.0, 2.3, 0.35), k(-3.1, 0.75, 2.8), 62], [k(-5.0, 1.95, 1.2), k(-3.0, 0.75, 3.6), 60]] },
      { say: `Ställ upp extraborden igen klockan 18.40. Varmrätten: ${row(P[1])}. ${ut(P[1])}`, en: `Set up the extra tables again at six forty. For the main course: ${rowEn(P[1])}. ${outEn(P[1])}`, head: "18.40 · Varmrätten", headEn: "18.40 · Main course", stage: "E", sim: 0, fly: true,
        cam: [[k(-3.1, 2.3, 0.35), k(-3.3, 0.8, 2.6), 64], [k(-0.6, 2.35, 1.6), k(-3.4, 0.75, 3.0), 64], [k(-1.2, 2.3, 4.6), k(-3.6, 0.75, 2.4), 64]] },
      { say: "Följ modelltallriken. Gör specialkosten först, märk tallrikarna och ställ dem för sig på bufferten.", en: "Follow the sample plate. Prepare special diets first, label the plates and set them apart on the buffert table.", head: "Specialkost", headEn: "Special diets", stage: "E", sim: 0, fly: true,
        cam: [[k(-2.2, 2.3, 2.6), k(-2.1, 0.72, 1.3), 64], [k(-2.25, 2.05, 0.4), k(-2.0, 0.72, 1.3), 64]] },
      { say: `Lägg upp efterrätten under pausen kvart i åtta, så att den kan bäras ut klockan åtta. ${row(P[2])}. ${ut(P[2])} Tack!`, en: `Plate the desserts during the break at a quarter to eight, ready to serve at eight. ${rowEn(P[2])}. ${outEn(P[2])} Thank you!`, head: "19.45 · Uppläggning av efterrätten", headEn: "19.45 · Plating dessert", stage: "F", sim: 0, fly: true,
        cam: [[k(-2.0, 2.35, 0.6), k(-3.2, 0.75, 2.6), 62], [k(-0.5, 2.35, 1.6), k(-3.4, 0.75, 3.2), 62], [k(-0.5, 2.3, 3.2), k(-3.4, 0.75, 3.2), 62], [k(-0.8, 2.1, 5.0), k(-3.5, 0.75, 3.4), 62]] },
    ],
  },

  kaffe: {
    name: "Kaffe och te", title: "Kaffe och te · Bengt och Margareta", titleEn: "Coffee and tea · Bengt and Margareta",
    shots: [
      { say: "Bengt och Margareta, ni ansvarar för kaffe och te.", en: "Bengt and Margareta, you’re in charge of coffee and tea.", head: "Kaffe och te", headEn: "Coffee and tea", min: 8, scen: "coffee", sim: 0, stage: "F",
        cam: [...IN_HALLEN.slice(0, 4), [[3.0, 1.9, 20.6], [7.4, 1.1, 19.3], 62]] },
      { say: "Sätt ett alarm till halv åtta och börja brygga då.", en: "Set an alarm for half past seven and start brewing then.", head: "19.30", sim: 0, fly: true,   // in genom köksdörren till bryggarna
        cam: [[[6.3, 1.75, 19.28], [8.5, 1.3, 19.6], 64], [[7.7, 1.7, 19.28], [8.6, 1.1, 20.6], 64], [k(1.2, 1.6, 5.0), k(1.55, 1.0, 6.2), 58]] },
      { say: "Använd båda bryggarna och brygg i omgångar.", en: "Use both coffee makers and brew in batches.", head: "Bryggarna", headEn: "Coffee makers", sim: 0, fly: true,
        cam: [[k(2.0, 1.5, 5.1), k(1.4, 1.0, 6.2), 54], [k(1.9, 1.7, 4.6), k(0.9, 1.4, 6.0), 58]] },
      { say: "Termosarna ligger ovanpå kylen. Fyll dem med kaffe och koka vatten till te.", en: "The flasks are on top of the fridge. Fill them with coffee and boil water for tea.", head: "Termosarna", headEn: "Coffee flasks", sim: [0, 14],
        cam: [[k(1.65, 1.75, 4.62), k(1.1, 1.65, 5.85), 62], [[7.8, 1.75, 19.28], [5.65, 1.55, 19.2], 64], [[6.4, 1.75, 19.28], [5.5, 1.45, 16.8], 64], [[5.5, 1.85, 17.0], [5.3, 1.4, 14.6], 64], [[5.4, 1.85, 15.35], [5.3, 1.45, 13.0], 64], [[5.25, 1.9, 14.4], [4.9, 1.3, 11.6], 64]] },
      { say: "Tjugo över åtta bär Team Liquid ut termosarna, direkt efter dessertvinet. Tack!", en: "At eight twenty, Team Liquid takes out the flasks, just after serving dessert wine. Thank you!", head: "20.20 · Team Liquid", headEn: "20.20 · Team Liquid", sim: [14, 32], fly: true,
        cam: [[[2.0, 3.2, 12.5], [5.2, 0.4, 6], 64], [[4.25, 3.4, 14.2], [4.25, 0.4, 4.5], 64]] },
    ],
  },
};
