// Tillfälliga landmärken för flygrundan, placerade efter Eriks satellit- och gatubilder.
export function makeTourGround({ THREE, HM, V2, GROUND: gy, box, std, canvasTex, planarPlate, cars, includeTrees = true }) {
  const env = new THREE.Group();
  // Hållplatsen vid infarten, schematisk placering i tomtmodellen.
  const stop = new THREE.Group();
  stop.position.set(14, gy, 27.95);
  env.add(stop);
  box(stop, -0.035, 0, -0.035, 0.035, 2.46, 0.035, HM.stone);
  const stopTexture = canvasTex(768, 384, (g, w, h) => {
    g.fillStyle = "#163d4b"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4ce48"; g.fillRect(0, 0, w, 114);
    g.fillStyle = "#162f39"; g.font = "bold 84px sans-serif"; g.fillText("UL    102", 30, 87);
    g.fillStyle = "#fff"; g.font = "bold 76px sans-serif"; g.fillText("Danmarks", 30, 222); g.fillText("kyrka", 30, 317);
  }, 1, 1);
  const stopFace = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.525), new THREE.MeshBasicMaterial({map: stopTexture, side: THREE.DoubleSide}));
  stopFace.position.set(0, 2.23, .046); stop.add(stopFace);
  // Bildens orientering: bygdegården och kyrkans parkering på var sin sida av C 652.
  const fromPhoto = (u, v) => [14 + ((u-453)*0.51 - (v-407)*0.86)/11, 28 + ((u-453)*0.86 + (v-407)*0.51)/11];
  // Vägbanan slutar vid z = 34,6. Lägg grusplanen bakom gräsremsan.
  const churchRoadEdge = 34.6;
  const onLot = (u, v) => {
    const [x, z] = fromPhoto(u, v);
    return [x, z + 4];
  };
  const lot = [[533,360],[578,340],[616,369],[635,420],[653,475],[694,563],[706,628],[668,652],[581,527],[549,451]];
  const shape = new THREE.Shape(lot.map(([u,v]) => { const [x,z] = onLot(u,v); return V2(x,-z); }));
  const surface = new THREE.Mesh(new THREE.ShapeGeometry(shape), HM.gravel);
  surface.rotation.x = -Math.PI/2; surface.position.y = gy+0.035; env.add(surface);
  // Infarten och kyrkan hjälper gästen att känna igen platsen från vägen.
  const entrance = [[12, churchRoadEdge], [16, churchRoadEdge], onLot(570,390), onLot(565,440)];
  const approach = new THREE.Shape(entrance.map(([x,z]) => V2(x,-z)));
  const drive = new THREE.Mesh(new THREE.ShapeGeometry(approach), HM.gravel);
  drive.rotation.x = -Math.PI/2; drive.position.y = gy+.032; env.add(drive);
  const church = new THREE.Group();
  const [towerX,towerZ] = fromPhoto(822,213);
  const [eastX,eastZ] = fromPhoto(1040,257);
  church.position.set(towerX,gy,towerZ); church.rotation.y = Math.atan2(-(eastZ-towerZ),eastX-towerX);
  env.add(church);
  const masonry = canvasTex(512,256,(g,w,h) => {
    g.fillStyle="#a17c68"; g.fillRect(0,0,w,h);
    for(let row=0; row<32; row++) for(let col=-1; col<24; col++) {
      const tone=(row*37+col*13)%11;
      g.fillStyle=`hsl(${14+tone/3} 35% ${37+tone}%)`;
      g.fillRect((col+(row%2)*.5)*w/24,row*8,w/24-1,7);
    }
  },1,1);
  const brick = std(0xffffff,{map:masonry}), slate = std(0x47494b), recess = std(0x51433b);
  const length = Math.hypot(eastX-towerX, eastZ-towerZ);
  box(church,1.8,0,-3.6,length,6.1,3.6,brick);
  for (const z of [-3.9,3.9])
    planarPlate(church,[[1.65,6,z],[length+.25,6,z],[length+.25,9.3,0],[1.65,9.3,0]],.12,slate);
  box(church,-2.8,0,-2.8,2.8,10.8,2.8,brick);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.3,8.2,4),slate);
  spire.rotation.y=Math.PI/4; spire.position.y=14.9; church.add(spire);
  const stone=std(0xa69b88), frame=std(0xb88b70), pane=std(0x43575b);
  function arch(width,height,material,x,y,z,yaw) {
    const shape=new THREE.Shape(), r=width/2;
    shape.moveTo(-r,0); shape.lineTo(r,0); shape.lineTo(r,height-r);
    shape.quadraticCurveTo(r,height-.2*r,0,height);
    shape.quadraticCurveTo(-r,height-.2*r,-r,height-r);
    shape.closePath();
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);
    mesh.position.set(x,y,z); mesh.rotation.y=yaw; church.add(mesh);
  }
  box(church,1.8,0,-3.69,length,.42,3.69,stone);
  box(church,-2.89,0,-2.89,2.89,.48,2.89,stone);
  for (const side of [-1,1]) {
    const yaw=side===1 ? 0 : Math.PI;
    for(let x=4.8;x<length-1;x+=3.4) {
      arch(1.38,3.85,frame,x,1.42,side*3.615,yaw);
      arch(1.08,3.52,pane,x,1.55,side*3.635,yaw);
      const z=side*3.65;
      box(church,x-.034,1.55,z-.018,x+.034,4.77,z+.018,stone);
      box(church,x-.48,3.16,z-.018,x+.48,3.23,z+.018,stone);
      box(church,x-.75,1.32,z-.13,x+.75,1.48,z+.13,stone);
    }
    for (const x of [-.78,.78]) {
      arch(.97,2.12,frame,x,7.63,side*2.82,yaw);
      arch(.75,1.89,recess,x,7.72,side*2.84,yaw);
      for(let y=7.85;y<9.1;y+=.22) box(church,x-.33,y,side*2.86-.025,x+.33,y+.07,side*2.86+.025,slate);
    }
  }
  arch(2.12,3.18,frame,-2.82,.16,0,-Math.PI/2);
  arch(1.70,2.92,recess,-2.84,.17,0,-Math.PI/2);
  box(church,-3.26,.02,-1.2,-2.8,.17,1.2,stone);
  for(const y of [6.9,10.48]) box(church,-2.89,y,-2.89,2.89,y+.17,2.89,frame);
  box(church,-.038,18.64,-.038,.038,19.7,.038,slate);
  box(church,-.3,19.28,-.038,.3,19.34,.038,slate);
  for (const [i, [u, v]] of [[597,377],[625,409]].entries()) {
    if (!cars[i]) continue;
    const car = cars[i].clone(), [x,z] = onLot(u,v);
    car.rotation.y = .32; car.position.set(x,gy+.06,z); env.add(car);
  }
  if (includeTrees) {
    const leaves = [0x52683f,0x697f4e,0x78844e].map(c => std(c,{flatShading:true}));
    const crown = new THREE.IcosahedronGeometry(1,1);
    const trunk = new THREE.CylinderGeometry(.13,.21,4.2,8);
    for (const [i,[u,v,r]] of [[683,307,2.1],[732,361,2.8],[750,420,2.5],[731,516,2.7],[794,455,2.0],[554,568,2.5],[600,633,2.8],[820,117,2.4],[652,195,3]].entries()) {
      const [x,z] = fromPhoto(u,v), wood = new THREE.Mesh(trunk,HM.trunk);
      wood.position.set(x,gy+2.1,z); env.add(wood);
      const top = new THREE.Mesh(crown,leaves[i%3]); top.scale.set(r,1.22*r,r);
      top.rotation.y = i*1.7; top.position.set(x,gy+4.4,z); top.castShadow=true; env.add(top);
    }
  }
  const px = 17.5, pz = churchRoadEdge + 2;  // På gräsremsan bredvid infarten.
  box(env, px-.035, gy, pz-.035, px+.035, gy+1.66, pz+.035, HM.stone);
  const ptex = canvasTex(128,128,(g,w,h) => {
    g.fillStyle="#235795"; g.fillRect(0,0,w,h); g.fillStyle="#fff"; g.font="bold 106px sans-serif"; g.textAlign="center"; g.fillText("P",w/2,104);
  },1,1);
  const signEdge = std(0x9ca5aa), signFace = new THREE.MeshBasicMaterial({map:ptex});
  const pSign = new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.045),
    [signEdge,signEdge,signEdge,signEdge,signFace,signFace]);
  pSign.position.set(px,gy+2,pz);
  pSign.rotation.y = Math.PI; // Läsbar från vägen och inifrån parkeringen.
  env.add(pSign);
  const bench = (x,z) => {
    box(env,x-0.8,gy+0.39,z-0.2,x+0.8,gy+0.47,z+0.2,HM.fence);
    for(const side of [-.6,.6]) box(env,x+side-.06,gy,z-.14,x+side+.06,gy+.4,z+.14,HM.stone);
  };
  bench(15.3,27.75);
  const returnStop = stop.clone();
  returnStop.position.set(6,gy,35.35); returnStop.rotation.y = Math.PI; env.add(returnStop);
  bench(7.5,35.6);
  box(env,8.5,gy,35.9,8.58,gy+1.85,36,HM.fence);
  box(env,9.82,gy,35.9,9.9,gy+1.85,36,HM.fence);
  box(env,8.44,gy+.72,35.88,9.96,gy+1.88,36.03,HM.fence);
  for (const [x,y,w,h] of [[8.62,.92,.28,.39],[8.99,1.23,.27,.39],[9.36,1.07,.38,.45],[8.62,1.48,.21,.23]])
    box(env,x,gy+y,35.87,x+w,gy+y+h,35.88,HM.white);
  return env;
}
