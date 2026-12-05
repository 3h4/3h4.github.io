export function makeBus({ THREE, HM, box, std, canvasTex }) {
  const bus = new THREE.Group();
  const paint = std(0xeeb729,{roughness:.36}), trim = std(0x263139);
  const glass = std(0x75989e,{transparent:true,opacity:.32,depthWrite:false,roughness:.14});
  const steel = std(0xadb3af,{metalness:.48,roughness:.3}), seat = std(0x38556b);
  const rail = std(0xf4ca53), tyre = std(0x242526), red = std(0xc32924,{emissive:0x47100a});
  const part = (...args) => box(bus,...args);
  const axles = [-3.24,2.52,4.18];
  function rod(parent,a,b,r,material) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,delta.length(),12),material);
    mesh.position.copy(start).lerp(end,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    parent.add(mesh);
    return mesh;
  }
  function shell(shape,depth,x,y,z,material) {
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24}),material);
    mesh.position.set(x,y,z);bus.add(mesh);
  }
  const lining=std(0x696b66), darkSteel=std(0x555b5b,{metalness:.48,roughness:.5});
  const floorMaterial = std(0x595c5c);
  part(-5.65,.18,-.82,5.65,.36,.82,floorMaterial);
  let edgeStart = -5.65;
  for (const edgeEnd of [...axles.map(x => x-.58),5.65]) {
    for (const side of [-1,1]) {
      const z = side*.82, outer = side*1.19;
      part(edgeStart,.18,Math.min(z,outer),edgeEnd,.36,Math.max(z,outer),floorMaterial);
    }
    edgeStart = edgeEnd + 1.16;
  }
  const wheels = [];
  bus.userData.wheels = wheels;
  part(-5.65,2.77,-1.19,5.65,2.97,1.19,paint);
  part(-1.85,2.97,-.64,.72,3.075,.64,paint);
  for(const x of [-1.22,.04]) {
    const fan=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.015,32),trim);
    fan.position.set(x,3.08,0);bus.add(fan);
    for(let i=-3;i<=3;i++) {
      const dx=i*.10, span=Math.sqrt(.40**2-dx**2);
      rod(bus,[x+dx,3.098,-span],[x+dx,3.098,span],.013,darkSteel);
    }
  }
  const doorLeaves = [];
  for (const side of [-1,1]) {
    const z=side*1.17;
    const panels=side===-1 ? [[-5.67,-5.22],[-3.88,-.85],[.49,5.67]] : [[-5.67,5.67]];
    for (const [a,b] of panels) {
      const skirt=new THREE.Shape();
      skirt.moveTo(a,.36);
      for(const axle of axles.filter(x=>x>a && x<b)) {
        skirt.lineTo(axle-.58,.36); skirt.lineTo(axle-.58,.51);
        skirt.absarc(axle,.51,.58,Math.PI,0,true);
        skirt.lineTo(axle+.58,.36);
      }
      skirt.lineTo(b,.36);skirt.lineTo(b,1.28);skirt.lineTo(a,1.28);skirt.closePath();
      shell(skirt,.07,0,0,z-.035,paint);
      part(a,1.28,z-.018,b,2.77,z+.018,glass,false);
      for(let x=a;x<b-.05;x+=1.38) part(x,1.28,z-.04,x+.063,2.77,z+.04,trim);
      part(b-.05,1.28,z-.04,b,2.77,z+.04,trim);
    }
    for (const x of axles) {
      // A sealed inner wheel housing and a recessed, rounded tyre.
      const housing=new THREE.Shape();
      housing.moveTo(-.56,.34);housing.lineTo(-.56,.51);
      housing.absarc(0,.51,.56,Math.PI,0,true);
      housing.lineTo(.56,.34);housing.closePath();
      shell(housing,.20,x,0,side>0?.81:-1.01,lining);
      const pivot = new THREE.Group(), rolling = new THREE.Group();
      pivot.position.set(x,.51,side*1.065);
      pivot.add(rolling); bus.add(pivot);
      wheels.push({pivot,rolling,front:x===axles[0]});
      const profile=[[.26,-.1],[.43,-.1],[.48,-.08],[.50,-.05],[.50,.055],[.485,.087],[.44,.105],[.28,.108],[.26,.084],[.26,-.1]];
      const rubber=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),48),tyre);
      rubber.rotation.x=side*Math.PI/2;rolling.add(rubber);
      const disc=(dx,dy,offset,r,depth,mat)=>rod(rolling,[dx,dy,side*(offset-depth-1.065)],[dx,dy,side*(offset-1.065)],r,mat);
      disc(0,0,1.152,.282,.09,darkSteel);disc(0,0,1.175,.13,.04,steel);
      disc(.24,0,1.163,.015,.013,tyre); // valve stem
      for(let i=0;i<10;i++) {
        const angle=i*Math.PI/5;
        disc(.213*Math.cos(angle),.213*Math.sin(angle),1.155,.036,.004,trim);
        disc(.151*Math.cos(angle),.151*Math.sin(angle),1.17,.019,.02,steel);
      }
    }
    for (const x of [-2.9,-1.9,1.3,2.3,3.3,4.35]) {
      const centre=side*.79;
      part(x-.23,.69,centre-.32,x+.21,.82,centre+.32,seat);
      part(x+.15,.81,centre-.32,x+.24,1.50,centre+.32,seat);
      part(x-.07,.36,centre-.06,x+.07,.70,centre+.06,steel);
    }
    const rz=side*.51;
    rod(bus,[-3.72,2.38,rz],[4.86,2.38,rz],.022,rail);
    for(const x of [-3.7,-1.7,.3,2.55,4.84])
      rod(bus,[x,2.38,rz],[x,2.78,rz],.018,steel);
    for(const x of [-2.7,-1,1.35,3.6]) {
      rod(bus,[x,2.38,rz],[x-.085,2.18,rz],.014,trim);
      rod(bus,[x,2.38,rz],[x+.085,2.18,rz],.014,trim);
      rod(bus,[x-.085,2.18,rz],[x+.085,2.18,rz],.021,rail);
    }
  }
  for(const a of [-5.22,-.85]) {
    for(const direction of [-1,1]) {
      const leaf=new THREE.Group();
      leaf.position.set(a+(direction===1 ? 0 : 1.34),0,-1.17); bus.add(leaf);
      const lo=Math.min(0,direction*.66), hi=Math.max(0,direction*.66);
      box(leaf,lo,.35,-.025,hi,.57,.025,trim);
      box(leaf,lo,.57,-.019,hi,2.72,.019,glass,false);
      for(const x of [lo,hi-.04]) box(leaf,x,.55,-.03,x+.04,2.75,.03,trim);
      box(leaf,lo,2.69,-.03,hi,2.77,.03,trim);
      doorLeaves.push({leaf,direction});
    }
    part(a+.10,.12,-1.33,a+1.24,.19,-1.04,rail);
    rod(bus,[a+1.38,.36,-1.02],[a+1.38,2.78,-1.02],.025,rail);
  }
  bus.userData.doorLeaves = doorLeaves;
  // Driver faces the windscreen at the negative X end.
  part(-4.85,.68,.32,-4.25,.84,.99,seat);
  part(-4.29,.83,.32,-4.19,1.6,.99,seat);
  part(-5.56,.84,.12,-5.15,1.25,1.08,trim);
  const column=new THREE.Group();
  column.position.set(-4.99,1.36,.65);
  column.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.58,.82,0).normalize());
  bus.add(column);
  rod(column,[0,0,-.39],[0,0,0],.040,trim);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.205,.023,12,48),trim);
  column.add(rim);
  for(const angle of [0,2.8,4.5])
    rod(column,[0,0,.005],[.20*Math.cos(angle),.20*Math.sin(angle),0],.018,trim);
  rod(column,[0,0,-.022],[0,0,.032],.068,trim);
  for(const end of [-1,1]) {
    const x=end*5.64;
    part(x-.04,.36,-1.17,x+.04,1.40,1.17,paint);
    part(x-.025,1.40,-1.13,x+.025,2.77,1.13,glass,false);
    part(x-.07,.38,-1.15,x+.07,.53,1.15,trim);
    for(const side of [-1,1]) {
      part(x-.045,1.36,side*1.12-.035,x+.045,2.79,side*1.12+.035,trim);
      part(x-.055,.65,side*.96-.105,x+.055,end===1?1.19:.85,side*.96+.105,end===1?red:HM.white);
    }
    part(x-.058,.65,-.26,x+.058,.78,.26,HM.white);
  }
  // Dark glazed upper panels with the route number centered on the rear.
  part(5.645,1.82,-1.12,5.69,2.17,1.12,trim);
  part(-5.69,2.43,-1.15,-5.64,2.85,1.15,trim);
  for(const side of [-1,1]) {
    rod(bus,[-5.46,2.63,side*1.16],[-5.50,2.54,side*1.45],.028,trim);
    part(-5.58,2.12,side*1.45-.055,-5.43,2.54,side*1.45+.055,trim);
  }
  function badge(x,y,yaw) {
    const map=canvasTex(128,128,g=>{
      g.fillStyle="#eeb729";g.fillRect(0,0,128,128);g.strokeStyle=g.fillStyle="#242d30";
      g.lineWidth=7;g.beginPath();g.arc(64,64,51,0,Math.PI*2);g.stroke();
      g.font="bold 49px sans-serif";g.textAlign="center";g.fillText("UL",64,81);
    },1,1);
    const emblem=new THREE.Mesh(new THREE.PlaneGeometry(.32,.32),new THREE.MeshBasicMaterial({map}));
    emblem.position.set(x,y,0);emblem.rotation.y=yaw;bus.add(emblem);
  }
  badge(5.704,1.15,Math.PI/2);badge(-5.705,1.06,-Math.PI/2);
  function display(text,w,h,x,y,z,yaw) {
    const map=canvasTex(512,96,(g,width,height)=>{
      g.fillStyle="#101818";g.fillRect(0,0,width,height);g.fillStyle="#ffcc58";
      g.font=text==="102" ? "bold 84px sans-serif" : "bold 62px sans-serif";g.textAlign="center";g.fillText(text,width/2,70,width-22);
    },1,1);
    const board=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
    board.rotation.y=yaw; board.position.set(x,y,z);bus.add(board);
  }
  display("102  Danmarks kyrka",2.22,.39,-5.69,2.59,0,-Math.PI/2);
  display("102",.70,.32,5.70,2.00,0,Math.PI/2);
  display("102  Danmarks kyrka",2.05,.30,-2.62,2.57,-1.22,Math.PI);
  return bus;
}
