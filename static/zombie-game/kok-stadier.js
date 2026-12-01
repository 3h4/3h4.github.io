// Köksstadierna A–G i köket och hallen: fällbord, mat, tallrikar, vin, stationer och Team Plasma.
// Används av 3D köket (kok-3d.html) och 3D huset (hus-3d.html), så att ändringar syns i båda.
// Koordinater som i kok-modell.js (köket x 0–3, z 0–6,4; hallen x −5,5–0). parent: gruppen som köksmodellen ligger i.
// Team Plasmas rader (vem, ordning, redskap, vem som för ut) kommer från modelltallrikar.js, samma som fliken Skyltar.
// K: det buildKitchen returnerar. showAlt(nyckel) bygger stadiet och returnerar beskrivningen som HTML ("" för inget stadium).
import "./modelltallrikar.js";
const PLATES = { forratt: globalThis.MODELLTALLRIKAR[0], varmratt: globalThis.MODELLTALLRIKAR[1], efterratt: globalThis.MODELLTALLRIKAR[2] };
const PLASMA_NAMES = ["Nils", "Wiktor", "Frida", "Aurora", "Albin", "Nora", "Emil", "Mats", "Bengt"];
// vem som för ut den färdiga tallriken (första ordet i skyltens sista rad, om det är ett namn)
export const plateCarrier = course => { const w = PLATES[course].end.split(" ")[0]; return PLASMA_NAMES.includes(w) ? w : null; };
const NUM = ["", "En", "Två", "Tre", "Fyra", "Fem", "Sex", "Sju"];
export const rowCaption = course => { const p = PLATES[course];
  return `${NUM[p.steps.length]} i rad: ${p.steps.map(([w, , , who]) => `${who} (${w.toLowerCase()})`).join(" → ")}. ${p.end}. Specialkosttallrikarna görs först.`; };
