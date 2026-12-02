export function makeBus({ THREE, HM, box, std, canvasTex }) {
  const bus = new THREE.Group();
  const yellow = std(0xeeb729), windows = std(0x243945), tyre = std(0x282828);
  box(bus,-5.7,.45,-1.2,5.7,2.95,1.2,yellow);
  for (const side of [-1,1]) {
    const z = side*1.21;
    for (let x = -5.35; x < 5; x += 1.55)
      box(bus,x,1.38,z-.018,x+1.42,2.55,z+.018,windows);
    for (const x of [-3.6,3.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.22,20),tyre);
      wheel.rotation.x = Math.PI/2;
      wheel.position.set(x,.51,side*1.14);
      bus.add(wheel);
    }
  }
  box(bus,-5.74,1.14,-1.12,-5.7,2.28,1.12,windows);
  for (const z of [-.99,.72]) box(bus,-5.75,.78,z,-5.7,.95,z+.27,HM.white);
  const display = canvasTex(512,96,(g,w,h) => {
    g.fillStyle="#182127"; g.fillRect(0,0,w,h);
    g.fillStyle="#ffce55"; g.font="bold 55px sans-serif"; g.textAlign="center";
    g.fillText("102  Danmarks kyrka",w/2,67,w-14);
  },1,1);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.23,.47),new THREE.MeshBasicMaterial({map:display}));
  board.rotation.y=-Math.PI/2; board.position.set(-5.75,2.57,0); bus.add(board);
  const sideBoard = board.clone();
  sideBoard.rotation.y=0; sideBoard.position.set(-3.9,2.44,1.24); bus.add(sideBoard);
  return bus;
}
