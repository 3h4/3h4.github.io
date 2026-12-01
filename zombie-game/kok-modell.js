// Köket, hallen, WC och trappkorridoren i Danmarks bygdegård som 3D-modell (rummen och den fasta inredningen).
// Används av 3D köket (kok-3d.html) och 3D huset (hus-3d.html), så att ändringar i köket syns i båda.
// Koordinater i meter. x = 0 vid kökets västra vägg (mot hallen) → 3,0 vid östra (ytterväggen).
// z = 0 vid kökets norra vägg (dörr till trappan) → 6,4 vid södra (fönster, U-köket). y = upp. Hallen ligger på x −5,5 … 0.
export const hallEntrance = { start: 2.88, end: 4.22, height: 2.22 }; // z från hallens norra vägg
export const W = 3.0, L = 6.4, H = 2.5;

// scene: gruppen som modellen läggs i. opts.ground = false: ingen markyta runt rummen.
export function buildKitchen(THREE, scene, opts = {}) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
  const M = {
    floor: std(0x5a5c5e, { roughness: 0.9 }), wall: std(0xc4bfb4, { side: THREE.FrontSide }), tile: std(0xd9d9d5, { roughness: 0.3 }), skirting: std(0x6d6f71), casing: std(0xfafaf8, { roughness: 0.45 }), sill: std(0xc9a46e), cap: std(0x2c3445),
    corridorWall: std(0xe8d98a), hallWall: std(0xd9cfb8), panel: std(0x5a3a24, { roughness: 0.6 }), hallFloor: std(0x8f6a43, { roughness: 0.85 }),
    darkWood: std(0x5e3820, { roughness: 0.85 }), brass: std(0xc9a14a, { metalness: 0.8, roughness: 0.3 }), candle: std(0xfff8e6), redSeat: std(0x8e3b2e), blueCab: std(0x22384c, { roughness: 0.6 }),
    curtain: std(0xf1eee6, { side: THREE.DoubleSide, roughness: 0.9 }), stair: std(0x8fb89a), carpet: std(0x8c8a97),
    cab: std(0xf3f3f1, { roughness: 0.5 }), cabGrey: std(0xa9aeb1, { roughness: 0.5 }), gap: std(0x2a2a2a),
    top: std(0x4b4e52, { roughness: 0.55 }), steel: std(0xc6c9cc, { metalness: 0.75, roughness: 0.32 }),
    steelDark: std(0x8d9196, { metalness: 0.7, roughness: 0.4 }), black: std(0x151515, { roughness: 0.25 }),
    glass: std(0xbfe0ef, { transparent: true, opacity: 0.35, roughness: 0.05 }), frame: std(0xffffff, { roughness: 0.4 }),
    bin: std(0x2b2b2b, { roughness: 0.8 }), blue: std(0x2a6fb5), red: std(0xc0392b), green: std(0x4f7f4a),
    door: std(0xf7f7f5), fridge: std(0xe4e6e7, { metalness: 0.25, roughness: 0.35 }), skin: std(0xf0c9a5), person: std(0x16a085),
  };

  // Låda med minhörn (x, y, z) och storlek (w, h, d)
  let count = 0;   // varje låda lite olika stor (0,25–1,5 mm), så att ytor i samma plan inte flimrar
  function B(parent, x, y, z, w, h, d, m, shadow = true) {
    const e = 0.00025 * (1 + (count++ % 6));
    const o = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * e, h + 2 * e, d + 2 * e), m);
    o.position.set(x + w / 2, y + h / 2, z + d / 2);
    o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  }
  function textSprite(text, { size = 0.13, color = "#17223b", bg = "rgba(255,253,248,.95)" } = {}) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), px = 56, lines = String(text).split("\n"), lh = px * 1.2;   // "\n" ger flera rader
    const font = `600 ${px}px -apple-system, Segoe UI, sans-serif`;
    g.font = font; const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + px * 0.8;
    c.width = w; c.height = px * 0.3 + lh * lines.length; g.font = font;
    g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, c.height, px * 0.35); g.fill();
    g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((l, i) => g.fillText(l, w / 2, px * 0.15 + lh * (i + 0.5) + 2));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    const k = size * c.height / (px * 1.5); s.scale.set(k * w / c.height, k, 1);   // samma textstorlek oavsett antal rader
    s.renderOrder = 20; return s;
  }
  // skylt platt på en vägg: samma text som textSprite men som en tunn platta. rotY: π/2 = västra väggen (vänd mot köket)
  function wallSign(text, x, y, z, rotY, opts = {}) {
    const sp = textSprite(text, opts), m = new THREE.Mesh(new THREE.PlaneGeometry(sp.scale.x, sp.scale.y), new THREE.MeshBasicMaterial({ map: sp.material.map, transparent: true }));
    m.position.set(x, y, z); m.rotation.y = rotY; return m;
  }

  // ---------- Rummet: golv, väggar som bara syns inifrån (dockskåpseffekt), fönster och dörrar
  const room = new THREE.Group(); scene.add(room);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std(0xe7e1d4)); outside.rotation.x = -Math.PI / 2; outside.position.set(W / 2, -0.01, L / 2); outside.receiveShadow = true; if (opts.ground !== false) room.add(outside);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, L), M.floor); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0.001, L / 2); fl.receiveShadow = true; room.add(fl);
  // golvplattor
  const grid = new THREE.GridHelper(Math.max(W, L), Math.max(W, L) / 0.3, 0x4a4c4e, 0x4a4c4e); grid.position.set(W / 2, 0.003, L / 2); grid.material.opacity = 0.35; grid.material.transparent = true;
  grid.scale.set(W / Math.max(W, L) * 0.985, 1, L / Math.max(W, L) * 0.99); room.add(grid);   // ytterlinjerna en bit innanför väggarna, annars flimrar de mot golvlisten
  // En vägg = plan med normal inåt, med öppningar [från, till, nederkant, överkant] längs väggen
  function wall(len, openings, place, tiles = [], o = {}) {
    const Hw = H - 0.025;   // väggen slutar strax under den mörka listen så de inte flimrar mot varandra
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, Hw), new THREE.Vector2(0, Hw)]);
    for (const [a, b, lo, hi] of openings) shape.holes.push(new THREE.Path([new THREE.Vector2(a, lo), new THREE.Vector2(b, lo), new THREE.Vector2(b, hi), new THREE.Vector2(a, hi)]));
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), o.mat || M.wall); m.receiveShadow = !o.mat; g.add(m);   // hallens väggar tar inte emot skuggor från köket genom väggen
    for (const [a, b, lo, hi] of tiles) { const t = new THREE.Mesh(new THREE.PlaneGeometry(b - a, hi - lo), o.tileMat || M.tile); t.position.set((a + b) / 2, (lo + hi) / 2, 0.006); g.add(t); }
    // fotlist utom vid dörrar
    const doors = openings.filter(o => o[2] === 0).sort((p, q) => p[0] - q[0]);
    let x0 = 0;
    for (const [a, b] of [...doors, [len, len]]) {
      if (a - x0 > 0.01) { const sk = new THREE.Mesh(new THREE.BoxGeometry(a - x0, 0.07, 0.012), M.skirting); sk.position.set((x0 + a) / 2, 0.035, 0.006); g.add(sk); }
      x0 = b;
    }
    // dörrkarm (foder runt öppningen) och tröskel
    for (const [a, b, , hi] of doors) {
      const k = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), M.casing); m.position.set(x, y, 0.015); m.castShadow = true; g.add(m); };
      k(0.07, hi + 0.07, a - 0.035, (hi + 0.07) / 2); k(0.07, hi + 0.07, b + 0.035, (hi + 0.07) / 2); k(b - a + 0.14, 0.07, (a + b) / 2, hi + 0.035);
      if (!o.noJamb) for (const [w, x] of [[0.14, a], [0.14, b]]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.02, hi, 0.14), M.casing); j.position.set(x, hi / 2, -0.07); g.add(j); }
      if (!o.noJamb) { const th = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.02, 0.14), M.sill); th.position.set((a + b) / 2, 0.01, -0.07); th.receiveShadow = true; g.add(th); }
    }
    place(g); room.add(g); return g;
  }
  // norra väggen (z=0), sedd inifrån: går från x=0 till 3
  wall(W, [[1.5, 2.3, 0, 2.05]], g => { g.position.set(0, 0, 0); }, [[0.7, 1.4, 0.9, 1.45]]);
  // södra väggen (z=L), sedd inifrån: vänd 180°, går från x=3 till 0
  wall(W, [[0.69, 1.48, 0.99, 1.87]], g => { g.position.set(W, 0, L); g.rotation.y = Math.PI; }, [[0, 0.69, 0.9, 1.37], [1.48, 3, 0.9, 1.37], [0.69, 1.48, 0.9, 0.99]]);   // fönster x 1,52–2,31 (efter fotot)
  // västra väggen (x=0), sedd inifrån: går från z=L till 0. Dörr till hallen z 5,0–5,8
  wall(L, [[L - 4.98, L - 4.18, 0, 2.05]],   // köksdörr z 4,18–4,98 (efter bilden från hallen: ca 60 cm vägg till skåpet)
     g => { g.position.set(0, 0, L); g.rotation.y = Math.PI / 2; }, [[L - 3.9, L, 0.85, 2.0], [0, L - 4.98, 0.9, 1.45], [L - 4.18, L - 3.9, 0.9, 1.45]]);
  // östra väggen (x=W), sedd inifrån: går från z=0 till L. Fönster över arbetsbordet
  wall(L, [[1.4, 2.6, 1.0, 2.1]], g => { g.position.set(W, 0, 0); g.rotation.y = -Math.PI / 2; }, [[4.6, 5.8, 0.9, 1.45]]);
  // Väggkontur: 12 cm tjocka väggar ritade som mörk list i takhöjd + en mörk remsa i golvet, som på en planritning
  {
    const T = 0.12;
    const seg = (x, z, w, d, gaps = []) => {
      B(room, x, H - 0.02, z, w, 0.04, d, M.cap, false);
      const along = w > d ? "x" : "z", start = along === "x" ? x : z, end = start + (along === "x" ? w : d);
      let p = start;
      for (const [a, b] of [...gaps, [end, end]]) {
        if (a > p) B(room, along === "x" ? p : x, 0, along === "x" ? z : p, along === "x" ? a - p : w, 0.02, along === "x" ? d : a - p, M.cap, false);
        p = b;
      }
    };
    seg(-T, -T, W + 2 * T, T, [[1.5, 2.3]]);            // norra, dörr till trappan
    seg(-T, L, W + 2 * T, T);                            // södra
    seg(-T, 0, T, L, [[4.18, 4.98]]);                    // västra, dörr till hallen
    seg(W, 0, T, L);                                     // östra
    // vertikala hörnlinjer
    for (const [x, z] of [[0, 0], [W, 0], [0, L], [W, L]]) B(room, x - 0.006, 0, z - 0.006, 0.012, H, 0.012, M.cap, false);
  }
  // Bortom dörren i norr: bakingången (köksingången). Till höger ytterdörren mot parkeringen och ett högt fönster,
  // längst bort den gula dörren till den privata trappan upp till vaktmästarbostaden.
  // opts.backDoorLeaf = false: utan dörrblad i ytterdörren (3D huset sätter ett eget som går att öppna).
  {
    const c = new THREE.Group(), cz = -1.9, cx = 1.35;
    B(c, cx, -0.01, cz, W - cx, 0.01, -cz, M.carpet, false);               // golvet går ända ut till ytterväggen
    const pl = (w, h, x, y, z, ry, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; c.add(o); };
    pl(-cz, H, cx, H / 2, cz / 2, Math.PI / 2, M.corridorWall);             // vänster vägg
    pl(W - cx, H, (cx + W) / 2, H / 2, cz, 0, M.corridorWall);              // bortre vägg
    // höger vägg = ytterväggen: högt fönster längst in och ytterdörren närmast köksdörren
    wall(-cz, [[0.1, 0.75, 0.9, 2.2], [0.9, 1.75, 0, 2.1]], g => { g.position.set(W, 0, cz); g.rotation.y = -Math.PI / 2; }, [], { mat: M.corridorWall, noJamb: true });
    wall(W - cx, [[W - 2.3, W - 1.5, 0, 2.05]], g => { g.position.set(W, 0, -0.12); g.rotation.y = Math.PI; }, [], { mat: M.corridorWall, noJamb: true });   // köksväggen sedd från bakingången, med köksdörren
    if (opts.backDoorLeaf !== false) {
      const d = new THREE.Group(); d.position.set(W + 0.03, 0, -0.15); c.add(d);
      B(d, -0.02, 0, -0.85, 0.04, 2.08, 0.85, M.green);
      for (const [z0, y0] of [[-0.78, 1.05], [-0.42, 1.05], [-0.78, 1.55], [-0.42, 1.55]]) B(d, -0.025, y0, z0, 0.05, 0.42, 0.3, M.glass, false);
    }
    const fw = std(0xf0e6b0);
    B(c, 1.45, 0, cz + 0.01, 0.62, 2.0, 0.03, fw);                          // gul dörr till trappan (stängd)
    B(c, 1.95, 0.95, cz + 0.04, 0.09, 0.02, 0.03, M.brass, false);           // handtag
    c.add(wallSign("Privat", 1.76, 1.55, cz + 0.045, 0, { size: 0.07 }));
    room.add(c);
    const t = textSprite("Trappa upp (privat)", { size: 0.11 }); t.position.set(1.76, 2.25, cz + 0.2); room.add(t);
  }
  // Hallen väster om köket (5,5 × 6,4 m). Enligt bilden: trägolv, mörk träpanel nedtill, tre blyinfattade fönster i söder.
  B(room, -5.5, -0.005, 0, 5.5, 0.005, L, M.hallFloor, false);
  {
    const hall = { mat: M.hallWall, tileMat: M.panel }, P = 0.9;   // panelhöjd
    // södra väggen (fönstren), sedd inifrån hallen: x = -s
    wall(5.5, [[1.35, 2.3, 1.0, 2.0], [2.45, 3.4, 1.0, 2.0], [3.55, 4.5, 1.0, 2.0]], g => { g.position.set(0, 0, L); g.rotation.y = Math.PI; }, [[0, 5.5, 0, P]], hall);   // tre fönster, symmetriskt under nocken som på fotot av södra gaveln
    // västra väggen med dörren ut (entrén): z = L - s
    const jambA=L-hallEntrance.end, jambB=L-hallEntrance.start;
    wall(L, [[jambA,jambB,0,hallEntrance.height]], g => { g.position.set(-5.5,0,L); g.rotation.y=Math.PI/2; }, [[0,jambA,0,P],[jambB,L,0,P]], hall);
    // norra väggen med den breda öppningen mot stora salen: x = -5,5 + s
    wall(5.5, [[1.76, 4.15, 0, 2.3]], g => { g.position.set(-5.5, 0, 0); }, [[0, 1.76, 0, P], [4.15, 5.5, 0, P]], hall);   // öppning mot salen 1,76–4,15 m från västra väggen
    // östra väggen = köksväggen sedd från hallen, med köksdörren: z = s
    wall(L, [[4.18, 4.98, 0, 2.05]], g => { g.position.set(-0.015, 0, 0); g.rotation.y = -Math.PI / 2; }, [[0, 4.18, 0, P], [4.98, L, 0, P]], { ...hall, noJamb: true });   // karm och tröskel ritas bara från köket (annars flimrar de dubbla); 1,5 cm ut i hallen så köksinredningen mot väggen inte lyser igenom
    const T = 0.12;
    B(room, -5.5 - T, H - 0.02, -T, T, 0.04, L + 2 * T, M.cap, false);
    B(room, -5.5 - T, H - 0.02, L, 5.5 + T, 0.04, T, M.cap, false);
    B(room, -5.5 - T, H - 0.02, -T, 1.76 + T, 0.04, T, M.cap, false); B(room, -1.35, H - 0.02, -T, 1.35, 0.04, T, M.cap, false);
    // fönsterkarmar och gardiner
    for (const cx of [-1.825, -2.925, -4.025]) {
      windowAt(cx, L - 0.02, 0.95, 0, 1.0, 2.0);
      for (const dx of [-0.6, 0.6]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1.25), M.curtain); c.position.set(cx + dx, 1.5, L - 0.09); room.add(c); }
    }
    // WC (opts.wc = false: utan toaletten, t.ex. när 3D huset bygger sin egen)
    if (opts.wc !== false) {
    B(room, -6.97, -0.004, 0, 1.47, 0.004, 1.25, std(0xd9dcdc), false);
    wall(1.25, [], g => { g.position.set(-6.97, 0, 1.25); g.rotation.y = Math.PI / 2; }, [[0, 1.25, 0, 1.2]], { mat: std(0xe9e8e3), tileMat: std(0xf4f4f2) });     // västra
    wall(1.47, [], g => { g.position.set(-6.97, 0, 0); }, [[0, 1.47, 0, 1.2]], { mat: std(0xe9e8e3), tileMat: std(0xf4f4f2) });                                     // norra
    wall(1.47, [[0.15, 0.95, 0, 2.05]], g => { g.position.set(-5.5, 0, 1.25); g.rotation.y = Math.PI; }, [[0, 0.15, 0, 1.2], [0.95, 1.47, 0, 1.2]], { mat: std(0xe9e8e3), tileMat: std(0xf4f4f2) });   // södra, dörr
    wall(1.25, [], g => { g.position.set(-5.515, 0, 0); g.rotation.y = -Math.PI / 2; }, [[0, 1.25, 0, 1.2]], { mat: std(0xe9e8e3), tileMat: std(0xf4f4f2) });          // östra (mot hallen)
    B(room, -6.97 - T, H - 0.02, -T, 1.47 + T, 0.04, T, M.cap, false); B(room, -6.97 - T, H - 0.02, -T, T, 0.04, 1.25 + 2 * T, M.cap, false); B(room, -6.97 - T, H - 0.02, 1.25, 1.47, 0.04, T, M.cap, false);
    { const wc = new THREE.Group(), por = std(0xffffff, { roughness: 0.25 });
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.4, 20), por); bowl.scale.z = 1.35; bowl.position.set(-6.45, 0.2, 0.32); wc.add(bowl);
      B(wc, -6.65, 0.4, 0.02, 0.4, 0.4, 0.18, por);                                    // cistern
      B(wc, -6.66, 0.4, 0.06, 0.42, 0.03, 0.55, por);                                  // sits/lock
      B(wc, -5.95, 0.78, 0.02, 0.42, 0.12, 0.34, por);                                 // tvättställ
      B(wc, -5.98, 1.05, 0.0, 0.48, 0.6, 0.015, std(0xcfe3ec, { metalness: 0.6, roughness: 0.1 }), false);   // spegel
      wc.traverse(o => { if (o.isMesh) o.castShadow = true; }); room.add(wc); }
    }
    const lb = (t, x, z, y = 0.5) => { const o = textSprite(t, { size: 0.16 }); o.position.set(x, y, z); room.add(o); };
    lb("Till stora salen ↑", -2.55, -0.35); if (opts.wc !== false) lb("WC", -6.2, 0.9, 1.3); lb("Entré", -5.85, 3.56);
  }
  // Högtalare ovanför dörren och taklampor
  B(room, 1.3, 2.18, 0.0, 0.14, 0.22, 0.12, M.casing);
  for (const z of [1.6, 4.6]) { const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), new THREE.MeshBasicMaterial({ color: 0xfffbf0 })); lamp.rotation.x = Math.PI / 2; lamp.position.set(1.5, H - 0.02, z); (opts.ceilingFixtures || room).add(lamp); }   // syns bara underifrån
  // Hallens ljuskrona över serveringsbordet.
  {
    const lamp = new THREE.Group();
    lamp.position.set(-2.75,H,3.8); (opts.ceilingFixtures || room).add(lamp);
    const metal = std(0xb18a4b,{metalness:0.62,roughness:0.33});
    const glow = std(0xfff6dc,{emissive:0xffdd96,emissiveIntensity:0.65});
    function part(geometry,material,x,y,z) {
      const mesh = new THREE.Mesh(geometry,material); mesh.position.set(x,y,z); lamp.add(mesh);
    }
    part(new THREE.CylinderGeometry(0.085,0.06,0.035,24),metal,0,-0.018,0);
    part(new THREE.CylinderGeometry(0.011,0.016,0.32,12),metal,0,-0.18,0);
    part(new THREE.SphereGeometry(0.047,18,12),metal,0,-0.335,0);
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3, dx=Math.cos(a), dz=Math.sin(a);
      const curve=new THREE.CatmullRomCurve3([[0,-0.32],[0.15,-0.39],[0.235,-0.36],[0.27,-0.27]].map(([r,y])=>new THREE.Vector3(dx*r,y,dz*r)));
      part(new THREE.TubeGeometry(curve,14,0.01,8,false),metal,0,0,0);
      part(new THREE.CylinderGeometry(0.048,0.024,0.022,18),metal,dx*0.27,-0.27,dz*0.27);
      part(new THREE.CylinderGeometry(0.016,0.017,0.085,12),M.candle,dx*0.27,-0.217,dz*0.27);
      part(new THREE.SphereGeometry(0.019,12,10).scale(1,1.55,1),glow,dx*0.27,-0.151,dz*0.27);
    }
  }
  // fönster: karm och glas
  function windowAt(cx, cz, w, rotY, y0 = 1.0, y1 = 2.1, grid = null) {
    const g = new THREE.Group(), h = y1 - y0, yc = (y0 + y1) / 2;
    const add = (x, y, ww, hh, d = 0.06) => { const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, d), M.frame); m.position.set(x, y, 0); g.add(m); };
    add(0, y0, w, 0.05); add(0, y1, w, 0.05); add(-w / 2, yc, 0.05, h); add(w / 2, yc, 0.05, h); add(0, yc, 0.04, h);
    if (grid) {
      const [cols, rows] = grid, sw = w / 2;
      for (const x0 of [-w / 2, 0]) for (let i = 1; i < cols; i++) add(x0 + i * sw / cols, yc, 0.015, h, 0.03);
      for (let j = 1; j < rows; j++) add(0, y0 + j * h / rows, w, 0.015, 0.03);
    } else add(0, yc, w, 0.03);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass); gl.position.y = yc; g.add(gl);
    g.position.set(cx, 0, cz); g.rotation.y = rotY; room.add(g);
  }
  windowAt(1.915, L - 0.02, 0.79, 0, 0.99, 1.87, [3, 4]);   // spröjsat: 3 × 4 rutor per båge
  windowAt(W - 0.02, 2.0, 1.2, Math.PI / 2);
  const lbl = (t, x, y, z, s) => { const o = textSprite(t, { size: s || 0.14 }); o.position.set(x, y, z); room.add(o); };
  lbl("Till hallen / salen", 0.05, 1.75, 4.58);
  lbl("Dörr till trappan · köksingång", 1.9, 2.25, 0.05);

  // ---------- Inredning. Varje sak: namn, mått, beskrivning och hur den byggs.
  const items = [];
  function item(name, dims, info, build) {
    const g = new THREE.Group(); build(g);
    g.traverse(o => { if (o.isMesh) o.userData.item = g; });
    g.userData = { name, dims, info, upper: false };
    scene.add(g); items.push(g); return g;
  }
  // Bänkskåp med lådfronter. faceDir: riktningen fronten vetter mot. cols: [[bredd, antal lådor]]
  function baseRun(g, x, z, w, d, face, cols, topOverhang = 0.02) {
    B(g, x + (face === "-x" ? 0.065 : 0), 0, z + (face === "-z" ? 0.065 : 0),
      w - (face.endsWith("x") ? 0.065 : 0), 0.1, d - (face.endsWith("z") ? 0.065 : 0), M.gap, false);                                  // sockel
    B(g, x, 0.1, z, w, 0.77, d, M.cab);                                      // stomme
    const t = B(g, x - (face === "-x" ? topOverhang : 0), 0.87, z - (face === "-z" ? topOverhang : 0),
      w + (face.endsWith("x") ? topOverhang : 0), 0.03, d + (face.endsWith("z") ? topOverhang : 0), M.top);
    // fronter
    const along = face.endsWith("z") ? "x" : "z", start = along === "x" ? x : z;
    let p = start;
    for (const [cw, n] of cols) {
      const rows = n || 1, hh = 0.77 / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = 0.1 + r * hh + 0.004, fw = cw - 0.006, fh = hh - 0.008;
        let fx, fz, sw, sd;
        if (face === "-z") { fx = p + 0.003; fz = z - 0.018; sw = fw; sd = 0.018; }
        else if (face === "+z") { fx = p + 0.003; fz = z + d; sw = fw; sd = 0.018; }
        else if (face === "-x") { fx = x - 0.018; fz = p + 0.003; sw = 0.018; sd = fw; }
        else { fx = x + w; fz = p + 0.003; sw = 0.018; sd = fw; }
        B(g, fx, y0, fz, sw, fh, sd, M.cab, false);
        // handtagsfri: mörk skuggfog överst på varje front
        B(g, fx + (face === "-x" ? -0.001 : face === "+x" ? 0.018 : 0), y0 + fh - 0.004, fz + (face === "-z" ? -0.001 : face === "+z" ? 0.018 : 0),
          face.endsWith("x") ? 0.002 : fw, 0.004, face.endsWith("z") ? 0.002 : fw, M.gap, false);
      }
      p += cw;
    }
    return t;
  }
  function upperRun(g, x, z, w, d, face, doors, y0 = 1.45, y1 = 2.2, mat = M.cab) {
    B(g, x, y0, z, w, y1 - y0, d, mat);
    // Indragen grå fog syns mellan de släta vita luckorna.
    if (face.endsWith("z")) B(g,x,y0+0.009,face==="-z"?z-0.004:z+d,w,y1-y0-0.018,0.004,M.cabGrey,false);
    else B(g,x-0.004,y0+0.009,z,0.004,y1-y0-0.018,d,M.cabGrey,false);
    const along = face.endsWith("z") ? w : d, dw = along / doors;
    for (let i = 0; i < doors; i++) {
      if (face === "-z") B(g, x + i * dw + 0.003, y0 + 0.004, z - 0.018, dw - 0.006, y1 - y0 - 0.008, 0.018, mat, false);
      if (face === "+z") B(g, x + i * dw + 0.003, y0 + 0.004, z + d, dw - 0.006, y1 - y0 - 0.008, 0.018, mat, false);
      if (face === "-x") B(g, x - 0.018, y0 + 0.004, z + i * dw + 0.003, 0.018, y1 - y0 - 0.008, dw - 0.006, mat, false);
    }
    const led = new THREE.Mesh(new THREE.BoxGeometry(face.endsWith("z") ? w - 0.1 : 0.02, 0.01, face.endsWith("z") ? 0.02 : d - 0.1), new THREE.MeshBasicMaterial({ color: 0xfff4dc }));
    led.position.set(x + w / 2, y0 - 0.006, z + d / 2); g.add(led);
  }
  function steelTable(g, x, z, w, d, h = 0.9, shelf = true) {
    B(g, x, h - 0.04, z, w, 0.04, d, M.steel);
    B(g, x + (d > w ? w - 0.02 : 0), h, z, d > w ? 0.02 : w, 0.08, d > w ? d : 0.02, M.steel, false);  // uppstående kant mot väggen
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) B(g, x + a * (w - 0.04) + 0.0, 0, z + b * (d - 0.04), 0.04, h - 0.04, 0.04, M.steel, false);
    if (shelf) B(g, x + 0.03, 0.18, z + 0.03, w - 0.06, 0.02, d - 0.06, M.steelDark, false);
  }

  // Södra bänken (U-kökets fönstervägg): x 0–3,0, z 5,8–6,4
  item("Bänk vid fönstret", "300 × 60 cm, höjd 90 cm",
    "U-kökets fönstervägg. Kaffebryggare ×2 (Coffee Queen) och vattenkokare. Lådorna: små assietter (12×10 st) och stora assietter (7×17+1 st).",
    g => {
      baseRun(g, 0, 5.8, W, 0.6, "-z", [[0.73, 1], [0.24, 1], [0.67, 4], [0.67, 4], [0.69, 1]]);   // fronter efter fotot
      // kaffebryggare
      // kaffekanna: glas som är bredast nertill, svart krage med lock och handtag (handtaget mot köket)
      const blackP = std(0x1b1b1b, { roughness: 0.5 });
      const jugGeo = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.062, 0.03], [0.064, 0.07], [0.055, 0.12], [0.045, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
      const jug = (x, y, z) => {
        const j = new THREE.Mesh(jugGeo, M.glass); j.position.set(x, y, z); g.add(j);
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 18), blackP); k.position.set(x, y + 0.165, z); g.add(k);
        B(g, x - 0.012, y + 0.05, z - 0.09, 0.024, 0.13, 0.018, blackP, false);    // handtag
        B(g, x - 0.012, y + 0.165, z - 0.09, 0.024, 0.018, 0.045, blackP, false);
      };
      for (const x of [1.46, 1.63]) {   // två bryggare (Coffee Queen) under fönstrets västra halva, fronten mot köket
        const cx = x + 0.085;
        B(g, x, 0.9, 6.0, 0.17, 0.03, 0.34, M.steel);                       // nedre värmeplatta
        B(g, x + 0.01, 0.9, 6.2, 0.15, 0.56, 0.14, M.steel);                // stomme baktill
        B(g, x + 0.005, 1.2, 6.02, 0.16, 0.11, 0.2, M.steel);               // bryggarhuvud
        B(g, x + 0.02, 1.23, 6.015, 0.13, 0.04, 0.004, blackP, false);      // svart panel med knappar
        B(g, x + 0.04, 1.16, 6.06, 0.09, 0.04, 0.12, blackP, false);        // filterhållare
        B(g, x, 1.46, 6.0, 0.17, 0.02, 0.34, M.steel);                      // övre värmeplatta
        jug(cx, 0.93, 6.11); jug(cx, 1.48, 6.11);
      }
      // vattenkokare: rostfri, smalare upptill, svart fot, lock, handtag och pip
      { const kx = 2.06, kz = 6.15;
        B(g, kx - 0.085, 0.9, kz - 0.085, 0.17, 0.02, 0.17, blackP);
        const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.077, 0.05], [0.07, 0.15], [0.06, 0.2], [0, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 22), M.steel);
        body.position.set(kx, 0.92, kz); body.castShadow = true; g.add(body);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.02, 18), blackP); lid.position.set(kx, 1.13, kz); g.add(lid);
        B(g, kx + 0.07, 0.96, kz - 0.012, 0.025, 0.17, 0.024, blackP, false); B(g, kx + 0.05, 1.11, kz - 0.012, 0.045, 0.022, 0.024, blackP, false);   // handtag
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 10), M.steel); sp.rotation.z = Math.PI / 2.6; sp.position.set(kx - 0.075, 1.08, kz); g.add(sp);   // pip
      }
    });
  item("Överskåp vid fönstret", "145 + 60 cm, djup 35 cm",
    "Vita överskåp ända upp mot taket på båda sidor om fönstret, med belysning under: ca 145 cm mot diskhörnet (väster), ca 60 cm mot glasskåpet (öster). Termosar finns i skåpet ovanför kylen.",
    g => { upperRun(g, 0, 6.05, 1.45, 0.35, "-z", 3, 1.37, 2.4); upperRun(g, 2.38, 6.05, 0.62, 0.35, "-z", 1, 1.37, 2.4); }).userData.upper = true;
  item("Eluttag vid fönstret", "2 st, ca 105 cm över golvet",
    "Dubbeluttag öster om fönstret (vattenkokaren) och ett uttag väster om fönstret bakom kaffebryggarna, där bryggarna är inkopplade. Instruktionslappar sitter ovanför.",
    g => {
      const wm = std(0xf6f6f2), hole = M.black, z = L - 0.012;
      B(g, 2.36, 0.98, z, 0.08, 0.15, 0.012, wm);                                         // dubbeluttag, två uttag ovanför varandra
      for (const y of [1.015, 1.09]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), std(0xdedbd2)); c.position.set(2.40, y, z - 0.001); c.rotation.y = Math.PI; g.add(c); }
      B(g, 1.36, 1.0, z, 0.08, 0.15, 0.012, wm);                                           // uttaget bakom bryggarna
      B(g, 1.375, 1.03, z - 0.03, 0.05, 0.05, 0.03, hole, false);                           // svart kontakt i
      B(g, 1.32, 1.11, L - 0.004, 0.16, 0.17, 0.003, std(0xfbfaf4), false);                 // instruktionslappar
    });
  item("Lampknapp", "vid dörren till hallen", "Strömbrytare för köksbelysningen på västra väggen, där bänken slutar intill dörren till hallen.",
    g => B(g, 0, 1.08, 5.1, 0.012, 0.11, 0.07, std(0xf6f6f2)));
  item("Klocka", "ovanför dörren till hallen", "Svart väggklocka centrerad över dörren till hallen.",
    g => {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 32), std(0xd8d8d8, { metalness: 0.5, roughness: 0.3 })); r.rotation.z = Math.PI / 2; r.position.set(0.02, 2.3, 4.58); g.add(r);
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.135, 32), M.black); f.rotation.y = Math.PI / 2; f.position.set(0.041, 2.3, 4.58); g.add(f);
      // visare (10.10) och tim-markeringar; vinkel från klockan 12, positiv åt +z (till vänster sett från köket)
      const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const hand = (len, ang, w, r0 = 0) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.004, len, w), white); const rc = r0 + len / 2; h.position.set(0.044, 2.3 + Math.cos(ang) * rc, 4.58 + Math.sin(ang) * rc); h.rotation.x = ang; g.add(h); };
      hand(0.075, Math.PI / 3, 0.01); hand(0.11, -Math.PI / 3, 0.007);
      for (let i = 0; i < 12; i++) hand(i % 3 ? 0.012 : 0.02, i * Math.PI / 6, 0.005, 0.11 - (i % 3 ? 0.012 : 0.02));
      const hub = new THREE.Mesh(new THREE.CircleGeometry(0.009, 12), white); hub.rotation.y = Math.PI / 2; hub.position.set(0.046, 2.3, 4.58); g.add(hub);
    });
  // Östra bänken (U-kökets vänstra sida sett från dörren): x 2,4–3,0, z 4,6–5,8
  item("Bänk västra väggen", "ca 75 × 60 cm, höjd 90 cm", "U-kökets andra ben: från hörnet fram till dörren mot hallen, med lådor mot köket.",
    g => baseRun(g, 0, 5.05, 0.6, 0.75, "+x", [[0.75, 3]]));
  item("Bänk östra väggen", "120 × 60 cm, höjd 90 cm", "Del av U-köket, mellan kylskåpen och hörnet.",
    g => baseRun(g, 2.4, 4.6, 0.6, 1.2, "-x", [[0.6, 4], [0.6, 2]]));
  item("Glasskåp", "ca 120 × 35 cm, två dubbeldörrar",
    "Överskåp med glas på hyllor: champagneglas, vattenglas och rödvinsglas. Märkt per hylla.",
    g => upperRun(g, 2.65, 4.6, 0.35, 1.2, "-x", 2, 1.37, 2.4)).userData.upper = true;
  // Kylskåp ×2: x 2,3–3,0, z 3,4–4,6
  item("Kylskåp ×2", "2 × 60 cm bred, djup 70 cm, höjd 190 cm",
    "Två höga kylskåp. Minifrys finns också, och en extrafrys i källaren vid möbelrummet.",
    g => { for (const z of [3.4, 4.0]) { B(g, 2.3, 0, z + 0.005, 0.7, 1.9, 0.59, M.cab); B(g, 2.28, 0.05, z + 0.01, 0.02, 1.8, 0.58, M.fridge, false); B(g, 2.27, 1.78, z + 0.05, 0.01, 0.08, 0.48, M.gap, false); B(g, 2.26, 0.9, z + 0.52, 0.02, 0.4, 0.02, M.steelDark, false); } });
  item("Termosskåp", "ovanför kylskåpen", "Kaffetermosar i rostfritt och vitt med svarta lock och handtag.", g => {
    for (const z of [3.4,4.0]) {
      B(g,2.30,1.9,z,0.69,0.025,0.60,M.cab);
      B(g,2.30,2.45,z,0.69,0.025,0.60,M.cab);
      B(g,2.97,1.925,z,0.02,0.525,0.60,M.cab);
      B(g,2.30,1.925,z,0.69,0.525,0.018,M.cab);
      const first = z === 3.4, leaf = new THREE.Group();
      leaf.position.set(2.294,1.903,first ? z+0.003 : z+0.597);
      g.add(leaf);
      B(leaf,-0.018,0,first ? 0 : -0.594,0.018,0.568,0.594,M.cab);
      opts.cabinetHinge?.(leaf, first ? -Math.PI/2 : Math.PI/2);

    }
    B(g,2.30,1.925,4.58,0.69,0.525,0.02,M.cab);
    const carafe = (x,z,height,body) => {
      const parts = [[0.071,0.065,0,0.018,M.black],[0.067,0.072,0.018,height-0.078,body],
        [0.045,0.068,height-0.078,height-0.024,M.black],[0.047,0.045,height-0.024,height,M.black]];
      for (const [top,bottom,lo,hi,material] of parts) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,hi-lo,28),material);
        m.position.set(x,1.925+(lo+hi)/2,z); g.add(m);
      }
      B(g,x-0.104,1.925+height*0.30,z-0.009,0.044,0.015,0.018,M.black);
      B(g,x-0.104,1.925+height*0.30,z-0.009,0.015,height*0.55,0.018,M.black);
      B(g,x-0.104,1.925+height*0.85,z-0.009,0.05,0.015,0.018,M.black);
    };
    for (const [z,h,m] of [[3.51,0.32,M.steel],[3.69,0.35,M.steel],[3.87,0.29,M.steel],
      [4.09,0.34,M.steel],[4.23,0.27,M.cab],[4.38,0.29,M.cab],[4.52,0.33,M.steel]]) carafe(2.47,z,h,m);
  }).userData.upper = true;
  item("Hjärtstartare", "Zoll AED Plus i väska, ca 24 × 32 × 9 cm", "Hjärtstartare (Zoll AED Plus). Den gulgröna apparaten sitter i sin svarta bärväska och hänger med handtaget på ett metallfäste på kylskåpsskåpets norra gavel, ovanför arbetsbordets ände.",
    g => {
      const zf = 3.4, xc = 2.65, y0 = 1.22, d = 0.09;   // gaveln mot norr; väskans underkant; djup ut från gaveln
      B(g, xc - 0.04, y0 + 0.33, zf - 0.01, 0.08, 0.07, 0.01, M.steel);                           // fästplatta
      B(g, xc - 0.015, y0 + 0.37, zf - 0.05, 0.03, 0.012, 0.04, M.steel);                          // arm som handtaget hänger på
      for (const dx of [-0.055, 0.045]) B(g, xc + dx, y0 + 0.31, zf - 0.055, 0.01, 0.065, 0.01, M.steelDark, false);   // handtagets ben
      B(g, xc - 0.055, y0 + 0.37, zf - 0.055, 0.11, 0.01, 0.01, M.steelDark, false);               // handtagets överdel
      B(g, xc - 0.11, y0 + 0.25, zf - d + 0.01, 0.22, 0.065, d - 0.015, std(0xb7d63a));             // gulgrön apparat som sticker upp
      B(g, xc - 0.12, y0, zf - d, 0.24, 0.26, d - 0.005, std(0x151515, { roughness: 0.9 }));        // svart bärväska
      B(g, xc - 0.035, y0 + 0.07, zf - d - 0.003, 0.07, 0.035, 0.003, std(0xffffff), false);       // etikett
      B(g, xc - 0.135, y0 - 0.02, zf - d + 0.02, 0.015, 0.24, 0.012, std(0x151515, { roughness: 0.9 }), false);   // axelrem
      const t = textSprite("Hjärtstartare (AED)", { size: 0.05 }); t.material.depthTest = true; t.position.set(xc, y0 + 0.52, zf - 0.12); g.add(t);
    });
  // Arbetsbord vid östra fönstret: x 2,3–3,0, z 1,1–3,4 – går från ugnen ända fram till kylskåpsskåpet (båda köksfotona)
  item("Arbetsbord vid fönstret", "ca 230 × 70 cm, höjd 90 cm",
    "Grå arbetsbänk under fönstret. Går från ugnen ända fram till kylskåpsskåpet. Sopkärl står under.",
    g => {
      B(g, 2.3, 0.86, 1.1, 0.7, 0.04, 2.3, M.top);
      for (const z of [1.13, 2.23, 3.33]) for (const x of [2.33, 2.93]) B(g, x, 0, z, 0.04, 0.86, 0.04, M.steelDark, false);
      for (const z of [1.3, 1.8, 2.3, 2.8]) B(g, 2.42, 0, z, 0.45, 0.72, 0.42, M.bin);
    });
  // Varmluftsugn med mikro: x 2,2–3,0, z 0,25–1,1
  item("Varmluftsugn + mikro", "ugn ca 85 × 80 cm på underrede, totalhöjd ca 170 cm",
    "Varmluftsugn (kombiugn) på underrede med plåtar. Mikrovågsugnen står ovanpå. Två ugnsplåtar med lock finns.",
    g => {
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) B(g, 2.2 + a * 0.76, 0, 0.25 + b * 0.81, 0.04, 0.7, 0.04, M.steel, false);
      for (const y of [0.15, 0.3, 0.45, 0.6]) { B(g, 2.22, y, 0.27, 0.02, 0.01, 0.81, M.steelDark, false); B(g, 2.96, y, 0.27, 0.02, 0.01, 0.81, M.steelDark, false); }
      B(g, 2.2, 0.7, 0.25, 0.8, 0.03, 0.85, M.steel);
      B(g, 2.22, 0.73, 0.27, 0.78, 0.8, 0.81, M.steel);
      B(g, 2.2, 0.78, 0.33, 0.02, 0.64, 0.58, M.black, false);
      B(g, 2.2, 0.78, 0.94, 0.02, 0.7, 0.12, M.steelDark, false);
      B(g, 2.35, 1.53, 0.35, 0.5, 0.3, 0.42, M.frame);
      B(g, 2.34, 1.57, 0.4, 0.01, 0.22, 0.28, M.black, false);
    });
  // Induktionshäll: x 0,75–1,35, z 0–0,6
  item("Spishäll (induktion)", "skåp 60 × 60 cm, höjd 90 cm",
    "Två induktionsplattor på ett lådskåp. Köksfläkten sitter ovanför, och knappen till fläkten sitter vid sidan om hällen.",
    g => { baseRun(g, 0.75, 0, 0.6, 0.6, "+z", [[0.6, 3]]); B(g, 0.79, 0.9, 0.05, 0.52, 0.006, 0.5, M.black, false); });
  item("Fläkt + överskåp", "60 × 35 cm", "Vitt överskåp med inbyggd köksfläkt.",
    g => { upperRun(g, 0.75, 0, 0.6, 0.35, "+z", 2, 1.55, 2.25); B(g, 0.77, 1.52, 0.02, 0.56, 0.03, 0.36, M.steel, false); }).userData.upper = true;
  // Västra väggen: avlastningsbord, diskmaskin, diskbänk
  item("Avlastningsbord", "190 × 70 cm, höjd 90 cm",
    "Rostfritt bord som disken kommer ut till ur diskmaskinen. Diskbrickorna står på högkant under bordet, bredvid diskmaskinen.",
    g => {
      steelTable(g, 0, 0.0, 0.7, 1.9);
      // Blå diskbrickor (50 × 50 cm) på högkant i ett fack närmast diskmaskinen, som på fotot: ram, galler och öppna sidor.
      const rack = z => {
        const x0 = 0.09, y0 = 0.2, s = 0.5, t = 0.1, f = 0.018;
        for (const x of [x0, x0 + s - f]) for (const zz of [z, z + t - f]) B(g, x, y0, zz, f, s, f, M.blue, false);   // hörnstolpar
        for (const y of [y0, y0 + s - f]) for (const zz of [z, z + t - f]) B(g, x0, y, zz, s, f, f, M.blue, false);   // ramen upptill och nedtill
        for (const x of [x0, x0 + s - f]) for (let i = 0; i <= 5; i++) B(g, x, y0 + i * (s - 0.012) / 5, z, f, 0.012, t, M.blue, false);   // öppna kanter med ribbor
        for (const y of [y0, y0 + s - f]) for (let i = 1; i < 5; i++) B(g, x0 + i * s / 5, y, z, 0.012, f, t, M.blue, false);
        for (let i = 1; i < 6; i++) B(g, x0 + i * s / 6, y0, z + t / 2 - 0.004, 0.008, s, 0.008, M.blue, false);   // galler
        for (let i = 1; i < 6; i++) B(g, x0, y0 + i * s / 6, z + t / 2 - 0.004, s, 0.008, 0.008, M.blue, false);
        for (const zz of [z, z + t - 0.006]) for (let i = 1; i < 4; i++) B(g, x0, y0 + i * s / 4, zz, s, 0.012, 0.006, M.blue, false);   // ribbor i sidorna
      };
      for (let k = 0; k < 5; k++) rack(1.86 - 0.125 * (k + 1));
      B(g, 0.05, 0.2, 1.86 - 0.125 * 5 - 0.03, 0.62, 0.55, 0.012, M.steel, false);   // skiljevägg för facket
    });
  item("Diskmaskin (huvmaskin)", "ca 73 × 75 cm, höjd 150 cm (195 cm med huven uppe)",
    "Electrolux huvdiskmaskin. Starttid ca 20 minuter, läs instruktionen i pärmen. Diskmedel ingår. Diska inte termosar i den.",
    g => {
      const z0 = 1.9, z1 = 2.63, hy0 = 1.42, hy1 = 1.97;
      B(g, 0, 0, z0, 0.72, 0.85, z1 - z0, M.steel);                        // underskåp
      B(g, 0.03, 0.85, z0 + 0.03, 0.66, 0.02, z1 - z0 - 0.06, M.steelDark, false);   // diskkorgens botten
      for (let i = 1; i < 6; i++) B(g, 0.03 + i * 0.11, 0.87, z0 + 0.03, 0.006, 0.006, z1 - z0 - 0.06, M.steel, false);   // galler
      B(g, 0.0, 0.85, z0, 0.1, hy1 - 0.85, z1 - z0, M.steel);              // bakre pelare mot väggen som huven glider på
      // huven, uppfälld: öppen undertill
      B(g, 0.0, hy1 - 0.02, z0, 0.72, 0.02, z1 - z0, M.steel);
      B(g, 0.70, hy0, z0, 0.02, hy1 - hy0, z1 - z0, M.steel);
      for (const z of [z0, z1 - 0.02]) B(g, 0.1, hy0, z, 0.6, hy1 - hy0, 0.02, M.steel);
      // handtaget: rundstång, tvärslå framför huven och armar längs sidorna ner till leden baktill
      const rod = (a, b) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 10), M.steel); m.position.copy(va).add(vb).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); m.castShadow = true; g.add(m); };
      const zl = z0 - 0.03, zr = z1 + 0.03;
      rod([0.86, 1.62, zl], [0.86, 1.62, zr]);
      for (const z of [zl, zr]) { rod([0.86, 1.62, z], [0.72, 1.62, z]); rod([0.72, 1.62, z], [0.18, 1.28, z]); }
      B(g, 0.72, 0.5, 2.15, 0.005, 0.12, 0.12, M.blue, false);
    });
  item("Diskbänk med ho", "127 × 70 cm, höjd 90 cm · ho ca 50 × 50 cm",
    "Rostfri inlastningsbänk med en stor diskho och handdusch, för att skölja disken innan den går in i maskinen. Avrinningsytan närmast diskmaskinen.",
    g => {
      // Ho: x 0,1–0,6, z 3,25–3,75. Skivan byggs runt hålet så att hon syns.
      const z0 = 2.63, z1 = 3.9, hx0 = 0.1, hx1 = 0.6, hz0 = 3.25, hz1 = 3.75, top = 0.86, t = 0.04;
      B(g, 0, top, z0, 0.7, t, hz0 - z0, M.steel);                       // avrinningsyta mot diskmaskinen
      B(g, 0, top, hz1, 0.7, t, z1 - hz1, M.steel);                      // bit närmast dörren
      B(g, 0, top, hz0, hx0, t, hz1 - hz0, M.steel);                     // bakkant mot väggen
      B(g, hx1, top, hz0, 0.7 - hx1, t, hz1 - hz0, M.steel);             // framkant
      B(g, 0, top + t, z0, 0.02, 0.1, z1 - z0, M.steel, false);          // uppstående kant mot väggen
      B(g, 0.69, top - 0.06, z0, 0.01, 0.1, z1 - z0, M.steel, false);    // nedvikt framkant
      // själva hon: botten och fyra sidor, 25 cm djup
      const d = 0.25, w = 0.012;
      B(g, hx0, top - d, hz0, hx1 - hx0, w, hz1 - hz0, M.steelDark, false);
      B(g, hx0, top - d, hz0, w, d + t, hz1 - hz0, M.steel, false);
      B(g, hx1 - w, top - d, hz0, w, d + t, hz1 - hz0, M.steel, false);
      B(g, hx0, top - d, hz0, hx1 - hx0, d + t, w, M.steel, false);
      B(g, hx0, top - d, hz1 - w, hx1 - hx0, d + t, w, M.steel, false);
      const drain = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), M.black); drain.rotation.x = -Math.PI / 2; drain.position.set(0.35, top - d + w + 0.001, 3.5); g.add(drain);
      // ben och hylla
      for (const [x, z] of [[0, z0], [0.66, z0], [0, z1 - 0.04], [0.66, z1 - 0.04]]) B(g, x, 0, z, 0.04, top, 0.04, M.steel, false);
      B(g, 0.03, 0.18, z0 + 0.03, 0.64, 0.02, z1 - z0 - 0.06, M.steelDark, false);
      // kran med handdusch (pre-rinse): stång från bänken, fjäder och dusch över hon
      const cyl = (r, h, x, y, z, m = M.steel) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m); o.position.set(x, y, z); g.add(o); return o; };
      cyl(0.015, 0.95, 0.06, top + t + 0.475, 3.5);
      const arm = cyl(0.01, 0.3, 0.2, top + 0.55, 3.5); arm.rotation.z = Math.PI / 2;
      const spring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 24, Math.PI * 1.1), M.steelDark); spring.position.set(0.06, top + t + 0.95, 3.66); spring.rotation.y = Math.PI / 2; g.add(spring);
      cyl(0.025, 0.12, 0.06, top + t + 0.62, 3.82, M.black);
      // backar och dunkar under
      B(g, 0.15, 0.2, 2.75, 0.45, 0.3, 0.4, M.blue); B(g, 0.15, 0.2, 3.25, 0.4, 0.35, 0.3, M.frame);
    });
  item("Brandsläckare", "ca 50 cm hög, Ø 13 cm", "Brandsläckare på väggen mellan spisskåpet och dörren till trappan, lågt (underkant ca 15 cm över golvet). Skylten sitter ovanför spisskåpets högra hörn.",
    g => {
      const x = 1.41, z = 0.08, blk = std(0x1b1b1b, { roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 18), M.red); body.position.set(x, 0.33, z); body.castShadow = true; g.add(body);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.red); dome.position.set(x, 0.51, z); g.add(dome);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.03, 18), blk); base.position.set(x, 0.165, z); g.add(base);
      B(g, x - 0.015, 0.56, z - 0.015, 0.03, 0.05, 0.03, blk);                    // ventil
      B(g, x - 0.012, 0.61, z - 0.06, 0.024, 0.012, 0.11, blk, false);             // handtag
      B(g, x + 0.055, 0.25, z - 0.008, 0.016, 0.31, 0.016, blk, false);            // slang längs sidan
      B(g, x - 0.035, 0.38, 0.0, 0.07, 0.05, 0.02, M.steelDark, false);           // väggfäste
      B(g, 1.16, 0.97, 0.012, 0.17, 0.17, 0.003, M.red, false);                    // skylt, en bit utanför kaklet så att den inte flimrar
      B(g, 1.225, 1.0, 0.017, 0.04, 0.1, 0.002, std(0xffffff), false);
    });

  item("Utdragbart bord (hallen)", "118 × 315 cm utdraget (168 cm inskjutet), höjd 74 cm",
    "Stort bord i mörkt trä med svarvade ben, mitt i hallen. Kan användas som utlämning eller uppläggningsbord.",
    g => {
      const x = -3.70, z = 1.70, w = 1.18, d = 3.15;   // planritningen: 1,80–2,98 m från västra väggen, 1,70–4,83 m från norr
      B(g, x, 0.69, z, w, 0.05, d, M.darkWood);
      B(g, x + 0.05, 0.58, z + 0.05, w - 0.1, 0.11, d - 0.1, M.darkWood, false);           // sarg
      for (const zz of [z + 0.73, z + d - 0.73]) B(g, x - 0.002, 0.741, zz, w + 0.004, 0.002, 0.006, M.black, false);   // skarvar mot iläggen
      for (const [lx, lz] of [[x + 0.12, z + 0.85], [x + w - 0.12, z + 0.85], [x + 0.12, z + d - 0.85], [x + w - 0.12, z + d - 0.85]]) {
        const leg = new THREE.Mesh(new THREE.LatheGeometry([[0.03, 0], [0.05, 0.04], [0.035, 0.12], [0.06, 0.3], [0.035, 0.45], [0.045, 0.55], [0.04, 0.58]].map(([r, y]) => new THREE.Vector2(r, y)), 14), M.darkWood);
        leg.position.set(lx, 0, lz); leg.castShadow = true; g.add(leg);
      }
      B(g, x + 0.1, 0.15, z + 0.83, 0.04, 0.04, d - 1.66, M.darkWood, false); B(g, x + w - 0.14, 0.15, z + 0.83, 0.04, 0.04, d - 1.66, M.darkWood, false);
      B(g, x + 0.12, 0.15, z + d / 2 - 0.02, w - 0.24, 0.04, 0.04, M.darkWood, false);
    });
  item("Allmogeskåp", "ca 80 × 54 cm, höjd 210 cm", "Högt, mörkblått tvådelat skåp i hörnet söder om köksdörren, med ryggen mot köksväggen och fronten mot hallen.",
    g => {
      // byggs med fronten mot -z kring origo och vrids sedan så fronten pekar mot väster (in i hallen)
      const c = new THREE.Group(), blue = M.blueCab, panel = std(0x2b3b4c, { roughness: 0.6 }), w = 0.8, x0 = -w / 2;
      B(c, x0 + 0.02, 0, -0.25, w - 0.04, 0.1, 0.5, blue);                                  // sockel
      B(c, x0, 0.1, -0.27, w, 0.85, 0.54, blue);                                            // underskåp
      for (const dx of [0.04, w / 2 + 0.01]) {
        B(c, x0 + dx, 0.16, -0.28, w / 2 - 0.05, 0.72, 0.01, panel, false);
        B(c, x0 + dx + 0.05, 0.24, -0.287, w / 2 - 0.15, 0.56, 0.008, blue, false);
      }
      B(c, x0 - 0.02, 0.95, -0.29, w + 0.04, 0.05, 0.57, blue);                             // midjelist
      B(c, x0 + 0.03, 1.0, -0.15, w - 0.06, 0.95, 0.42, blue);                              // överskåp, indraget
      for (const dx of [0.06, w / 2 + 0.01]) {
        B(c, x0 + dx, 1.06, -0.16, w / 2 - 0.07, 0.82, 0.01, panel, false);
        B(c, x0 + dx + 0.045, 1.14, -0.167, w / 2 - 0.16, 0.66, 0.008, blue, false);
      }
      B(c, x0 + 0.01, 1.95, -0.18, w - 0.02, 0.05, 0.45, blue);                             // krönlist i tre steg
      B(c, x0 - 0.03, 2.0, -0.22, w + 0.06, 0.05, 0.49, blue);
      B(c, x0 - 0.06, 2.05, -0.25, w + 0.12, 0.06, 0.52, panel);
      B(c, -0.005, 0.2, -0.29, 0.01, 0.6, 0.01, M.black, false);
      B(c, -0.005, 1.1, -0.17, 0.01, 0.75, 0.01, M.black, false);
      c.rotation.y = Math.PI / 2;                                                           // ryggen mot köksväggen (öster)
      c.position.set(-0.015 - 0.28, 0, L - 0.02 - w / 2);
      g.add(c);
    });
  item("Piano", "stående piano, ca 145 × 60 cm", "Vid köksväggen intill öppningen mot stora salen.", g => {
    const p = new THREE.Group();
    p.position.set(-0.04, 0, 1.85); p.rotation.y = -Math.PI / 2; g.add(p);
    const walnut = std(0x472e25, { roughness: 0.42 });
    B(p,-0.72,0,0,1.44,1.16,0.32,walnut);
    B(p,-0.74,1.16,-0.01,1.48,0.035,0.36,walnut);
    B(p,-0.73,0.69,0.27,1.46,0.07,0.32,walnut);
    B(p,-0.52,0.85,0.32,1.04,0.025,0.07,walnut);
    for (const x of [-0.71,0.65]) {
      B(p,x,0,0.46,0.06,0.70,0.07,walnut);
      B(p,x,0,0.05,0.06,0.07,0.52,walnut);
      B(p,x,0.76,0.32,0.06,0.055,0.26,walnut);
    }
    const width = 1.28 / 52;
    for (let i=0; i<52; i++) {
      const x = -0.64 + i * width;
      B(p,x,0.76,0.33,width-0.0015,0.021,0.234,M.casing,false);
      if (i<51 && ![1,4].includes(i%7)) B(p,x+width-0.007,0.781,0.33,0.014,0.016,0.145,M.black,false);
    }
    for (const x of [-0.06,0,0.06]) B(p,x,0.065,0.32,0.024,0.017,0.12,M.brass,false);
  });
  item("Hörnskåp", "ca 62 cm per sida, höjd 85 cm, hängt 1,5 m upp", "Grönmålat hörnskåp med blommotiv, hängt högt i hallens sydvästra hörn, ovanför stolarna.",
    g => {
      const tri = (r, h) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(r, 0); sh.lineTo(0, r); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2); };
      const green = std(0x8fb09a, { roughness: 0.7 }), cx = -5.5, cz = L;
      for (const [r, y, h, mat] of [[0.62, 1.5, 0.85, green], [0.68, 2.35, 0.08, M.darkWood], [0.66, 1.44, 0.06, M.darkWood]]) {
        const m = new THREE.Mesh(tri(r, h), mat); m.position.set(cx + 0.01, y, cz - 0.01); m.castShadow = true; g.add(m);
      }
      const front = new THREE.Group(); front.position.set(cx+0.326,1.92,cz-0.326); front.rotation.y = 3*Math.PI/4; g.add(front);
      B(front,-0.425,-0.41,-0.02,0.85,0.82,0.03,std(0x574f39));
      const loader = new THREE.TextureLoader();
      for (const [x,w,motif] of [[0,0.41,"vas"],[-0.323,0.15,"ranka"],[0.323,0.15,"ranka"]]) {
        const map = loader.load(new URL("./bilder/hornskap-"+motif+".jpg",import.meta.url).href,opts.onTextureLoad);
        map.colorSpace = THREE.SRGBColorSpace;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,0.69),std(0xffffff,{map}));
        panel.position.set(x,0,0.013); front.add(panel);
      }
    });
  item("Gamla trästolar ×6", "sits ca 45 × 45 cm, ryggar i rödbrunt", "Sex äldre trästolar i hörnet under hörnskåpet: en vid fönstret och fem längs västra väggen mot entrén.",
    g => {
      const chair = (x, z, rot) => {
        const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);   // lokalt: fronten mot +z, ryggen mot -z
        const wood = M.darkWood;
        B(c,-0.205,0.43,-0.215,0.41,0.037,0.43,wood);
        for (const x of [-0.198,0.165]) {
          B(c,x,0,-0.21,0.032,0.93,0.033,wood);
          B(c,x,0,0.163,0.032,0.43,0.033,wood);
          B(c,x,0.12,-0.19,0.03,0.035,0.38,wood);
          B(c,x,0.365,-0.2,0.032,0.065,0.4,wood);
        }
        B(c,-0.18,0.60,-0.21,0.36,0.29,0.028,wood);
        for (const y of [0.58,0.89]) B(c,-0.19,y,-0.214,0.38,0.035,0.038,wood);
        B(c,-0.18,0.10,0.165,0.36,0.033,0.029,wood);
      };
      chair(-4.76, L - 0.27, Math.PI);   // vid fönstret, fronten mot norr
      for (let i = 0; i < 4; i++) chair(-5.5 + 0.27, 5.96 - i * 0.455, Math.PI / 2);   // längs västra väggen, ryggen mot väggen, före dörren till entrén
    });

  return { std, M, B, textSprite, wallSign, windowAt, room, items };
}