export function kitchenStages(THREE, K, parent, opts = {}) {
  const { std, M, B, textSprite, wallSign, items } = K;
  // ---------- Alternativ för uppläggning: stationer, flödespilar och var Team Plasma står
  const C = { line: 0xc0392b, prep: 0xb7950b, dirty: 0x7f8c8d, pass: 0x16a085, warm: 0xe67e22, drink: 0x2e86c1 };
  const hex = c => "#" + c.toString(16).padStart(6, "0");
  const SPOT = {   // [x, z, w, d, ovansida]
    oven: [2.2, 0.25, 0.8, 0.85, 1.53], hob: [0.75, 0, 0.6, 0.6, 0.91], table: [2.3, 1.1, 0.7, 2.3, 0.9], east: [2.4, 4.6, 0.6, 1.2, 0.9],
    south: [0.6, 5.8, 2.4, 0.6, 0.9], corner: [0, 5.8, 0.6, 0.6, 0.9], outlet: [0, 0, 0.7, 1.9, 0.9], drain: [0, 2.63, 0.7, 0.62, 0.9],
    sink: [0, 3.25, 0.7, 0.65, 0.9], hall: [-3.70, 1.70, 1.18, 3.15, 0.74],
    plateT: [-3.70, 4.85, 1.82, 0.75, 0.73], backT: [-0.85, 0.45, 0.75, 1.82, 0.73],
    inA: [0.72, 0.12, 0.75, 1.82, 0.73], inB: [0.72, 1.94, 0.75, 1.82, 0.73],
    passA: [-1.65, 1.2, 0.75, 1.82, 0.73], passB: [-1.65, 3.02, 0.75, 1.82, 0.73],
    hallA: [-3.70, 1.70, 1.18, 1.05, 0.74], hallB: [-3.70, 2.75, 1.18, 1.05, 0.74], hallC: [-3.70, 3.80, 1.18, 1.05, 0.74],
  };
  const TABLES3 = [[-3.70, 4.85, 1.82, 0.75], [-0.85, 0.45, 0.75, 1.82], [-3.70, 0.95, 1.82, 0.75]];   // tallriksbord, avlastning, buffert
  const KISTA_FLYTT = { "Kista": [0.87, 4.85, -Math.PI / 2],   // vrids och ställs mot västra väggen i hallens norra del
    "Piano": [-5.52, 0, 7.15, Math.PI] };   // till hallens motsatta (västra) vägg, söder om dörren från entrén, så att påfyllningsbordet får plats
  const SERVE_PRO = ["Raden står på entrésidan och skickar tallriken mot salen, inga korsande vägar", "Var och en lägger på en sak", "Mats står på köksidan och fyller på från avlastningen", "Bufferten mot salen: Team Solid hämtar därifrån"];
  const ALTS = {
    A: { name: "A · Utgångsläge", cap: "Som lokalen ser ut när vi kommer. De tre fällborden står ihopfällda i trappuppgången.",
      st: [], flow: [], solid: [], people: [], props: g => foldedTables(g), view: "Utgångsläge",
      pro: ["Serveringsbordet, allmogeskåpet och kistan står på sina vanliga platser", "Tre fällbord à 182 × 75 cm hämtas från trappuppgången i nästa steg"], con: [] },
    B: { name: "B · Borden ställs ut", cap: "Tre fällbord ställs ut runt serveringsbordet. Kistan flyttas till västra väggen.",
      tables: TABLES3, move: KISTA_FLYTT,
      st: [["hall", C.line, "", "Serveringsbordet: uppläggning"], ["plateT", C.prep, "", "Tallriksbord"], ["backT", C.prep, "", "Avlastning"], ["buf", C.pass, "", "Buffert"]],
      flow: [], solid: [], people: [], view: "Kök + hall",
      pro: ["Tallriksbordet hörn i hörn med serveringsbordets södra ände", "Bufferten hörn i hörn med den norra änden, mot salen", "Avlastningen längs köksväggen norr om köksdörren", "Kistan flyttas undan så att det blir fritt bakom raden"],
      con: ["Serveringsbordet står kvar; flytta det bara om det behövs mer gångutrymme", "Gången från köket går runt tallriksbordet längs södra väggen (ca 80 cm)"] },
    C: { name: "C · Förrätt", cap: rowCaption("forratt"),
      tables: TABLES3, move: KISTA_FLYTT,
      st: [["plateT", C.prep, "", "Tallrikstravar"], ["backT", C.prep, "", "Avlastning: påfyllning"], ["drinks", C.drink, "", "Vin i kartonger"], ["sousvide", C.warm, "", "Sous vide: fläsket i badet"]],
      flow: [], solid: [], people: [], props: g => servingProps(g, "forratt"),   // ingen kameraförflyttning
      pro: SERVE_PRO, con: ["Allt är kallt: lax och sås står i kylen till strax före", "Vitt vin serveras till förrätten"] },
    D: { name: "D · Fördrink & snittar", cap: "Duk på serveringsbordet. Välkomstdrinken (sparkling tea) i glas närmast salen, sedan de tre snittarna på brickor med en skylt vid varje.",
      st: [], flow: [], solid: [], people: [], props: g => welcomeTable(g), view: "Fördrinken",
      pro: ["Linneduk över hela serveringsbordet", "Sparkling tea hälls upp i glas kl. 17.00 och ställs närmast salen", "Tre brickor: fröknäcke med ostkräm och fikonmarmelad · tjockbulla med Gustavskorv och inlagd gurka · smördeg med getost, spenat, solrosfrön och honung", "En skylt per snittsort och en för välkomstdrinken (fliken Skyltar)"],
      con: ["Bordet rymmer inte alla 96 glas på en gång – fyll på från köket", "Snittarna ska vara undanplockade innan förrättsraden ställs upp på bordet"] },
    E: { name: "E · Huvudrätt", cap: rowCaption("varmratt"),
      tables: TABLES3, move: KISTA_FLYTT,
      st: [["oven", C.warm, "", "Ugn: terrin & fläsk hålls varma"], ["plateT", C.prep, "", "Tallrikstravar"], ["backT", C.prep, "", "Avlastning: nästa plåtar & påfyllning"], ["sink", C.dirty, "", "Förrättsdisk"], ["outlet", C.prep, "", ""], ["drinks", C.drink, "", "Vin i kartonger"], ["sousvide", C.warm, "", "Sous vide: fläsket i badet"]],
      flow: [], solid: [], people: [], props: g => servingProps(g, "varmratt"), view: "Serveringsbordet",
      pro: [...SERVE_PRO, "Det varma läggs på sist, så maten är varm när den bärs ut", "Specialkosten läggs upp först (lapp på tallriken), sedan de vanliga"],
      con: ["Bygdegården har bara två ugnsplåtar med lock – ta med egna bleck (GN 1/1)", "Ca 63 cm per person – Nils står vid buffertbordets västra ände", "Borden är 73–74 cm höga – lågt att stå böjd över"] },
    F: { name: "F · Efterrätt", cap: rowCaption("efterratt") + " De tre fällborden står kvar.",
      tables: TABLES3, move: KISTA_FLYTT,
      st: [["hob", C.warm, "", "Vaniljsås hålls varm"], ["drinks", C.drink, "", "Vin i kartonger: dessertvin"], ["coffee", C.warm, "", "Kaffe & te: bryggarna + termosar"], ["sink", C.dirty, "", "Varmrättsdisk"]],
      flow: [], solid: [], people: [], props: g => servingProps(g, "efterratt"), view: "Serveringsbordet",
      pro: ["Assietterna står på tallriksbordet vid serveringsbordets södra ände, de färdiga på buffertbordet – Team Solid hämtar där", "De tre fällborden står kvar efter varmrätten – de fälls ihop först vid avdukningen", "Mats lägger påfyllning på avlastningen: kaka från kylen, vaniljsås från hällen"], con: ["Kaffet bryggs i omgångar: två bryggare – starta i god tid och fyll termosarna"] },
    G: { name: "G · Vinbjud", cap: "Till varje vinbjud tas bara det vinet ut: alkohol till vänster, alkoholfritt till höger (sett från salen). Här rött: 22 + 9 flaskor à 75 cl.",
      tables: TABLES3, move: KISTA_FLYTT,
      st: [["buf", C.drink, "", ""]], flow: [], solid: [], people: [], props: g => wineBuffet(g), view: "Hallen från salen",
      pro: ["Rött med alkohol: 22 flaskor (68 personer)", "Alkoholfritt rött: 9 flaskor (28 personer)", "Team Liquid hämtar från salsidan av bordet", "Antalen kommer från vinberäkningen: 2 dl per person plus 20 % reserv"],
      con: ["Vitt vin och dessertvin tas ut först till sina egna vinbjud och står kvar i kylen och hörnet till dess"] },
  };
  SPOT.buf = [-3.70, 0.95, 1.82, 0.75, 0.73];
  // vinet i kartonger på västra bänken, sous vide i hörnet vid kylen
  SPOT.drinks = [0, 4.35, 0.6, 1.4, 0.9]; SPOT.drinks2 = SPOT.drinks; SPOT.sousvide = [0, 5.82, 0.88, 0.58, 0.9]; SPOT.coffee = [1.0, 5.82, 1.12, 0.56, 0.9];   // dryck i hörnet vid dörren till hallen (södra bänkens västra del + västra bänken), kaffe vid bryggarna
  const altGroup = new THREE.Group(); parent.add(altGroup);
  let current = null, showPeople = true;
  // stadium A: de tre fällborden ihopfällda mot väggen i trappuppgången
  function foldedTables(g) {
    const plast = std(0xe9e9e5, { roughness: 0.6 });
    for (let i = 0; i < 3; i++) B(g, 1.56 + i * 0.07, 0.0, -1.86, 0.06, 0.75, 1.82, plast);   // syns genom dörren, framför trappan
    const t = textSprite("3 fällbord, ihopfällda", { size: 0.1, color: "#fff", bg: "#b7950b" }); t.position.set(1.6, 1.1, -0.95); g.add(t);
  }
  // stadium D: fördrink och snittar på serveringsbordet med linneduk (läsbart från västra sidan, där gästerna går)
  function welcomeTable(g) {
    const [x0, z0, w, d, top] = SPOT.hall, cloth = std(0xfbf9f3, { roughness: 0.95 }), drop = 0.28, o = 0.04;
    B(g, x0 - o, top, z0 - o, w + 2 * o, 0.004, d + 2 * o, cloth);                     // duken
    B(g, x0 - o, top - drop, z0 - o, 0.004, drop, d + 2 * o, cloth);                   // hänger ner på långsidorna
    B(g, x0 + w + o - 0.004, top - drop, z0 - o, 0.004, drop, d + 2 * o, cloth);
    B(g, x0 - o, top - drop, z0 - o, w + 2 * o, drop, 0.004, cloth);                   // och på kortsidorna
    B(g, x0 - o, top - drop, z0 + d + o - 0.004, w + 2 * o, drop, 0.004, cloth);
    const T = top + 0.004;
    const onTable = (t, x, z, bg, size = 0.06, color = "#fff") => {
      const sp = textSprite(t, { size, color, bg });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sp.scale.x, sp.scale.y), new THREE.MeshBasicMaterial({ map: sp.material.map, transparent: true }));
      m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); m.position.set(x, T + 0.002, z); m.renderOrder = 5; g.add(m);
    };
    // liten vikt skylt (tältkort) som står på duken
    const tent = (x, z) => { const k = std(0xffffff, { roughness: 0.7 });
      for (const s of [-1, 1]) { const p = B(g, x - 0.004, T, z - 0.06, 0.003, 0.09, 0.12, k); p.position.x = x + s * 0.016; p.rotation.z = s * 0.35; } };
    // välkomstdrinken: glas med sparkling tea och några flaskor bakom
    const glassM = std(0xdfe8ea, { roughness: 0.05, transparent: true, opacity: 0.35 }), drink = std(0xe8c766, { roughness: 0.3, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
      const x = x0 + 0.14 + i * 0.075, z = z0 + 0.12 + j * 0.075;
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.14, 12), glassM); gl.position.set(x, T + 0.07, z); g.add(gl);
      const li = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.017, 0.08, 12), drink); li.position.set(x, T + 0.05, z); g.add(li);
    }
    const bottleM = std(0x2e5e3a, { roughness: 0.15, metalness: 0.1 });
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.3, 14), bottleM); b.position.set(x0 + w - 0.12, T + 0.15, z0 + 0.2 + j * 0.13); b.castShadow = true; g.add(b); }
    onTable("Välkomstdrink · sparkling tea", x0 + 0.08, z0 + 0.42, "#2e86c1"); tent(x0 + 0.06, z0 + 0.86);
    // tre brickor med snittar
    const tray = std(0x3b3f45, { roughness: 0.5 });
    const kinds = [
      ["Fröknäcke · ostkräm & fikon", "#8a6a2b", (x, z) => { B(g, x - 0.03, T + 0.012, z - 0.02, 0.06, 0.006, 0.04, std(0xc49a5a)); B(g, x - 0.02, T + 0.018, z - 0.012, 0.04, 0.006, 0.024, std(0xf3efe4)); B(g, x - 0.006, T + 0.024, z - 0.006, 0.012, 0.004, 0.012, std(0x6b2a3a)); }],
      ["Tjockbulla · Gustavskorv", "#a0522d", (x, z) => { B(g, x - 0.025, T + 0.012, z - 0.025, 0.05, 0.018, 0.05, std(0xd9b27a)); B(g, x - 0.022, T + 0.03, z - 0.022, 0.044, 0.006, 0.044, std(0xb5545a)); B(g, x - 0.012, T + 0.036, z - 0.006, 0.024, 0.004, 0.012, std(0x6f8f3a)); }],
      ["Smördeg · getost & spenat", "#5d7a2e", (x, z) => { B(g, x - 0.025, T + 0.012, z - 0.025, 0.05, 0.014, 0.05, std(0xe0a94a)); B(g, x - 0.018, T + 0.026, z - 0.018, 0.036, 0.006, 0.036, std(0xf5f2ea)); B(g, x - 0.012, T + 0.032, z - 0.012, 0.024, 0.004, 0.024, std(0x3f6b2a)); }],
    ];
    kinds.forEach(([name, bg, piece], k) => {
      const tz = z0 + 0.95 + k * 0.72, tx = x0 + 0.42, tw = 0.62, td = 0.42;
      B(g, tx, T, tz, tw, 0.012, td, tray);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) piece(tx + 0.07 + i * 0.096, tz + 0.07 + j * 0.093);
      onTable(name, x0 + 0.08, tz + td / 2, bg); tent(x0 + 0.27, tz + td / 2);
    });
  }
  // Specialkostremsorna per rätt, från data/specialkost.json (samma underlag som fliken Specialkost)
  const SLIPS = { forratt: [], varmratt: [], efterratt: [] };
  // Grå kontur runt vitt porslin, så att tallrikarna syns mot de vita fällborden
  const RIM = new THREE.LineBasicMaterial({ color: 0x5b6170 });
  const outline = o => { o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), RIM)); return o; };
  // Mat och tallrikar på serveringsbordet. Bleck GN 1/1 = 53 × 32,5 cm, tallrik ca 27 cm, assiett ca 21 cm.
  function servingProps(g, course) {
    const FOOD = { pork: std(0x9a6038, { roughness: 0.7 }), potato: std(0xe9d59c, { roughness: 0.8 }), creme: std(0xf6f1e0, { roughness: 0.5 }),
      onion: std(0xc2618f, { roughness: 0.5 }), salad: std(0x5f9a45), beet: std(0xd9849a),
      kavring: std(0x4a2e1f, { roughness: 0.9 }), butter: std(0xf3e3a0, { roughness: 0.5 }), lax: std(0xf08a5d, { roughness: 0.4 }), sas: std(0xd9b44a, { roughness: 0.4 }),
      kaka: std(0xc89a4e, { roughness: 0.8 }), sylt: std(0x8e1626, { roughness: 0.35 }), vanilj: std(0xf3df9a, { roughness: 0.3 }) };
    const blob = (x, y, z, r, m, sy = 0.5) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); o.scale.y = sy; o.position.set(x, y, z); g.add(o); };
    const R = course === "efterratt" ? 0.105 : 0.135;
    // det som läggs på tallriken, med skyltens namn ("Lägg på"); tallriken visar allt som lagts på till och med station n
    const PIECE = {
      "Tallrik + kavring": (x, z, y) => B(g, x - 0.06, y + 0.018, z - 0.04, 0.1, 0.014, 0.08, FOOD.kavring),
      "Bregott": (x, z, y) => B(g, x - 0.055, y + 0.032, z - 0.035, 0.09, 0.003, 0.07, FOOD.butter, false),
      "Sallad": (x, z, y) => blob(x + 0.06, y + 0.03, z - 0.05, 0.04, FOOD.salad),
      "Gravad lax": (x, z, y) => { for (const dz of [-0.02, 0.02]) B(g, x - 0.05, y + 0.036 + (dz > 0 ? 0.004 : 0), z + dz - 0.03, 0.08, 0.004, 0.04, FOOD.lax); },
      "Hovmästarsås": (x, z, y) => blob(x + 0.05, y + 0.025, z + 0.06, 0.025, FOOD.sas),
      "Potatisterrin": (x, z, y) => B(g, x - 0.06, y + 0.018, z + 0.0, 0.07, 0.035, 0.06, FOOD.potato),
      "Fläskytterfilé": (x, z, y) => { for (const dz of [-0.03, 0.01]) B(g, x - 0.035 + 0.06, y + 0.02 + (dz > 0 ? 0.012 : 0), z + dz - 0.06, 0.07, 0.014, 0.05, FOOD.pork); },
      "Parmesancrème": (x, z, y) => blob(x - 0.06, y + 0.025, z - 0.06, 0.025, FOOD.creme),
      "Lingonsylt": (x, z, y) => blob(x + 0.04, y + 0.022, z + 0.07, 0.022, FOOD.sylt),
      "Sallad + rödlök": (x, z, y) => { blob(x + 0.05, y + 0.03, z - 0.05, 0.045, FOOD.salad); blob(x + 0.07, y + 0.045, z - 0.03, 0.015, FOOD.beet, 1); blob(x + 0.06, y + 0.025, z + 0.06, 0.018, FOOD.onion); },
      "Äppelkaka": (x, z, y) => B(g, x - 0.04, y + 0.018, z - 0.03, 0.08, 0.04, 0.06, FOOD.kaka),
      "Vaniljsås": (x, z, y) => blob(x + 0.035, y + 0.022, z + 0.02, 0.04, FOOD.vanilj, 0.25),
    };
    const FILL = (x, z, y, n) => { for (const r of ROW.slice(0, n)) PIECE[r[0]]?.(x, z, y); };
    const plate = (x, z, y, fill) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.018, 24), M.plate); p.position.set(x, y + 0.009, z); p.castShadow = true; g.add(outline(p));
      FILL(x, z, y, fill);
    };
    const tray = (x, z, y, food, lid = false, w = 0.325, d = 0.53, h = 0.065) => {
      B(g, x - w / 2, y, z - d / 2, w, h, d, M.steel);
      B(g, x - w / 2 + 0.01, y + h - 0.015, z - d / 2 + 0.01, w - 0.02, 0.012, d - 0.02, food, false);
      if (lid) B(g, x - w / 2 - 0.005, y + h, z - d / 2 - 0.005, w + 0.01, 0.012, d + 0.01, M.steel);
    };
    const bowl = (x, z, y, r, food) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, 0.07, 18), M.plate); o.position.set(x, y + 0.035, z); o.castShadow = true; g.add(outline(o));
      const f = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.006, 18), food); f.position.set(x, y + 0.073, z); g.add(f);
    };
    const tag = (t, x, y, z) => { const o = textSprite(t, { size: 0.08 }); o.material.depthTest = true; o.position.set(x, y, z); g.add(o); };   // skyms av väggar
    // ugnsform i vitt porslin (ca 24 × 36 cm) med handtag på kortsidorna och skivad terrin i
    const ugnsform = (x, z, y, food) => {
      const w = 0.24, d = 0.36, h = 0.065;
      outline(B(g, x - w / 2, y, z - d / 2, w, h, d, M.plate));
      for (const s of [-1, 1]) outline(B(g, x - 0.06, y + h - 0.02, z + s * (d / 2 + 0.015) - 0.015, 0.12, 0.015, 0.03, M.plate));
      B(g, x - w / 2 + 0.012, y + h - 0.012, z - d / 2 + 0.012, w - 0.024, 0.006, d - 0.024, food, false);
      for (let i = 1; i < 6; i++) B(g, x - w / 2 + 0.015, y + h - 0.007, z - d / 2 + i * d / 6 - 0.002, w - 0.03, 0.002, 0.004, std(0xb89a5a), false);   // snitt mellan skivorna
    };
    // ovalt fat i vitt porslin (ca 30 × 45 cm); piece(x, z, yTop) lägger på maten
    const fat = (x, z, y, piece) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.02, 32), M.plate); o.scale.z = 1.5; o.position.set(x, y + 0.01, z); o.castShadow = true; g.add(outline(o));
      piece(x, z, y + 0.02);
    };
    // öppen glasslåda (2 l, ca 17 × 24 × 9 cm) med gravade laxskivor varvade med bakplåtspapper (locket läggs undan)
    const glasslada = (x, z, y) => {
      const w = 0.17, d = 0.24, h = 0.09, t = 0.004, box = std(0xf7f7f4, { roughness: 0.55 }), paper = std(0xf2ead8, { roughness: 0.9 });
      B(g, x - w / 2, y, z - d / 2, w, t, d, box);
      B(g, x - w / 2, y, z - d / 2, t, h, d, box); B(g, x + w / 2 - t, y, z - d / 2, t, h, d, box);
      B(g, x - w / 2, y, z - d / 2, w, h, t, box); B(g, x - w / 2, y, z + d / 2 - t, w, h, t, box);
      for (let i = 0; i < 4; i++) {   // lager: lax, papper, lax, papper …
        const ly = y + 0.03 + i * 0.012;
        B(g, x - w / 2 + t, ly, z - d / 2 + t, w - 2 * t, 0.007, d - 2 * t, FOOD.lax, false);
        if (i < 3) B(g, x - w / 2 + t, ly + 0.007, z - d / 2 + t, w - 2 * t, 0.002, d - 2 * t, paper, false);
      }
      const flap = B(g, x - w / 2 + t, y + 0.078, z - d / 2 + t, w - 2 * t, 0.002, (d - 2 * t) / 2, paper, false);   // översta pappret vikt åt sidan
      flap.rotation.x = -0.5; flap.position.y += 0.03; flap.position.z -= 0.02;
    };
    // långpanna i mörk plåt (ca 30 × 40 cm) med kakan uppskuren i rutor
    const langpanna = (x, z, y, food) => {
      const w = 0.30, d = 0.40, h = 0.04;
      B(g, x - w / 2, y, z - d / 2, w, h, d, M.steelDark);
      B(g, x - w / 2 + 0.008, y + 0.01, z - d / 2 + 0.008, w - 0.016, h - 0.006, d - 0.016, food, false);
      const cut = std(0x8a6430);
      for (let i = 1; i < 3; i++) B(g, x - w / 2 + i * w / 3 - 0.002, y + h + 0.001, z - d / 2 + 0.01, 0.004, 0.002, d - 0.02, cut, false);
      for (let i = 1; i < 4; i++) B(g, x - w / 2 + 0.01, y + h + 0.001, z - d / 2 + i * d / 4 - 0.002, w - 0.02, 0.002, 0.004, cut, false);
    };
    // öppen glasburk med lingonsylt på bordet
    const jar = (x, z, y) => {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 16), std(0xffffff, { transparent: true, opacity: 0.35, roughness: 0.05 })); j.position.set(x, y + 0.055, z); g.add(j);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.085, 16), FOOD.sylt); f.position.set(x, y + 0.045, z); g.add(f);
    };
    // rektangulär Bregottburk (ca 12 × 17 cm, 6 cm hög), öppen
    const bregott = (x, z, y) => {
      const w = 0.12, d = 0.17, h = 0.06;
      outline(B(g, x - w / 2, y, z - d / 2, w, h, d, std(0xf4f1e8, { roughness: 0.5 })));
      B(g, x - w / 2 + 0.006, y + h - 0.012, z - d / 2 + 0.006, w - 0.012, 0.008, d - 0.012, FOOD.butter, false);
      B(g, x - w / 2 - 0.001, y + 0.015, z - d / 2 - 0.001, w + 0.002, 0.025, d + 0.002, std(0x2f6fb0, { roughness: 0.5 }), false);   // blå etikett runt burken
    };
    // Hand med handflata, fyra fingrar och tumme. Byggs i ett lokalt läge där +x är framåt längs underarmen,
    // och vrids sedan efter underarmens riktning. side = +1 för höger hand (tummen inåt mot −z), −1 för vänster.
    const hand = (wrist, dir, side, m, point = false) => {   // point: pekfingret rakt, övriga fingrar böjda in
      const h = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.07), m); palm.position.set(0.04, 0, 0); h.add(palm);
      const index = side > 0 ? 0 : 3;   // pekfingret sitter närmast tummen
      for (let k = 0; k < 4; k++) {   // fingrarna böjs lätt nedåt
        const straight = point && k === index, curled = point && k !== index;
        const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, straight ? 0.05 : curled ? 0.018 : 0.04, 3, 6), m);
        f.rotation.z = straight ? -Math.PI / 2 : curled ? -Math.PI / 2 - 1.2 : -Math.PI / 2 - 0.35;
        f.position.set(straight ? 0.11 : curled ? 0.083 : 0.098, straight ? 0 : curled ? -0.016 : -0.01, (k - 1.5) * 0.017); h.add(f);
      }
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.03, 3, 6), m);
      t.rotation.set(0, side * 0.6, -Math.PI / 2 - 0.2); t.position.set(0.05, -0.006, -side * 0.045); h.add(t);
      const horiz = Math.hypot(dir.x, dir.z);
      h.rotation.set(0, Math.atan2(-dir.z, dir.x), Math.atan2(dir.y, horiz), "YZX");
      h.position.copy(wrist); h.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(h);
      return h;
    };
    // armar på en person som står vid x och tittar mot +x (höger = +z). Axlarna sitter inne i kroppen,
    // överarmen hänger ner längs sidan och underarmen går fram mot bordet.
    const SLEEVE = std(0xc0392b, { roughness: 0.6 }), GLOVE = std(0x7e57c2, { roughness: 0.45 });   // lila nitrilhandske
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const limb = (a, b, r, m) => {
      const d = new THREE.Vector3().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m);
      o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); o.castShadow = true; g.add(o);
    };
    const ball = (p, r, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m); o.position.copy(p); g.add(o); };
    // Sked i rostfritt: platt skaft som blir bredare mot greppet, smal hals och en oval, djup laff i änden (tip).
    const spoon = (a, tip) => {
      const d = new THREE.Vector3().subVectors(tip, a), L = d.length(), sp = new THREE.Group();
      const steel = std(0xd4d7da, { metalness: 0.85, roughness: 0.22 });
      const handle = new THREE.Mesh(new THREE.BoxGeometry(L - 0.03, 0.0025, 0.009), steel); handle.position.x = (L - 0.03) / 2; sp.add(handle);
      const grip = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), steel); grip.scale.set(0.03, 0.0025, 0.011); grip.position.x = 0.02; sp.add(grip);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(0xd4d7da, { metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide }));
      bowl.scale.set(0.04, 0.014, 0.027); bowl.position.x = L - 0.005; sp.add(bowl);   // undre halvan av en ellipsoid = skålad laff
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 24), steel); rim.rotation.x = Math.PI / 2; rim.scale.set(0.04, 0.027, 0.03); rim.position.x = L - 0.005; sp.add(rim);
      sp.position.copy(a); sp.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)), "YZX");
      sp.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(sp);
      // laffen ska ligga plant även när skaftet lutar: räta upp den
      const tilt = -Math.atan2(d.y, Math.hypot(d.x, d.z)); bowl.rotation.z = tilt; rim.rotation.set(Math.PI / 2, -tilt, 0);
    };
    // Smörkniv: svart skaft och ett platt, rundat blad (stående på högkant) mot tip
    const knife = (a, tip) => {
      const d = new THREE.Vector3().subVectors(tip, a), L = d.length(), kn = new THREE.Group();
      const steel = std(0xd4d7da, { metalness: 0.85, roughness: 0.22 });
      const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.07, 4, 8), std(0x2b2b2b, { roughness: 0.5 })); handle.rotation.z = Math.PI / 2; handle.position.x = 0.04; kn.add(handle);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(L - 0.08, 0.016, 0.002), steel); blade.position.x = 0.08 + (L - 0.08) / 2; kn.add(blade);
      const end = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 12), steel); end.rotation.x = Math.PI / 2; end.position.x = L; kn.add(end);
      kn.position.copy(a); kn.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)), "YZX");
      kn.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(kn);
    };
    // Armar: vänster hand vid tallrikens kant, höger hand sträcker sig över tallriken ner i behållaren bakom
    // (med handsken direkt, eller med sked/tårtspade). tableY = bordets höjd där personen står.
    // Tvåledad arm med lika långa delar (överarm 30 cm, underarm 30 cm). Armbågen räknas ut (enkel IK) och pekar nedåt/utåt.
    const UPPER = 0.30, FORE = 0.30;
    const elbow = (S, W, side, back = V(-1, 0, 0), right = V(0, 0, 1)) => {   // back/right: personens bakåt- och högerriktning
      const d = new THREE.Vector3().subVectors(W, S); let D = d.length();
      if (D > UPPER + FORE - 0.01) { D = UPPER + FORE - 0.01; W.copy(S).addScaledVector(d.normalize(), D); }
      const n = d.normalize(), a = (D * D + UPPER * UPPER - FORE * FORE) / (2 * D), h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
      const pole = V(0, -1, 0).addScaledVector(back, 0.35).addScaledVector(right, side * 0.22);   // armbågen hänger nedåt och lite bakåt, nära kroppen
      pole.addScaledVector(n, -pole.dot(n)).normalize();
      return S.clone().addScaledVector(n, a).addScaledVector(pole, h);
    };
    // Armar: vänster hand vid tallrikens kant, höger hand ner i behållaren bakom tallriken
    // (med handsken direkt, eller med sked/tårtspade/kniv). tableY = bordets höjd där personen står.
    const arms = (x, z, hands, tableY) => {
      const tgt = V(hands.tx ?? -3.27, tableY + 0.06, z + (hands.tx ? 0 : 0.02));   // mitt i behållaren (burken står närmare)
      // tårtspaden lyfter en terrinskiva tydligt ovanför formen; vänster pekfinger balanserar skivan
      const lift = hands.r === "spade", blade = V(tgt.x - 0.12, tableY + 0.14, tgt.z);
      const slice = V(blade.x + 0.05, blade.y + 0.0015, blade.z);   // skivans underkant mitt på bladet
      for (const side of [1, -1]) {
        const S = V(x + 0.03, 1.17, z + side * 0.12);
        let W, dir, point = false;
        if (side > 0) {
          const tool = hands.r === "spoon" || hands.r === "spade" || hands.r === "knife";
          W = lift ? V(blade.x - 0.17, blade.y + 0.06, z + 0.09) : tool ? V(tgt.x - 0.3, tgt.y + 0.1, z + 0.07) : V(tgt.x - 0.14, tgt.y + 0.08, z + 0.05);
          dir = tool ? new THREE.Vector3(1, -0.2, -0.15).normalize() : new THREE.Vector3(1, -0.55, -0.1).normalize();   // handsken pekar ner i behållaren
        } else if (lift) {
          dir = new THREE.Vector3(0.75, -0.55, 0.45).normalize(); point = true;
          W = V(slice.x, slice.y + 0.05, slice.z).addScaledVector(dir, -0.13);   // pekfingertoppen på skivans ovansida
        } else {
          W = V(px - 0.16, tableY + 0.065, z - 0.12);   // vid tallrikens kant
          dir = new THREE.Vector3(1, -0.15, 0.2).normalize();
        }
        const E = elbow(S, W, side);
        limb(S, E, 0.042, SLEEVE); ball(E, 0.042, SLEEVE); limb(E, W, 0.036, SLEEVE);
        const gloved = side > 0 ? hands.r === "glove" : hands.l === "glove";   // handen med sked, tårtspade eller kniv är bar
        hand(W, dir, side, gloved ? GLOVE : M.skin, point);
        if (side > 0 && hands.r === "spoon") {   // sked från handen ner mot byttan; laffen precis ovanför kanten så att den syns
          spoon(W.clone().addScaledVector(dir, 0.06), V(tgt.x - 0.02, tgt.y + 0.035, tgt.z));
        } else if (side > 0 && hands.r === "knife") {   // smörkniv ner i Bregottburken
          knife(W.clone().addScaledVector(dir, 0.06), V(tgt.x, tgt.y - 0.005, tgt.z));
        } else if (side > 0 && lift) {   // tårtspade: svart handtag, blad med en terrinskiva
          limb(W.clone().addScaledVector(dir, 0.07), blade, 0.009, std(0x2b2b2b));
          B(g, blade.x, blade.y - 0.0015, blade.z - 0.035, 0.11, 0.003, 0.07, M.steel);
          B(g, slice.x - 0.04, slice.y, slice.z - 0.03, 0.08, 0.045, 0.06, FOOD.potato);                    // skivan
          B(g, slice.x - 0.041, slice.y + 0.04, slice.z - 0.031, 0.082, 0.006, 0.062, std(0xc79a4a), false);   // gyllene ovansida
        }
      }
    };  // Nils skjuter en färdig tallrik framåt på bordet: tallriken står på skivan, händerna på kanten.
    // f = riktningen han tittar åt, (px2, pz2) = tallrikens mitt, tableY = bordets höjd, push = riktningen tallriken flyttas
    const slide = (x, z, f, px2, pz2, tableY, push) => {
      const r = V(-f.z, 0, f.x), P = V(x, 0, z), back = f.clone().negate(), PC = V(px2, tableY, pz2);
      plate(px2, pz2, tableY, ROW.length);
      for (const side of [1, -1]) {
        const S = P.clone().addScaledVector(f, 0.03).addScaledVector(r, side * 0.12).setY(1.17);
        const W = PC.clone().addScaledVector(r, side * 0.15).addScaledVector(f, -0.07).setY(tableY + 0.05);   // handloven strax bakom och bredvid tallriken
        const E = elbow(S, W, side, back, r);
        limb(S, E, 0.042, SLEEVE); ball(E, 0.042, SLEEVE); limb(E, W, 0.036, SLEEVE);
        hand(W, f.clone().addScaledVector(V(0, 1, 0), -0.5).addScaledVector(r, -side * 0.5).normalize(), side, M.skin);   // fingrarna mot tallrikskanten
      }
      flatArrow([[px2 + push.x * 0.15, pz2 + push.z * 0.15], [px2 + push.x * 0.26, pz2 + push.z * 0.26]], C.pass, tableY + 0.004, 0.45);
    };



    const PX = -3.92;   // raden står tätt intill bordet (kroppens framsida ca 5 cm från kanten)
    const top = 0.775, px = -3.555;   // raden står på västra sidan (mot entrén); det som läggs på står innanför
    const et = 0.735;
    const nx = half => -3.39 + half;   // det som läggs på står ca 3 cm innanför tallriken (tallrikens kant x = -3,42)
    // Raden efter modelltallriken (modelltallrikar.js): [lägg på, hur, redskap, vem]. Det som står bakom tallriken väljs efter vad som läggs på.
    const STATION = {
      "Tallrik + kavring": z => fat(nx(0.15), z, top, (x, z, y) => { for (const dx of [-0.05, 0.05]) for (const dz of [-0.13, 0, 0.13]) B(g, x + dx - 0.045, y, z + dz - 0.04, 0.09, 0.014, 0.08, FOOD.kavring); }),
      "Bregott": z => bregott(nx(0.06), z, top),
      "Sallad": z => bowl(nx(0.15), z, top, 0.15, FOOD.salad),
      "Gravad lax": z => glasslada(nx(0.12), z, top),   // tas direkt ur glasslådan, skivorna varvade med papper
      "Hovmästarsås": z => bowl(nx(0.1), z, top, 0.1, FOOD.sas),
      "Tallrik": () => {},                              // tallrikstravarna står bakom raden
      "Potatisterrin": z => ugnsform(nx(0.12), z, top, FOOD.potato),
      "Fläskytterfilé": z => fat(nx(0.15), z, top, (x, z, y) => { for (let i = 0; i < 6; i++) B(g, x - 0.06 + (i % 2) * 0.03, y + i * 0.004, z - 0.17 + i * 0.065, 0.09, 0.014, 0.06, FOOD.pork); }),
      "Parmesancrème": z => bowl(nx(0.1), z, top, 0.1, FOOD.creme),
      "Lingonsylt": z => jar(nx(0.045), z, top),
      "Sallad + rödlök": z => { bowl(nx(0.15), z - 0.1, top, 0.15, FOOD.salad); bowl(nx(0.08), z + 0.17, top, 0.08, FOOD.onion); },
      "Assiett": z => { for (let n = 0; n < 3; n++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.018, 24), M.plate); p.position.set(nx(R), top + 0.01 + n * 0.021, z); g.add(outline(p)); } },
      "Äppelkaka": z => fat(nx(0.15), z, top, (x, z, y) => { for (const dx of [-0.045, 0.045]) for (const dz of [-0.14, -0.045, 0.05, 0.145]) B(g, x + dx - 0.04, y, z + dz - 0.04, 0.08, 0.04, 0.08, FOOD.kaka); }),
      "Vaniljsås": z => bowl(nx(0.1), z, top, 0.1, FOOD.vanilj),
    };
    const WARM = new Set(["Potatisterrin", "Fläskytterfilé", "Vaniljsås"]);
    // Händer efter redskapet på skylten: höger hand lägger på (handske, sked, kniv eller tårtspade), vänster håller tallriken och för den vidare.
    // Den som har tårtspade och handske (Aurora i varmrätten) har tallriken på bordet; nästa i raden tar den därifrån.
    const handsOf = (what, tool) => { const t = tool.toLowerCase();
      if (t.includes("kniv")) return { r: "knife", tx: -3.33 };
      if (t.includes("tårtspade") && t.includes("handske")) return { r: "spade", l: "glove" };
      if (t.includes("tårtspade")) return { r: "spade" };
      if (t.includes("sked")) return what === "Lingonsylt" ? { r: "spoon", tx: -3.345 } : { r: "spoon" };
      if (t.startsWith("händerna")) return { r: t.includes("handske") ? "glove" : "bare" };
      return { r: "glove" };
    };
    const ROW = PLATES[course].steps.map(([what, , tool, who]) => [what, who, tool]), dessert = course === "efterratt", hot = course === "varmratt";
    const carrier = plateCarrier(course);
    const z0row = 4.55, step = ROW.length > 5 ? 0.55 : 0.63;   // sex i rad (varmrätten) står tätare, så att raden ryms längs serveringsbordet
    const zAt = i => z0row - i * step;
    ROW.forEach(([what, name, tool], i) => {
      const z = zAt(i), fill = i + 1, hands = { l: "plate", ...handsOf(what, tool) }, warm = WARM.has(what), item = STATION[what] || (() => {});
      if (showPeople) {
        figure(PX, z, 0xc0392b);
        arms(PX, z, hands, z < 1.70 ? et : top);
      }
      plate(px, z, z < 1.70 ? et : top, fill);   // tallriken står mitt framför personen (buffertbordet är 73,5 cm)
      item(z);
      if (!showPeople) return;
      const t = textSprite(`${i + 1}  ${name}\n${what}${warm ? " (varm)" : ""}`, { size: 0.085, color: "#fff", bg: warm ? "#e67e22" : "#c0392b" }); t.position.set(PX, 1.85 + (i % 2) * 0.16, z); g.add(t);
    });
    // Utklippta, inplastade specialkostremsor (34 × 82 mm som på fliken Specialkost; texten bara antydd) i östra
    // änden av buffertbordet (x −2,16 … −1,90).
    { const list = SLIPS[course] || [];   // en lapp per gäst med specialkost i rätten
      list.forEach((_, i) => {
        const c = document.createElement("canvas"), x2 = c.getContext("2d"); c.width = 272; c.height = 656;   // 34 × 82 mm, 8 px/mm
        x2.fillStyle = "#fff"; x2.fillRect(0, 0, 272, 656);
        x2.strokeStyle = "#6b7180"; x2.lineWidth = 10; x2.strokeRect(5, 5, 262, 646);   // tydlig kant mot det vita bordet
        x2.fillStyle = "#4a4f5a";   // bara antydda textrader, inga namn
        for (const [y, w] of [[60, 170], [112, 130], [176, 190], [228, 120]]) x2.fillRect(136 - w / 2, y, w, 22);
        x2.fillStyle = "#e9ecef"; x2.fillRect(14, 300, 244, 342);   // nedre insticksdelen (under tallriken), ljusgrå för att synas
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        const edge = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.3 });
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.0015, 0.082), [edge, edge, new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 }), edge, edge, edge]);   // blank plast
        card.rotation.y = Math.PI;   // överkanten bort från salen, så att texten läses därifrån
        card.position.set(-2.14 + (i % 6) * 0.043, et + 0.001, 1.0 + 0.041 + Math.floor(i / 6) * 0.092); g.add(outline(card));
      });
      if (list.length) {   // skylt som ligger på bordet bakom lapparna, läses från salsidan
        const c = document.createElement("canvas"), x2 = c.getContext("2d"); c.width = 512; c.height = 112;
        x2.fillStyle = "#fffdf8"; x2.beginPath(); x2.roundRect(4, 4, 504, 104, 20); x2.fill(); x2.lineWidth = 6; x2.strokeStyle = "#6b7180"; x2.stroke();
        x2.fillStyle = "#17223b"; x2.font = "600 56px -apple-system, Segoe UI, sans-serif"; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.fillText("Specialkostlappar", 256, 60);
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
        const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.0525), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); lbl.rotation.x = -Math.PI / 2;
        const rows = Math.ceil(list.length / 6), h = new THREE.Group(); h.rotation.y = Math.PI;
        h.position.set(-2.03, et + 0.003, Math.min(1.64, 1.0 + rows * 0.092 + 0.04)); h.add(lbl); g.add(h);
      }
    }
    if (showPeople && carrier) {   // den som för ut står efter den sista i raden, vid hörnet mot buffertbordet (enligt modelltallriken)
      const zn = zAt(ROW.length - 1) - 0.95, y = zn < 1.70 ? et : top;
      figure(PX, zn, 0xc0392b); slide(PX, zn, V(1, 0, 0), px, zn, y, V(0, 0, -1));   // vid bordsänden, skjuter tallriken mot bufferten
      const t = textSprite(`${carrier} · färdiga tallrikar → bufferten`, { size: 0.085, color: "#fff", bg: "#16a085" }); t.position.set(PX, 1.85, zn); g.add(t);
    }
    // Team Plasmas ledare: Emil på köksidan av serveringsbordet mitt emot raden, Bengt i köket vid ugnen och hällen
    for (const [nm, x, z, txt] of [["Emil", -1.95, 3.3, "Emil · ledare Plasma"], ["Bengt", 1.55, 1.35, "Bengt · ledare Plasma (köket)"]].filter(l => l[0] !== carrier)) {
      if (!showPeople) break;
      figure(x, z, 0x7f2a20);
      const t = textSprite(txt, { size: 0.085, color: "#fff", bg: "#7f2a20" }); t.position.set(x, 2.0, z); g.add(t);
    }
    // små gröna pilar på bordskanten från varje station till nästa; sista pilen mot bufferten
    for (let i = 0; i < ROW.length; i++) {   // små pilar mellan tallrikarna, i tallrikslinjen
      const zc = i < ROW.length - 1 ? (zAt(i) + zAt(i + 1)) / 2 : zAt(i) - 0.3, za = zc + 0.07, zb = zc - 0.07;   // kort pil mitt i mellanrummet
      flatArrow([[px, za], [px, zb]], C.pass, Math.max(za, zb) > 1.70 ? top + 0.004 : et + 0.004, 0.45);
    }
    if (dessert) {
      // efterrätten: assietter på tallriksbordet, färdiga på buffertbordet
      // färdiga assietter på buffertbordet: 2 raka rader à 7 med luft emellan
      { const x0 = -3.70, z0 = 0.95, filled = 12; let n = 0;
        for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {   // östra änden är för specialkostlapparna
          if (n++ >= filled) continue;
          plate(x0 + 0.16 + c * 0.25, z0 + 0.19 + r * 0.37, et, ROW.length);
        }
        const s1 = textSprite("BUFFERT", { size: 0.11, color: "#fff", bg: "#16a085" }); s1.material.depthTest = true; s1.position.set(x0 + 0.91, 1.25, z0 + 0.37); g.add(s1);
      }
      for (let k = 0; k < 4; k++) for (let n = 0; n < 12; n++) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.018, 24), M.plate); p.position.set(-3.55 + k * 0.29, et + 0.01 + n * 0.021, 5.22); p.castShadow = n === 11; g.add(outline(p));
      }
      tag("Assietter 4 × 12", -3.12, 1.2, 5.22);   // på tallriksbordet, som i förrätt och varmrätt
    }
    // buffert mitt framför öppningen mot salen: 2 raka rader à 6 = 12 tallrikar, med 3–5 cm mellanrum så att inget överlappar
    const bufCols = hot ? 3 : 5;   // i varmrätten står den som för ut (Emil) vid västra änden; östra änden är för specialkostlapparna
    if (!dessert) { const x0 = -3.70, z0 = 0.95, filled = hot ? 6 : 10, xs = hot ? x0 + 0.635 : x0 + 0.16; let n = 0;
      for (let r = 0; r < 2; r++) for (let c = 0; c < bufCols; c++) {
        if (n++ >= filled) continue;
        plate(xs + c * 0.30, z0 + 0.19 + r * 0.37, 0.735, ROW.length);
      }
      const s1 = textSprite("BUFFERT", { size: 0.11, color: "#fff", bg: "#16a085" }); s1.material.depthTest = true; s1.position.set(x0 + 0.91, 1.25, z0 + 0.37); g.add(s1);
    }
    if (!dessert) {
      // tallrikstravar framför Nils
      for (let k = 0; k < 4; k++) for (let n = 0; n < 12; n++) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.018, 24), M.plate); p.position.set(-3.55 + k * 0.29, et + 0.01 + n * 0.021, 5.22); p.castShadow = n === 11; g.add(outline(p));
      }
      tag("Tallrikar 4 × 12", -3.12, 1.2, 5.22);
    }
    // avlastningen på köksidan, längs hallens köksvägg; Mats står emellan
    if (course === "varmratt") {
      tray(-0.475, 0.75, et, FOOD.pork, true); tray(-0.475, 0.75, et + 0.08, FOOD.pork, true);
      ugnsform(-0.475, 1.35, et, FOOD.potato);
      bowl(-0.475, 1.95, et, 0.15, FOOD.salad);
      tag("Nästa varma plåtar", -0.475, 1.15, 1.05); tag("Påfyllning kallt", -0.475, 1.05, 1.95);
    } else if (course === "forratt") {
      tray(-0.475, 0.75, et, FOOD.kavring); tray(-0.475, 1.35, et, FOOD.lax, true);
      bowl(-0.475, 1.85, et, 0.12, FOOD.salad); bowl(-0.475, 2.1, et, 0.08, FOOD.sas);
      tag("Påfyllning: kavring, lax, sallad, sås", -0.475, 1.1, 1.4);
    } else if (dessert) {
      langpanna(-0.475, 0.75, et, FOOD.kaka); langpanna(-0.475, 1.35, et, FOOD.kaka);
      bowl(-0.475, 1.95, et, 0.1, FOOD.vanilj);
      tag("Påfyllning: äppelkaka, vaniljsås", -0.475, 1.1, 1.4);
    }
    if (showPeople) {
      figure(-1.3, 1.7, 0xc0392b);
      flatArrow([[-0.5, 4.6], [-1.25, 4.2], [-1.25, 2.3]], C.warm);   // Mats: köket → avlastningen
      const pf = textSprite("Mats · påfyllare", { size: 0.085, color: "#fff", bg: "#7f2a20" }); pf.position.set(-1.3, 2.05, 1.7); g.add(pf);
    }
    // modelltallrik mitt på serveringsbordets bortre kant, mitt framför raden, med en skylt som ligger på bordet (läses från raden)
    const zMid = z0row - (ROW.length - 1) / 2 * step;
    plate(-2.70, zMid, top, 99);
    { const c = document.createElement("canvas"), x2 = c.getContext("2d"); c.width = 512; c.height = 128;
      x2.fillStyle = "#fffdf8"; x2.beginPath(); x2.roundRect(4, 4, 504, 120, 22); x2.fill(); x2.lineWidth = 6; x2.strokeStyle = "#c0392b"; x2.stroke();
      x2.fillStyle = "#17223b"; x2.font = "600 64px -apple-system, Segoe UI, sans-serif"; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.fillText("Modelltallrik", 256, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.08), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      lbl.rotation.x = -Math.PI / 2;
      const holder = new THREE.Group(); holder.rotation.y = -Math.PI / 2; holder.position.set(-2.93, top + 0.002, zMid); holder.add(lbl); g.add(holder); }
    drinks(g); if (course !== "efterratt") sousVide(g);   // inga termoboxar eller bleck: plåtarna tas direkt ur ugnen if (course === "varmratt") coldBuckets(g);
    g.traverse(o => { if (o.isSprite) o.material.depthTest = true; });   // etiketterna syns inte genom väggarna
  }
  // Stadium F: allt vin på buffertbordet (x -3,70 … -1,88, z 0,95 … 1,70, skiva 73 cm).
  // Sett från salen (norrifrån, tittar söderut) är vänster = österut (större x).
  function wineBuffet(g) {
    const top = 0.73, glass = c => std(c, { roughness: 0.15, metalness: 0.1 });
    const bottle = (x, z, m, cap, label, h = 0.22, r = 0.037) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), m); b.position.set(x, top + h / 2, z); b.castShadow = true; g.add(b);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r, h * 0.18, 14), m); sh.position.set(x, top + h * 1.09, z); g.add(sh);
      const n = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.33, r * 0.33, h * 0.3, 10), m); n.position.set(x, top + h * 1.33, z); g.add(n);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.36, r * 0.36, h * 0.12, 10), std(cap, { roughness: 0.5 })); c.position.set(x, top + h * 1.48, z); g.add(c);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.35, 14), std(label, { roughness: 0.8 })); l.position.set(x, top + h * 0.45, z); g.add(l);
    };
    const KIND = {   // glas, kapsyl, etikett
      vitt: [glass(0xb9cf8a), 0xd9c46a, 0xf3eee2], rott: [glass(0x2a1414), 0x7a1f2b, 0xf3eee2], dessert: [glass(0x5a2d10), 0xc9a14a, 0xf6e6c4],
    };
    const FREE_CAP = 0x2e9e5b, FREE_LABEL = 0xdff2e4;   // alkoholfritt: grön kapsyl och grön etikett
    const sp = 0.085, rows = 6, z0 = 0.95 + 0.375 - (rows - 1) * sp / 2;   // 7 flaskor djupt, centrerat på skivan
    const tag = (t, x, z, bg, size = 0.07, y = 1.22) => { const o = textSprite(t, { size, color: "#fff", bg }); o.material.depthTest = true; o.position.set(x, y, z); g.add(o); };
    // etikett som ligger platt på bordsskivan, läsbar för den som står på salsidan (norr, mindre z)
    const onTable = (t, x, z, bg, size = 0.05, color = "#fff") => {
      const sp = textSprite(t, { size, color, bg });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sp.scale.x, sp.scale.y), new THREE.MeshBasicMaterial({ map: sp.material.map, transparent: true }));
      m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(x, top + 0.002, z); m.renderOrder = 5; g.add(m);
    };
    // grupper från vänster (öster) till höger (väster), sett från salen
    const groups = [
      ["Rött vin", "#7a1f2b", [["Rött", "rott", 22]], false, -2.25],
      ["Alkoholfritt rött", "#2e9e5b", [["Rött", "rott", 9]], true, -3.20],
    ];
    groups.forEach(([gname, bg, sorts, free, cx]) => {
      const colsAll = sorts.reduce((n, [, , k]) => n + Math.ceil(k / rows), 0);
      let x = cx + (colsAll - 1) * sp / 2;   // gruppen centreras kring cx
      const gx0 = x; let total = 0;
      for (const [lbl, kind, n] of sorts) {
        const cols = Math.ceil(n / rows), [m, cap, label] = KIND[kind];
        const h = kind === "dessert" ? 0.19 : 0.22, r = kind === "dessert" ? 0.033 : 0.037;
        for (let i = 0; i < n; i++) bottle(x - Math.floor(i / rows) * sp, z0 + (i % rows) * sp, m, free ? FREE_CAP : cap, free ? FREE_LABEL : label, h, r);
        const mid = x - (cols - 1) * sp / 2;
        if (sorts.length > 1) onTable(`${lbl} ${n}`, mid, 1.62, bg, 0.04);
        x -= cols * sp + 0.05; total += n;
      }
      onTable(`${gname} · ${total} fl`, cx, 1.02, bg, 0.065);
    });
    onTable("Team Liquid hämtar från salsidan", -2.79, 1.20, "rgba(255,253,248,.95)", 0.045, "#17223b");
    // en bunt vikta linneservetter (ca 20 × 20 cm) mellan grupperna, att torka av flaskorna med
    const linen = [std(0xf6f3ec, { roughness: 0.95 }), std(0xece7dc, { roughness: 0.95 })], nx = -2.75, nz = 1.50, fold = 0.2;
    for (let i = 0; i < 14; i++) B(g, nx - fold / 2 + (i % 3 - 1) * 0.004, top + i * 0.011, nz - fold / 2 + ((i * 7) % 3 - 1) * 0.004, fold, 0.011, fold, linen[i % 2]);
    onTable("Linneservetter", nx, 1.33, "#8a6a2b", 0.05);
  }
  // Arbetsbordet vid östra fönstret (x 2,3–3,0, z 1,1–3,4): termobox, bleck och ugnsplåtar
  function warmGear(g) {
    const top = 0.9, dark = std(0x2d3033, { roughness: 0.7 }), lidM = M.steel;
    // frontlastad termobox (ca 44 × 64 × 62 cm), luckan mot köket; inskjuten mot kylskåpsskåpet; OBS: står då framför hjärtstartaren på gaveln
    const tz = 2.86;
    B(g, 2.32, top, tz, 0.64, 0.62, 0.44, dark);
    B(g, 2.305, top + 0.06, tz + 0.03, 0.015, 0.5, 0.38, std(0x3a3e42, { roughness: 0.6 }), false);   // lucka
    B(g, 2.29, top + 0.28, tz + 0.14, 0.015, 0.06, 0.16, std(0x111111), false);                        // handtag
    // bleck GN 1/1 (32,5 × 53 cm) med lock, staplade
    for (let i = 0; i < 4; i++) { B(g, 2.55, top + i * 0.07, 1.66, 0.325, 0.065, 0.53, M.steel); B(g, 2.545, top + i * 0.07 + 0.065, 1.655, 0.335, 0.005, 0.54, lidM, false); }
    // bygdegårdens två ugnsplåtar med lock
    for (let i = 0; i < 2; i++) { B(g, 2.36, top + i * 0.04, 1.14, 0.17, 0.03, 0.46, M.steelDark); B(g, 2.355, top + i * 0.04 + 0.03, 1.135, 0.18, 0.006, 0.47, lidM, false); }
    const tag = (t, x, y, z) => { const o = textSprite(t, { size: 0.065, color: "#fff", bg: "#e67e22" }); o.material.depthTest = true; o.position.set(x, y, z); g.add(o); };
    tag("Termobox", 2.6, 1.7, 3.08); tag("Bleck GN 1/1 med lock", 2.7, 1.35, 1.93); tag("Ugnsplåtar ×2", 2.45, 1.15, 1.37);
  }
  // Vinet i kartonger (sex flaskor per kartong) på västra bänken, mellan diskbänken och hörnet: vitt, rött, dessertvin och alkoholfritt
  function drinks(g) {
    const top = 0.9, card = std(0xb48a58, { roughness: 0.9 }), edge = std(0x8e6a40, { roughness: 0.9 });
    const tag = (t, x, y, z, bg = "#2e86c1") => { const o = textSprite(t, { size: 0.06, color: "#fff", bg }); o.material.depthTest = true; o.position.set(x, y, z); g.add(o); };
    const KINDS = [["Vitt", 0xb9c97a, 4.42], ["Rött", 0x8b1c2c, 4.74], ["Dessertvin", 0xe0a040, 5.06], ["Alkoholfritt", 0x5f9a45, 5.38]];
    for (const [name, col, z] of KINDS) {
      for (let h = 0; h < 2; h++) {   // två kartonger på höjden (ca 26 × 30 × 32 cm)
        B(g, 0.08, top + h * 0.325, z, 0.30, 0.32, 0.27, card);
        B(g, 0.38, top + h * 0.325 + 0.2, z + 0.02, 0.004, 0.07, 0.23, std(col, { roughness: 0.6 }), false);   // färgad etikett mot köket
        B(g, 0.08, top + h * 0.325 + 0.318, z, 0.30, 0.004, 0.27, edge, false);
      }
      tag(name, 0.3, top + 0.85, z + 0.135);
    }
    tag("Vin i kartonger", 0.3, top + 1.08, 4.9, "#1f5f8b");
  }
  // Avlastningsbordet vid västra väggen (x 0–0,7, z 0–1,9): hinkar med det kalla till varmrätten, namnskyltar på väggen bakom
  function coldBuckets(g) {
    const top = 0.9, white = std(0xf4f4f0, { roughness: 0.6 });
    const B5 = [["Picklad rödlök", 0xc2618f, 0.25], ["Lingonsylt", 0xb3202a, 0.6], ["Sallad", 0x5f9a45, 0.95], ["Sallad", 0x5f9a45, 1.3], ["Parmesansås", 0xf6f1e0, 1.65]];
    g.add(wallSign("Kallt till varmrätten", 0.014, 1.5, 0.95, Math.PI / 2, { size: 0.09, color: "#fff", bg: "#b7950b" }));
    for (const [name, col, z] of B5) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.22, 20), white); b.position.set(0.36, top + 0.11, z); b.castShadow = true; g.add(b);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 20), std(col, { roughness: 0.5 })); f.position.set(0.36, top + 0.2, z); g.add(f);
      g.add(wallSign(name, 0.014, 1.25, z, Math.PI / 2, { size: 0.06, color: "#fff", bg: "#2c7a4b" }));
    }
  }
  // Sous vide på bänken vid fönstret, öster om vattenkokaren (x 2,2–3,0): vattenbad med fläsket i påsar, cirkulatorn inkopplad i dubbeluttaget
  function sousVide(g0) {   // i hörnet vid kylen (södra bänkens västra ände); samma modell, flyttad 2,17 m västerut
    const g = new THREE.Group(); g.position.x = -2.17; g0.add(g);
    const top = 0.9, water = std(0x8fc3dd, { transparent: true, opacity: 0.45, roughness: 0.1 }), blk = std(0x1b1b1b, { roughness: 0.5 });
    const x0 = 2.25, x1 = 2.8, z0 = 5.92, z1 = 6.26;   // badet: ca 55 × 34 cm
    const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.22, z1 - z0), std(0xdfeef3, { transparent: true, opacity: 0.3, roughness: 0.05 })); box.position.set((x0 + x1) / 2, top + 0.11, (z0 + z1) / 2); g.add(box);
    B(g, x0 + 0.01, top + 0.01, z0 + 0.01, x1 - x0 - 0.02, 0.18, z1 - z0 - 0.02, water, false);
    for (let i = 0; i < 4; i++) B(g, x0 + 0.04 + Math.floor(i / 2) * 0.05, top + 0.03 + Math.floor(i / 2) * 0.05, z0 + 0.04 + (i % 2) * 0.13, 0.38, 0.035, 0.11, std(0x9a6038, { roughness: 0.4 }), false);   // vakuumpåsar med fläsk
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 14), blk); c.position.set(x1 + 0.03, top + 0.2, (z0 + z1) / 2); c.castShadow = true; g.add(c);   // cirkulatorn i badets östra ände
    B(g, x1 + 0.005, top + 0.33, (z0 + z1) / 2 - 0.03, 0.004, 0.04, 0.06, std(0x3fbf6a), false);   // display
    B(g, 2.4, top + 0.12, 6.3, x1 + 0.03 - 2.4, 0.008, 0.008, blk, false);                          // sladd längs väggen till dubbeluttaget
    B(g, 2.4, top + 0.12, 6.3, 0.008, 0.06, 0.008, blk, false);
    const o = textSprite("Sous vide · fläsket hålls varmt", { size: 0.065, color: "#fff", bg: "#e67e22" }); o.material.depthTest = true; o.position.set((x0 + x1) / 2, 1.5, (z0 + z1) / 2); g.add(o);
  }
  function badge(text, color) { const s = textSprite(text, { size: 0.12, color: "#fff", bg: hex(color) }); s.material.depthTest = true; return s; }   // skyms av väggar
  function flatArrow(pts, color, y = 0.025, sc = 1) {   // sc skalar bredd och pilspets
    const m = new THREE.MeshBasicMaterial({ color });   // heltäckande: överlappande leder flimrar inte
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), last = i === pts.length - 1;
      const l = last ? len - 0.18 * sc : len, seg = new THREE.Mesh(new THREE.BoxGeometry(l + 0.035 * sc, 0.01 * sc, 0.07 * sc), m);
      seg.position.set(ax + dx / len * l / 2, y, az + dz / len * l / 2); seg.rotation.y = -Math.atan2(dz, dx); altGroup.add(seg);
      if (last) {
        const head = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, -0.13 * sc), new THREE.Vector2(0.24 * sc, 0), new THREE.Vector2(0, 0.13 * sc)])).rotateX(-Math.PI / 2), m);
        head.position.set(ax + dx / len * l, y + 0.001, az + dz / len * l); head.rotation.y = -Math.atan2(dz, dx); altGroup.add(head);
      }
    }
  }
  function figure(x, z, color) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.95, 4, 10), std(color, { roughness: 0.6 })); b.position.y = 0.66; b.castShadow = true; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), M.skin); h.position.y = 1.5; g.add(h);
    g.position.set(x, 0, z); altGroup.add(g);
  }
  function showAlt(key, people = true) {
    showPeople = people;
    altGroup.clear(); current = key;
    const a = ALTS[key];
    for (const it of items) {
      if (!it.userData.home) it.userData.home = { p: it.position.clone(), r: it.rotation.y };
      it.position.copy(it.userData.home.p); it.rotation.y = it.userData.home.r;
      if (!it.userData.upper) it.visible = !(a?.hide || []).includes(it.userData.name);
      const mv = a?.move?.[it.userData.name];
      if (mv) { if (mv.length === 4) { it.position.set(mv[0], mv[1], mv[2]); it.rotation.y = mv[3]; } else { it.position.set(mv[0], 0, mv[1]); it.rotation.y = mv[2]; } }
    }
    if (!a) return "";
    for (const [x, z, w, d] of a.tables || []) {          // bygdegårdens fällbord i plast (182 × 75, 73 cm höga, ca 5 cm tjock skiva)
      const along = w > d, plast = std(0xe9e9e5, { roughness: 0.6 }), ram = std(0x8d9196, { metalness: 0.6, roughness: 0.4 });
      B(altGroup, x, 0.68, z, w, 0.05, d, plast);
      // fällbara stålben: ett U-format benpar nära varje kortände, plus stag under skivan
      const L2 = along ? w : d, D2 = along ? d : w;
      for (const e of [0.15, L2 - 0.18]) for (const f of [0.06, D2 - 0.09]) {
        const lx = along ? x + e : x + f, lz = along ? z + f : z + e;
        B(altGroup, lx, 0, lz, 0.03, 0.68, 0.03, ram, false);
      }
      for (const e of [0.15, L2 - 0.18]) B(altGroup, along ? x + e : x + 0.06, 0.05, along ? z + 0.06 : z + e, along ? 0.03 : D2 - 0.12, 0.03, along ? D2 - 0.12 : 0.03, ram, false);
      B(altGroup, along ? x + 0.18 : x + D2 / 2 - 0.015, 0.645, along ? z + D2 / 2 - 0.015 : z + 0.18, along ? L2 - 0.36 : 0.03, 0.03, along ? 0.03 : L2 - 0.36, ram, false);
    }
    for (const [spot, color, num, text] of a.st) {
      const [x, z, w, d, top] = SPOT[spot];
      // tunn färgplatta precis på skivan (2 mm), under tallrikar och bleck så att inget flimrar
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.003, d - 0.04), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
      slab.position.set(x + w / 2, top + 0.0005, z + d / 2); altGroup.add(slab);
      if (text) { const s = badge(num ? `${num}  ${text}` : text, color); s.position.set(x + w / 2, top + 0.45, z + d / 2); altGroup.add(s); }
    }
    for (const [x, z, t] of a.notes || []) { const n = textSprite(t, { size: 0.11, color: "#6a4f1c" }); n.position.set(x, 0.15, z); altGroup.add(n); }
    for (const f of a.flow) flatArrow(f, C.line);
    for (const f of a.solid) flatArrow(f, C.pass);
    a.props?.(altGroup);
    for (const [x, z, c] of (showPeople ? a.people : [])) figure(x, z, c ?? 0xc0392b);
    return `<div class="cap">${a.cap}</div><div class="pro"><h4>Så här</h4><ul>${a.pro.map(p => `<li>${p}</li>`).join("")}</ul></div>
      ${a.con.length ? `<div class="con"><h4>Att tänka på</h4><ul>${a.con.map(p => `<li>${p}</li>`).join("")}</ul></div>` : ""}
      <div class="key"><span style="--c:${hex(C.line)}">Uppläggning</span><span style="--c:${hex(C.warm)}">Värme</span><span style="--c:${hex(C.prep)}">Förberedelse</span>
      <span style="--c:${hex(C.dirty)}">Smutsig disk</span><span style="--c:${hex(C.pass)}">Utlämning / Solid</span><span style="--c:${hex(C.drink)}">Dryck</span><span style="--c:#c0392b">● Team Plasma</span></div>`;
  }
  return { ALTS, C, hex, altGroup, showAlt, get current() { return current; }, get peopleVisible() { return showPeople; } };
}
