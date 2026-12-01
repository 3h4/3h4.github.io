// Instruktionsfilmer i 3D huset: animerade personer i salen, hallen och köket, en per grupp (Team Plasma, Solid, Liquid,
// Heavy lifters) plus möbleringen och gästernas ankomst. Bygger på instruktionerna i 3D salen (3d.html), men vägarna går
// genom husets riktiga dörrar och köket visar samma stadier som 3D köket (kok-stadier.js).
// Koordinater som i hus-3d.html: x = 0 vid salens västra vägg, z = 0 vid väggen bakom scenen, köket börjar på x = KX, z = KZ.
//
// ctx: { scene, mergeGeometries, KX, KZ, mats: { cloth, cover, chair, skin }, textSprite, tables(), layoutName(),
//        salGroup(), setStage(nyckel), goCam({pos, target, fov}), ALTS }
import { plateCarrier } from "./kok-stadier.js";   // vem som för ut tallrikarna, enligt modelltallrikarna (fliken Skyltar)
export function salInstructions(THREE, ctx) {
  const { KX, KZ } = ctx;
  const HALL_W = 8.5, TW = 0.75, C = 0.42, CG = 0.06, CD = C + CG;
  const COL = { solid: 0x16a085, liquid: 0x2e86c1, plasma: 0xc0392b, heavy: 0x7f8c8d, gas: 0x8e44ad, guest: 0xc9b99a };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const MAT = {
    plate: std(0xffffff, { roughness: 0.3 }), glass: std(0xcfe6ee, { transparent: true, opacity: 0.55, roughness: 0.05 }),
    bottle: std(0x2a1414, { roughness: 0.15 }), stack: std(0xf2f2ee, { roughness: 0.4 }), blob: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
  };
  const group = new THREE.Group(); ctx.scene.add(group);
  const easeOut = a => 1 - Math.pow(1 - a, 3);

  // ---------- Vägar (meter). Köksdörren z 18,88–19,68; öppningen hall–sal x 3,29–5,68 vid z 14,7.
  const KITCHEN = [KX + 1.5, KZ + 2.6];                                       // mitt på köksgolvet
  const VIA_KITCHEN = [[KX + 0.9, 19.28], [6.4, 19.28], [5.65, 18.5], [5.65, 15.3], [5.1, 14.4]];   // kök → köksdörren → hallens östra sida (mellan bufferten och avlastningen) → salen
  const HUBZ = 14.25;                                                          // tvärgången i salen närmast hallen
  const BUF = { x: 3.33, z: 15.65, w: 1.82, d: 0.75, top: 0.73 }, PICK = [4.24, 15.32], DOOR_IN = [4.3, 14.35];   // buffertbordet i hallen (stadium B–G)
  const OUTSIDE = [-3.7, 18.09];                                               // på farstukvistens trappa, utanför ytterdörren

  // ---------- Uppställningen: bord, platser och gångar räknas ur bordslistan i 3D huset
  let layout = null, seats = [];
  // platserna runt varje bord (t.seats); stolar utan bord (bare) har sina platser redan
  function withSeats(all) {
    for (const t of all.filter(t => !t.bare)) {
      const { t: nt = 0, b: nb = 0, l: nl = 0, r: nr = 0 } = t.s, mine = [];
      const put = (x, z, rot) => mine.push([x, z, rot]);
      for (let i = 0; i < nl; i++) put(t.x - CG - C / 2, t.y + (i + 0.5) * t.h / nl, -Math.PI / 2);
      for (let i = 0; i < nr; i++) put(t.x + t.w + CG + C / 2, t.y + (i + 0.5) * t.h / nr, Math.PI / 2);
      for (let i = 0; i < nt; i++) put(t.x + (i + 0.5) * t.w / nt, t.y - CG - C / 2, Math.PI);
      for (let i = 0; i < nb; i++) put(t.x + (i + 0.5) * t.w / nb, t.y + t.h + CG + C / 2, 0);
      t.seats = mine;
    }
    return all;
  }
  function readLayout() {
    const all = withSeats(ctx.tables()), tables = all.filter(t => !t.bare), bare = all.filter(t => t.bare);
    seats = [];
    for (const b of bare) seats.push(...b.seats);   // stolar utan bord, t.ex. längs väggen vid dansen
    for (const t of tables) seats.push(...t.seats);
    const long = tables.length && tables.every(t => t.h > t.w) && new Set(tables.map(t => t.x.toFixed(3))).size >= 2;   // långbord i minst två rader
    let rows = null, aisles = null, zTop = 0, zBot = 0;
    if (long) {
      rows = [...new Set(tables.map(t => +t.x.toFixed(3)))].sort((a, b) => a - b);
      aisles = [(rows[0] - CD) / 2, ...rows.slice(1).map((x, i) => (rows[i] + TW + x) / 2), (rows[rows.length - 1] + TW + CD + HALL_W) / 2];
      zTop = Math.min(...tables.map(t => t.y)); zBot = Math.max(...tables.map(t => t.y + t.h));
    }
    layout = { tables, bare, rows, aisles, zTop, zBot };
  }
  const nearestAisle = x => layout.aisles.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
  const tabLen = () => layout.zBot - layout.zTop;

  // ---------- Personer (samma proportioner som figurerna i 3D köket, ca 160 cm)
  const BODY = new THREE.CapsuleGeometry(0.17, 0.95, 4, 10), HEAD = new THREE.SphereGeometry(0.11, 14, 10), BLOB = new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2);
  const bodyMat = new Map(), bm = c => { if (!bodyMat.has(c)) bodyMat.set(c, std(c)); return bodyMat.get(c); };
  function person(color, lite) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(BODY, bm(color)); b.position.y = 0.66; b.castShadow = !lite; g.add(b);
    const h = new THREE.Mesh(HEAD, ctx.mats.skin); h.position.y = 1.5; g.add(h);
    const s = new THREE.Mesh(BLOB, MAT.blob); s.position.y = 0.012; s.renderOrder = 1; g.add(s);
    const carry = new THREE.Group(); carry.position.set(0, 1.02, -0.3); g.add(carry);
    g.userData = { carry, blob: s };
    return g;
  }
  const plateGeo = new THREE.CylinderGeometry(0.13, 0.1, 0.03, 20);
  const props = {
    plate: () => { const g = new THREE.Group(); for (const dx of [-0.14, 0.14]) { const p = new THREE.Mesh(plateGeo, MAT.plate); p.position.x = dx; g.add(p); } return g; },
    plate1: () => new THREE.Mesh(plateGeo, MAT.plate),
    glass: () => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.15, 12), MAT.glass); p.position.set(0.18, 0.05, 0.12); return p; },
    bottle: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.3, 12), MAT.bottle); g.add(b);
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.02, 0.1, 10), MAT.bottle); n.position.y = 0.2; g.add(n); g.position.set(0.18, 0.05, 0.1); return g; },
    stack: () => new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.18, 20), MAT.stack),
    glasses: () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.32), std(0x3b3f45)); g.add(t);   // bricka med glas
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.13, 10), MAT.glass); c.position.set(-0.15 + i * 0.1, 0.07, -0.1 + j * 0.1); g.add(c); } return g; },
    chair: () => { const g = new THREE.Group();   // en stol, buren framför sig
      const st = new THREE.Mesh(new THREE.BoxGeometry(C, 0.05, C), ctx.mats.cover); st.position.y = -0.2; g.add(st);
      const b = new THREE.Mesh(new THREE.BoxGeometry(C, 0.42, 0.05), ctx.mats.cover); b.position.set(0, 0.02, C / 2 - 0.03); g.add(b);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.03), ctx.mats.chair); l.position.set(dx * (C / 2 - 0.03), -0.44, dz * (C / 2 - 0.03)); g.add(l); }
      g.position.z = 0.05; return g; },
    chairs: () => { const g = new THREE.Group();   // fyra staplade stolar
      for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(C, 0.05, C), ctx.mats.cover); st.position.y = -0.25 + i * 0.09; g.add(st);
        const b = new THREE.Mesh(new THREE.BoxGeometry(C, 0.4, 0.04), ctx.mats.cover); b.position.set(0, -0.05 + i * 0.09, C / 2 - 0.02); g.add(b); }
      g.position.z = 0.12; return g; },
    thermos: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 14), std(0xb5bcc2, { metalness: 0.7, roughness: 0.3 })); g.add(b);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.06, 14), std(0x222222)); l.position.y = 0.18; g.add(l); g.position.set(0.18, 0.05, 0.1); return g; },
    table: () => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 1.82), std(0xe9e9e5, { roughness: 0.6 })); t.position.set(0.3, -0.25, 0.1); return t; },   // fällbord på högkant
  };

  // ---------- Ben: varje aktör går [{pts:[[x,z]…], carry, wait, sit, face, speed}]
  const SPEED = 1.25;
  function planLegs(start, legs, t0) {
    const segs = []; let t = t0, p = start;
    for (const L of legs) {
      for (const q of L.pts) {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]), v = L.speed || SPEED;
        if (d > 0.001) { segs.push({ t0: t, t1: t + d / v, a: p, b: q, carry: L.carry }); t += d / v; p = q; }
      }
      if (L.wait) { segs.push({ t0: t, t1: t + L.wait, a: p, b: p, carry: L.carryWait ?? L.carry, sit: L.sit, face: L.face }); t += L.wait; }
    }
    return { segs, end: t };
  }
  const rev = a => [...a].reverse();
  const plen = (p0, pts) => { let d = 0, p = p0; for (const q of pts) { d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return d; };
  const sv = x => String(x).replace(".", ",");
  const fmtT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  // ---------- Kameror för filmerna (följer bildtexterna om "Kameran följer instruktionen" är ikryssad)
  const k = (x, y, z) => [KX + x, y, KZ + z];
  const CAM = {
    salFranScenen: { pos: [4.25, 3.55, 3.3], target: [4.25, 0, 12.2], fov: 62 },
    salSnett: { pos: [0.5, 3.5, 3.6], target: [5.6, 0.3, 14.2], fov: 64 },
    salMotHallen: { pos: [4.25, 2.9, 5.2], target: [4.4, 0.6, 16.0], fov: 62 },
    salBakifran: { pos: [1.0, 3.2, 14.2], target: [5.2, 0.4, 4.5], fov: 64 },
    ytterdorren: { pos: [1.1, 1.6, 18.09], target: [-2.9, 1.3, 18.09], fov: 64 },
    entren: { pos: [-1.6, 1.7, 18.6], target: [2.5, 1.1, 17.4], fov: 66 },
    hallen: { pos: [1.85, 2.05, 20.7], target: [4.8, 0.8, 15.0], fov: 66 },
    hallenFranSalen: { pos: [4.35, 2.4, 12.1], target: [4.1, 0.8, 18.7], fov: 60 },
    serveringsbordet: { pos: k(-0.7, 2.15, 5.7), target: k(-3.4, 0.75, 3.0), fov: 64 },
    fordrinken: { pos: k(-5.2, 2.1, 0.55), target: k(-3.1, 0.75, 3.3), fov: 62 },
    koket: { pos: k(0.35, 1.95, 4.4), target: k(2.6, 0.9, 6.1), fov: 66 },          // sous vide-badet och bänken vid fönstret
    koketMotDorren: { pos: k(1.4, 1.75, 5.6), target: k(1.0, 1.0, 1.5), fov: 66 },
    trappan: { pos: k(1.95, 1.65, 3.6), target: k(1.75, 0.7, -1.3), fov: 60 },    // genom dörren till trappan: fällborden
    kokOchHall: { pos: k(-1.3, 2.25, 6.1), target: k(-1.8, 0.7, 1.4), fov: 70 },
  };

  // ---------- Instruktionerna. Varje bildtext: [tid eller "@märke", rubrik, text, kamera?, stadium?]
  const SCENARIOS = {
    setup: {
      name: "Möblering (förmiddagen)", team: "heavy", stage: "A",
      desc: "Borden ställs ut i rader från scenen och bakåt, dukarna läggs på och sist kommer stolarna.",
      build() {
        const n = layout.tables.length, T1 = n * 0.35 + 0.5, T2 = n * 0.35 + 2, T3 = T2 + n * 0.18 + 1;
        const parts = buildTables();
        return { actors: [], end: T3 + 3, steps: [
          [0, "Möblering", "Borden hämtas från möbelrummet och ställs ut ett i taget, från scenen och bakåt.", CAM.salFranScenen],
          [T1, "Duka", "Vita dukar på alla bord.", null],
          [T2, "Stolar", `Stolar runt borden, ${seats.length} platser.`, CAM.salBakifran],
          [T3, "Klart", "Kontrollera att gångarna mellan raderna är fria.", null],
        ], reveal: t => parts.forEach((p, i) => {
          const a = THREE.MathUtils.clamp((t - i * 0.35) / 0.5, 0, 1), b = THREE.MathUtils.clamp((t - T2 - i * 0.18) / 0.4, 0, 1);
          p.table.visible = a > 0; p.table.position.y = (1 - easeOut(a)) * 1.2;
          p.chairs.visible = b > 0; p.chairs.position.y = (1 - easeOut(b)) * 0.8;
        }) };
      },
    },
    guests: {
      name: "Gästerna kommer (17.00)", team: "guest", stage: "D", needsAisles: true,
      desc: "Ytterdörren → entrén (ytterkläderna) → hallen, där välkomstdrinken står → salen → platsen med namnkortet.",
      build() {
        const actors = [], pick = seats.filter((_, i) => i % 4 === 1).slice(0, 18);
        pick.forEach(([x, z, rot], i) => {
          const ax = nearestAisle(x), out = [x + Math.sin(rot) * 0.38, z + Math.cos(rot) * 0.38];
          const coat = [-0.9 + (i % 3) * 0.35, 19.2 + (i % 2) * 0.45], drink = [3.02, 17.0 + (i % 4) * 0.3];
          actors.push({ color: COL.guest, start: OUTSIDE, t0: i * 1.6, legs: [
            { pts: [[-1.2, 18.09], coat], wait: 2.2, face: Math.PI },
            { pts: [[0.6, 18.09], [2.3, 18.09], drink], wait: 1.2, face: -Math.PI / 2 },
            { pts: [[2.75, 15.3], [4.0, 14.45], [ax, HUBZ], [ax, out[1]], out], carry: "glass" },
            { pts: [[x, z]], wait: 9999, sit: true, face: rot, carry: "glass" },
          ] });
        });
        return { actors, steps: [
          [0, "17.00", "Gästerna kommer in genom ytterdörren på farstukvisten.", CAM.ytterdorren],
          [5, "Entrén", "Häng av ytterkläderna i entrén.", CAM.entren],
          [11, "Hallen", "Välkomstdrinken står på serveringsbordet i hallen, närmast salen.", CAM.hallen],
          [20, "Salen", "In i salen och vidare längs gångarna.", CAM.salMotHallen],
          [30, "Platsen", "Hitta din plats med hjälp av namnkortet.", CAM.salBakifran],
        ] };
      },
    },
    plasma: {
      name: "Team Plasma – köket", team: "plasma", stage: "A",
      desc: "Rundtur genom köksstadierna: fällborden ställs ut, fördrinken, förrätten, varmrätten och efterrätten. Samma upplägg som i fliken 3D köket.",
      build() {
        const A = ctx.ALTS, D = 9, list = [
          ["A", CAM.trappan, "16.00", "Team Plasma på plats. De tre fällborden står ihopfällda i trappuppgången."],
          ["B", CAM.kokOchHall, "Borden", A.B.cap],
          ["D", CAM.fordrinken, "17.00", A.D.cap],
          ["C", CAM.serveringsbordet, "Förrätten", A.C.cap],
          ["E", CAM.serveringsbordet, "Varmrätten", A.E.cap],
          ["E", CAM.koket, "Värmen", "Fläsket hålls varmt i sous vide-badet vid fönstret, terrinen i ugnen. Mats fyller på från avlastningen."],
          ["F", CAM.serveringsbordet, "Efterrätten", A.F.cap],
          ["F", CAM.koketMotDorren, "Disken", "Disken samlas vid diskbänken. Diskmaskinen sätts igång 21.00."],
        ];
        return { actors: [], end: list.length * D + 1, steps: list.map(([st, cam, h, txt], i) => [i * D, h, txt, cam, st]) };
      },
    },
    solid: {
      name: "Team Solid – varmrätten", team: "solid", stage: "E", fast: true, needsAisles: true, settings: true,
      desc: "Köket ställer färdiga tallrikar på buffertbordet vid öppningen mot salen. En bärare per långsida köar vid bordet, hämtar och serverar sin sida från scenen och bakåt. Klockan visar verklig tid.",
      build(S) { return mainCourse(S); },
    },
    liquid: {
      name: "Team Liquid – vinet", team: "liquid", stage: "G", needsAisles: true,
      desc: "Hämtar flaskorna på buffertbordet (salsidan), går längs gångarna och fyller på glasen.",
      build() {
        const hub = { start: i => [PICK[0] - 0.45 * (i % 4), PICK[1]], to: x => [DOOR_IN, [x, HUBZ]], back: x => [[x, HUBZ], DOOR_IN, PICK] };
        return serve("liquid", 6, 1, "bottle", 0, [
          [0, "Vinbjud", "Team Liquid hämtar flaskorna på buffertbordet i hallen, från salsidan.", CAM.hallenFranSalen],
          ["@aisle", "Gångarna", "En person per gång, två i de mittersta.", CAM.salMotHallen],
          ["@serve", "Servera", "Gå längs bordet och servera din rad – ett vinbjud per sort.", CAM.salBakifran],
          ["@done", "Klart", "Alla har fått vin. Flaskorna tillbaka till buffertbordet.", null],
        ], { walkAlong: true, hub });
      },
    },
    coffee: {
      name: "Kaffet – Team Liquid (20.00)", team: "liquid", stage: "F", needsAisles: true,
      desc: "Köket brygger kaffe och kokar tevatten 19.50. Team Liquid bär ut termosarna till borden 20.00.",
      build() {
        return serve("liquid", 6, 1, "thermos", 1.5, [
          [0, "19.50", "Köket brygger kaffe i två bryggare och fyller termosarna.", CAM.koket],
          ["@aisle", "20.00", "Team Liquid bär ut termosarna genom hallen.", CAM.salMotHallen],
          ["@serve", "Borden", "En termos med kaffe och en med te på varje bord.", CAM.salBakifran],
          ["@done", "Klart", "Kaffe och te till efterrätten.", null],
        ]);
      },
    },
    solidClear: {
      name: "Team Solid – avdukning (tallrikar)", team: "solid", stage: "F", needsAisles: true,
      desc: "Efter varmrätten och efterrätten: tallrikarna samlas från borden och bärs genom hallen till disken i köket.",
      build() {
        return serve("solid", 6, 2, "stack", 1.5, [
          [0, "Avdukning", "Team Solid tar bort tallrikarna – efter varmrätten 20.00 och efter efterrätten 21.00.", CAM.hallen],
          ["@serve", "Plocka", "Samla tallrikarna längs din sida av bordet, stapla dem.", CAM.salMotHallen],
          ["@return", "Påfyllningsbordet", "Ställ dem på påfyllningsbordet i hallen, vid köksväggen.", CAM.kokOchHall],
          ["@done", "Klart", "Alla tallrikar är borta från borden.", null],
        ], { reverse: true, route: TO_DROP });
      },
    },
    liquidClear: {
      name: "Team Liquid – avdukning (glas)", team: "liquid", stage: "F", needsAisles: true,
      desc: "Glasen samlas på brickor från borden och bärs genom hallen till disken i köket.",
      build() {
        return serve("liquid", 6, 2, "glasses", 1.8, [
          [0, "Avdukning", "Team Liquid tar bort glasen när middagen är slut, 21.00.", CAM.hallen],
          ["@serve", "Plocka", "Ställ glasen på brickan – tre glas per plats.", CAM.salMotHallen],
          ["@return", "Påfyllningsbordet", "Ställ brickan på påfyllningsbordet i hallen, vid köksväggen.", CAM.kokOchHall],
          ["@done", "Klart", "Alla glas är borta från borden.", null],
        ], { reverse: true, route: TO_DROP });
      },
    },
    heavy: {
      name: "Heavy lifters – möblera om för dans", team: "heavy", stage: "F", needsAisles: true,
      desc: "När Solid och Liquid har dukat av: först stolarna, sedan borden till möbelrummet. Sist ställs dansmöbleringen upp: sett mot scenen står tre bord till vänster och en rad vilstolar till höger.",
      build() { return rearrange(); },
    },
  };

  // ---------- Borden ett och ett (för möbleringen: husets sammanslagna möbler göms så länge)
  function buildTables(list = [...layout.tables, ...layout.bare], shown = false, single = false) {   // single: en del per stol (de bärs en och en)
    const { mergeGeometries } = ctx, out = [];
    const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const chairParts = (x, z, rot) => {
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(1, 1, 1));
      const g = (w, h, d, dx, y, dz) => new THREE.BoxGeometry(w, h, d).translate(dx, y, dz).applyMatrix4(m4);
      return { cover: [g(C, 0.05, C, 0, 0.46, 0), g(C, 0.42, 0.05, 0, 0.69, C / 2 - 0.025)], leg: legs.map(([a, b]) => g(0.03, 0.44, 0.03, a * (C / 2 - 0.03), 0.22, b * (C / 2 - 0.03))) };
    };
    for (const t of list.filter(t => !t.bare)) {
      const cx = t.x + t.w / 2, cz = t.y + t.h / 2, table = new THREE.Group(), chairs = new THREE.Group();
      const top = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(t.w, 0.04, t.h).translate(cx, 0.74, cz), new THREE.BoxGeometry(t.w + 0.04, 0.28, t.h + 0.04).translate(cx, 0.6, cz)]), ctx.mats.cloth);
      top.castShadow = true; table.add(top);
      const cov = [], leg = [];
      if (single) for (const seat of t.seats) {
        const p = chairParts(...seat), cg = new THREE.Group(); cg.add(new THREE.Mesh(mergeGeometries(p.cover), ctx.mats.cover), new THREE.Mesh(mergeGeometries(p.leg), ctx.mats.chair));
        cg.visible = shown; group.add(cg); out.push({ table: new THREE.Group(), chairs: cg, chair: true, seat, t, cx: seat[0], cz: seat[1] });
      } else for (const [x, z, rot] of t.seats) { const p = chairParts(x, z, rot); cov.push(...p.cover); leg.push(...p.leg); }
      if (cov.length) { chairs.add(new THREE.Mesh(mergeGeometries(cov), ctx.mats.cover), new THREE.Mesh(mergeGeometries(leg), ctx.mats.chair)); }
      table.visible = chairs.visible = shown;
      group.add(table, chairs); out.push({ table, chairs, t, cx, cz, isTable: true });
    }
    for (const b of list.filter(t => t.bare)) {   // stolarna längs väggen kommer sist, i grupper om sex (en vända var)
      for (let k = 0, step = single ? 1 : 6; k < b.seats.length; k += step) {
        const part = b.seats.slice(k, k + step), cov = [], leg = []; for (const [x, z, rot] of part) { const p = chairParts(x, z, rot); cov.push(...p.cover); leg.push(...p.leg); }
        const table = new THREE.Group(), chairs = new THREE.Group(); chairs.visible = shown;
        if (cov.length) chairs.add(new THREE.Mesh(mergeGeometries(cov), ctx.mats.cover), new THREE.Mesh(mergeGeometries(leg), ctx.mats.chair));
        group.add(table, chairs); out.push({ table, chairs, bare: true, chair: single, seat: part[0], cx: part.reduce((a, p) => a + p[0], 0) / part.length, cz: part.reduce((a, p) => a + p[1], 0) / part.length });
      }
    }
    const sal = ctx.salGroup(); if (sal) sal.visible = false;
    return out;
  }

  // ---------- Heavy lifters: stolarna först, sedan borden, till möbelrummet; sist dansmöbleringen
  // Varje vända är en uppgift: hämta stolarna vid ett bord (eller ett bord, eller en grupp väggstolar) och bära dit den ska.
  function rearrange() {
    // fem personer; en stol i taget till stolsvagnarna (vid fönstret i möbelrummet), borden till bordsvagnarna (vid östra väggen)
    const N = 5, DOOR = [8.2, 3.85], IN = [9.4, 3.85], FRONT = 3.4;   // möbelrummets pardörr i salens östra vägg (z 3,23–4,48)
    const DROP = { chair: [12.5, 5.1], table: [11.85, 4.35] };
    const from = buildTables(undefined, true, true), dance = buildTables(withSeats(ctx.layoutTables("dans")), false, true);
    // var man står: stolen tas från gångsidan (kortändarnas stolar från kortänden), borden från gången; dansborden från dansgolvssidan
    const standAt = p => {
      if (p.chair) { const [x, z, rot] = p.seat;
        if (Math.abs(Math.sin(rot)) < 0.5) return [x, z + Math.cos(rot) * 0.55];             // kortände
        return dance.includes(p) ? [x + Math.sin(rot) * 0.55, z] : [nearestAisle(x), z]; }  // långsida / väggrad
      return dance.includes(p) ? [p.t.x + p.t.w + 0.35, p.cz] : [nearestAisle(p.cx), p.cz];
    };
    const path = (q, kind) => [IN, DOOR, [q[0], FRONT], q];                 // från vagnarna, ut genom dörren, längs scenkanten
    const back = (q, kind) => [[q[0], FRONT], DOOR, IN, DROP[kind]];
    const startAt = i => [2.0 + i * 0.9, 3.45];   // de börjar i salen framför scenen
    const free = Array.from({ length: N }, (_, i) => ({ t: i * 0.6, pos: startAt(i), at: null })), legs = free.map(() => []);
    const byDoor = (a, b) => Math.hypot(a.cx - DOOR[0], a.cz - DOOR[1]) - Math.hypot(b.cx - DOOR[0], b.cz - DOOR[1]);
    const chairsOut = from.filter(p => p.chair).sort(byDoor), tablesOut = from.filter(p => p.isTable).sort(byDoor);
    const tablesIn = dance.filter(p => p.isTable), chairsIn = dance.filter(p => p.chair);
    const events = [];   // [tid, del, synlig, slag]
    let phaseStart = 0;
    const run = (list, kind, carryOut, gone) => {
      let last = phaseStart;
      for (const p of list) {
        let a = 0; for (let i = 1; i < N; i++) if (free[i].t < free[a].t) a = i;
        const A = free[a], L = legs[a], q = standAt(p);
        if (A.t < phaseStart) { L.push({ pts: [], wait: phaseStart - A.t, carry: null, face: Math.PI / 2 }); A.t = phaseStart; }
        if (A.at && carryOut) {   // in till dansen: hämta först vid rätt vagn
          L.push({ pts: [DROP[kind]], carry: null, wait: 0.6, carryWait: kind }); A.t += plen(A.pos, [DROP[kind]]) / SPEED + 0.6; A.pos = DROP[kind];
        }
        const go = A.at ? path(q, kind) : [[q[0], FRONT], q];   // första vändan: direkt från salen
        L.push({ pts: go, carry: carryOut ? kind : null, wait: 1.4, carryWait: carryOut ? null : kind });
        const at = A.t + plen(A.pos, go) / SPEED + 0.7;
        events.push([at, p, !gone, kind]);
        const home = back(q, kind);
        L.push({ pts: home, carry: carryOut ? null : kind, wait: 0.8, carryWait: null });
        A.t = at + 0.7 + plen(q, home) / SPEED + 0.8; A.pos = DROP[kind]; A.at = kind; last = Math.max(last, at);
      }
      return last;
    };
    // fas 1: stolarna, en i taget; fas 2: borden; fas 3: dansmöbleringen bärs in från vagnarna
    const t1 = 0; phaseStart = t1; const e1 = run(chairsOut, "chair", false, true);
    phaseStart = e1 + 1; const t2 = phaseStart; const e2 = run(tablesOut, "table", false, true);
    phaseStart = e2 + 1; const t3 = phaseStart; const e3a = run(tablesIn, "table", true, false);
    phaseStart = e3a + 0.5; const e3 = run(chairsIn, "chair", true, false);
    const actors = free.map((A, i) => ({ color: COL.heavy, start: startAt(i), t0: 0, legs: legs[i] }));
    return { actors, end: e3 + 6, phaseTimes: [0, t2, e2, t3, e3 + 1], steps: [
        [0, "Heavy lifters", "Ni behöver inte vara på plats tidigare.", CAM.salFranScenen],
        [t1 + 2, "Stolarna först", "Bär alla stolarna till sidorummet och lägg dem på stolsvagnarna.", CAM.salSnett],
        [t2, "Sedan borden", "Ställ upp tre bord på vänstersidan sett mot scenen.", CAM.salBakifran],
        [t3, "Dansen", "Sett mot scenen: tre bord till vänster, vilstolar längs högra väggen och fritt dansgolv i mitten.", CAM.salBakifran],
        [e3 + 1, "Klart", "23.45 hjälper alla gäster till att städa. Lokalen ska vara klar 00.15, då går vi till bussen.", null],
      ],
      reveal: t => {
        for (const p of from) { p.table.visible = true; p.chairs.visible = true; }
        for (const p of dance) { p.table.visible = false; p.chairs.visible = false; }
        for (const [at, p, show, what] of events) if (t >= at) p[what === "chair" ? "chairs" : "table"].visible = show;
      } };
  }

  // ---------- Varmrätten i realtid (som i 3D salen)
  const SOLID_DEF = { plate: 5, pick: 3, serve: 4, walk: 3, take: 2 };
  function mainCourse(S0) {
    const S = { ...SOLID_DEF, ...(S0 || {}) };
    const PLATE_EVERY = S.plate, FIRST = 5 * S.plate, PICK_T = S.pick, SERVE_T = S.serve, TAKE = S.take, WALK = S.walk / 3.6, CAP = 18;
    const queues = [];
    for (const tx of layout.rows) {
      const mine = seats.filter(([x]) => x > tx - 0.9 && x < tx + TW + 0.9), inEnd = x => x >= tx && x <= tx + TW;
      const top = mine.filter(([x, z]) => inEnd(x) && z < layout.zTop), bot = mine.filter(([x, z]) => inEnd(x) && z > layout.zBot);
      const left = mine.filter(([x]) => x < tx).sort((a, b) => a[1] - b[1]), right = mine.filter(([x]) => x > tx + TW).sort((a, b) => a[1] - b[1]);
      queues.push([...top, ...left], [...right, ...bot]);
    }
    const nCarry = queues.length, order = [];
    const standOf = ([x, z, rot]) => {
      if (Math.abs(rot) < 0.1) return { ax: x, z: HUBZ };
      if (Math.abs(Math.abs(rot) - Math.PI) < 0.1) return { ax: nearestAisle(x), z: layout.zTop - 0.55, fin: [x, layout.zTop - 0.55] };
      return { ax: nearestAisle(x), z };
    };
    const route = (a, b) => { const p = []; if (a.fin) p.push([a.ax, a.z]); if (Math.abs(a.ax - b.ax) > 0.01) p.push([a.ax, HUBZ], [b.ax, HUBZ]); p.push([b.ax, b.z]); if (b.fin) p.push(b.fin); return p; };
    const HUB = { ax: DOOR_IN[0], z: HUBZ }, N = queues.reduce((n, q) => n + q.length, 0);
    const prod = [], pick = [], deliver = new Array(N), avail = Array(nCarry).fill(0), legs = Array.from({ length: nCarry }, () => []);
    const ready = j => { while (prod.length <= j) { const i = prod.length; prod.push(Math.max(i ? prod[i - 1] + PLATE_EVERY : FIRST, i >= CAP ? pick[Math.floor((i - CAP) / TAKE)] : 0)); } return prod[j]; };
    const STEP = 0.5 / WALK, trips = [];
    let lastPick = -Infinity;
    for (let kk = 0; order.length < N; kk++) {
      let c = -1; for (let i = 0; i < nCarry; i++) if (queues[i].length && (c < 0 || avail[i] < avail[c])) c = i;
      const take = queues[c].splice(0, TAKE), idx = take.map(seat => order.push(seat) - 1), st = take.map(standOf);
      const tp = Math.max(avail[c], ready(idx[idx.length - 1]), lastPick + PICK_T + STEP);
      pick[kk] = lastPick = tp;
      const seq = [{ pts: [], wait: PICK_T, carry: null, carryWait: null, face: Math.PI }];
      const out = [DOOR_IN, ...route(HUB, st[0])];
      let t = tp + PICK_T + plen(PICK, out) / WALK, pos = out[out.length - 1];
      seq.push({ pts: out, carry: TAKE > 1 && idx.length > 1 ? "plate" : "plate1", speed: WALK, wait: SERVE_T, carryWait: idx.length > 1 ? "plate1" : null });
      deliver[idx[0]] = t + SERVE_T; t += SERVE_T;
      let last = st[0];
      if (idx.length > 1) {
        const p2 = route(st[0], st[1]); t += plen(pos, p2) / WALK; pos = p2[p2.length - 1];
        seq.push({ pts: p2, carry: "plate1", speed: WALK, wait: SERVE_T, carryWait: null });
        deliver[idx[1]] = t + SERVE_T; t += SERVE_T; last = st[1];
      }
      const back = [...route(last, HUB), DOOR_IN]; t += plen(pos, [...back, PICK]) / WALK;
      seq.push({ pts: back, carry: null, speed: WALK });
      trips.push({ c, arr: avail[c], tp, seq });
      avail[c] = t;
    }
    // kön vid buffertbordet: plats 0 vid upphämtningen, de andra på rad västerut längs bordets norra sida
    const slot = r => r ? [PICK[0] - 0.5 * r, PICK[1] - 0.05] : PICK;
    const aheadOf = (w, t) => trips.filter(v => v !== w && v.tp < w.tp && v.arr <= t + 0.01 && v.tp + PICK_T > t + 0.01);
    const starts = [];
    for (let c = 0; c < nCarry; c++) {
      const mine = trips.filter(v => v.c === c), L = legs[c];
      if (!mine.length) { starts.push(PICK); continue; }
      let t = 0, pos = slot(aheadOf(mine[0], 0).length); starts.push(pos);
      const walk = q => { const d = Math.hypot(q[0] - pos[0], q[1] - pos[1]); if (d > 0.001) { L.push({ pts: [q], carry: null, speed: WALK }); t += d / WALK; pos = q; } };
      const waitUntil = (T, face) => { if (T > t + 0.01) { L.push({ pts: [], wait: T - t, carry: null, face }); t = T; } };
      mine.forEach((w, n) => {
        if (n) walk(slot(aheadOf(w, w.arr).length));
        for (let ah = aheadOf(w, t); ah.length; ah = aheadOf(w, t)) { waitUntil(Math.min(...ah.map(v => v.tp + PICK_T)), -Math.PI / 2); walk(slot(aheadOf(w, t).length)); }
        waitUntil(w.tp, Math.PI);
        for (const leg of w.seq) { L.push(leg); t += plen(pos, leg.pts) / WALK + (leg.wait || 0); if (leg.pts.length) pos = leg.pts[leg.pts.length - 1]; }
      });
    }
    const done = Math.max(...deliver), actors = [];
    legs.forEach((L, c) => actors.push({ color: COL.solid, start: starts[c], t0: 0, legs: L }));
    for (const [x, z, rot] of seats) actors.push({ color: COL.guest, start: [x, z], t0: 0, lite: true, legs: [{ pts: [], wait: 9999, sit: true, face: rot }] });
    // tallrikarna på buffertbordet och på borden
    const bufPlates = [], seatPlates = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const p = new THREE.Mesh(plateGeo, MAT.plate); p.position.set(BUF.x + 0.145 + c * 0.27 + (r === 1 ? 0.135 : 0), BUF.top + 0.02, BUF.z + 0.14 + r * 0.234); p.visible = false; group.add(p); bufPlates.push(p);
    }
    for (const [x, z, rot] of order) {
      const p = new THREE.Mesh(plateGeo, MAT.plate); p.position.set(x - Math.sin(rot) * 0.42, 0.775, z - Math.cos(rot) * 0.42); p.visible = false; group.add(p); seatPlates.push(p);
    }
    const min = (done / 60).toFixed(1).replace(".", ","), lineMin = ((FIRST + (N - 1) * PLATE_EVERY) / 60).toFixed(1).replace(".", ",");
    const lag = done - prod[N - 1];
    const verdict = lag > 60 ? `Bärarna hinner inte med raden – ${Math.round(lag / 60)} min extra.` : `Bärarna hinner med – köket är flaskhalsen (${lineMin} min för ${N} tallrikar).`;
    return { actors, end: done + 4, steps: [
        [0, "Varmrätten", `Team Plasma lägger upp en tallrik var ${PLATE_EVERY}:e sekund vid serveringsbordet i hallen. Den första är klar efter ${FIRST} s.`, CAM.serveringsbordet],
        [FIRST, "Bufferten", `${plateCarrier("varmratt") || "Raden"} ställer varje färdig tallrik på buffertbordet vid öppningen mot salen.`, CAM.hallenFranSalen],
        [pick[0], "Team Solid", `En bärare per långsida (${nCarry} st). Ni köar längs buffertbordets salsida och hämtar en i taget – den som står först tar ${TAKE === 1 ? "nästa tallrik" : "nästa två tallrikar"}.`, null],
        [deliver[0], "Servera", `Var och en serverar sin sida, från scenen och bakåt. ${TAKE === 1 ? "En tallrik" : "Två tallrikar"} per vända.`, CAM.salSnett],
        [Math.min(done * 0.6, deliver[0] + 90), "Tempo", `Gångfart ${sv(S.walk)} km/h, ${sv(PICK_T)} s vid bufferten, ${sv(SERVE_T)} s per tallrik vid bordet.`, CAM.salBakifran],
        [done, "Klart", `Alla ${N} har fått varmrätten efter ${min} min. ${verdict}`, CAM.salFranScenen],
      ],
      hud: t => {
        const made = prod.filter(v => v <= t).length, taken = Math.min(N, TAKE * pick.filter(v => v <= t).length), served = deliver.filter(v => v <= t).length;
        const inBuf = Math.max(0, Math.min(CAP, made - taken));
        bufPlates.forEach((p, i) => p.visible = i < inBuf);
        seatPlates.forEach((p, i) => p.visible = deliver[i] <= t);
        return { big: fmtT(Math.min(t, done)), small: `${served} / ${N} har fått mat · buffert ${inBuf} / ${CAP}` };
      } };
  }

  // n personer fördelas på gångarna (mittgångarna får två, de serverar åt båda håll)
  // Avdukningen: Solid och Liquid ställer disken på påfyllningsbordet i hallen (vid köksväggen), inte inne i köket
  const DROP = [5.72, 15.55];   // västra sidan av påfyllningsbordet (x 6,18–6,93, z 15,15–16,97)
  const TO_DROP = { start: i => [DROP[0] - 0.05 - 0.15 * (i % 3), DROP[1] - 0.3 + 0.25 * Math.floor(i / 3)], to: x => [[5.45, 15.1], [5.1, 14.4], [x, HUBZ]], back: x => [[x, HUBZ], [5.1, 14.4], [5.45, 15.1], DROP] };
  function serve(team, n, trips, prop, wait, steps, { walkAlong = false, reverse = false, hub = null, route = null } = {}) {
    const A = layout.aisles, order = [], mids = A.slice(1, -1);
    for (const m of mids) order.push(m, m);
    order.push(A[0], A[A.length - 1]);
    const R = hub || route;
    const to = R ? R.to : x => [...VIA_KITCHEN, [x, HUBZ]];
    const back = R ? R.back : x => [[x, HUBZ], ...rev(VIA_KITCHEN), KITCHEN];
    const actors = [];
    for (let i = 0; i < n; i++) {
      const ax = order[i % order.length], dup = order.indexOf(ax) !== i % order.length;
      const x = ax + (dup ? 0.22 : (mids.includes(ax) ? -0.22 : 0)), legs = [];
      if (hub) legs.push({ pts: [], wait: 2, carryWait: null, face: Math.PI }, { pts: [], wait: 0.6, carryWait: prop, face: Math.PI });   // tar flaskan från bordet
      for (let kk = 0; kk < trips; kk++) {
        const len = tabLen(), z = layout.zTop + (kk + 0.5) / trips * len + (dup ? len / (trips * 2) * 0.5 : 0);
        if (walkAlong) {
          legs.push({ pts: [...to(x), [x, layout.zBot]], carry: prop });
          for (let s = 0; s < 6; s++) legs.push({ pts: [[x, layout.zBot - (s + 1) * len / 6]], carry: prop, wait: 1.2 });
          legs.push({ pts: [[x, layout.zBot + 0.3], ...back(x)], carry: prop });
        } else if (reverse) {
          legs.push({ pts: [...to(x), [x, z]], carry: null, wait, carryWait: null });
          legs.push({ pts: [[x, z + 0.01]], carry: prop });
          legs.push({ pts: back(x), carry: prop, wait: 1, carryWait: null });
        } else {
          legs.push({ pts: [...to(x), [x, z]], carry: prop, wait, carryWait: null });
          legs.push({ pts: back(x), carry: null, wait: 1.5, carryWait: prop });
        }
      }
      actors.push({ color: COL[team], start: R ? R.start(i) : KITCHEN, t0: i * 0.9, legs });
    }
    return { actors, steps };
  }

  // ---------- Uppspelning
  let run = null, actorMeshes = [], lastStep = null;
  function clear() {
    group.clear(); for (const m of actorMeshes) ctx.scene.remove(m.mesh); actorMeshes = [];
    const sal = ctx.salGroup(); if (sal) sal.visible = true;
  }
  function start(key, settings, onlyTeam) {
    clear(); readLayout(); lastStep = null;
    const sc = SCENARIOS[key];
    if (sc.needsAisles && !layout.aisles) return null;
    const plan = sc.build(settings);
    let end = plan.end || 0;
    for (const a of plan.actors) {
      if (onlyTeam && a.color !== COL[onlyTeam]) continue;
      const p = planLegs(a.start, a.legs, a.t0), mesh = person(a.color, a.lite);
      const finite = p.segs.filter(s => s.t1 - s.t0 < 500);
      end = Math.max(end, finite.length ? finite[finite.length - 1].t1 + 2 : 0);
      mesh.position.set(a.start[0], 0, a.start[1]); mesh.visible = false;
      ctx.scene.add(mesh); actorMeshes.push({ mesh, segs: p.segs, t0: a.t0, carrying: undefined });
    }
    // bildtexter som "@serve" knyts till när första personen faktiskt kommer dit
    const segs = actorMeshes[0]?.segs || [], firstWait = segs.find(s => s.a === s.b && s.t0 > (actorMeshes[0]?.t0 ?? 0) + 2.7);
    const aisleIn = segs.find(s => s.a !== s.b && Math.abs(s.b[1] - HUBZ) < 1e-6)?.t1;   // när första personen kommer in i salen
    const at = { "@aisle": aisleIn, "@serve": firstWait?.t0, "@return": firstWait?.t1, "@done": end - 2 };
    plan.steps = plan.steps.map(([t, ...r]) => [typeof t === "string" ? at[t] ?? 0 : t, ...r]).sort((a, b) => a[0] - b[0]);
    run = { key, sc, plan, end, t: 0 };
    return run;
  }
  function stop() { clear(); run = null; lastStep = null; }
  // Ställer allt i läge t (sekunder). Returnerar bildtext, klocka och om bildtexten just bytts.
  function seek(t, followCam) {
    if (!run) return null;
    const T = Math.max(0, t);
    run.plan.reveal?.(T);
    const hud = run.plan.hud?.(T) || null;
    for (const A of actorMeshes) {
      const m = A.mesh;
      if (T < A.t0) { m.visible = false; continue; }
      const s = A.segs.find(s => T < s.t1) || A.segs[A.segs.length - 1];
      if (!s) continue;
      const kk = s.t1 > s.t0 ? THREE.MathUtils.clamp((T - s.t0) / (s.t1 - s.t0), 0, 1) : 1;
      m.visible = true;
      m.position.x = s.a[0] + (s.b[0] - s.a[0]) * kk;
      m.position.z = s.a[1] + (s.b[1] - s.a[1]) * kk;
      const moving = s.a !== s.b;
      if (moving) m.rotation.y = Math.atan2(-(s.b[0] - s.a[0]), -(s.b[1] - s.a[1]));
      else if (s.face !== undefined) m.rotation.y = s.face;
      m.position.y = s.sit ? -0.3 : (moving ? Math.abs(Math.sin(T * 9)) * 0.03 : 0);
      m.userData.blob.position.y = 0.012 - m.position.y;
      if (A.carrying !== s.carry) { const c = m.userData.carry; c.clear(); if (s.carry) c.add(props[s.carry]()); A.carrying = s.carry; }
    }
    const step = [...run.plan.steps].reverse().find(s => T >= s[0]) || null, changed = step !== lastStep;
    if (changed) {
      lastStep = step;
      if (step?.[4]) ctx.setStage(step[4]);
      if (step?.[3] && followCam) ctx.goCam(step[3]);
    }
    return { step, changed, hud, progress: Math.min(1, T / run.end) };
  }
  const actorPositions = () => actorMeshes.filter(a => a.mesh.visible).map(a => a.mesh.position);
  return { SCENARIOS, CAM, SOLID_DEF, makeProp: key => props[key](), start, stop, seek, actorPositions, get run() { return run; }, hasAisles: () => { readLayout(); return !!layout.aisles; } };
}
