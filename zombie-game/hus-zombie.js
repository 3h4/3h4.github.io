// Fristående arkadläge i bygdegården. Gångbara rutor följer aktuell möblering.
export function zombieGame(T, scene, camera, ground, emitterClearance, leave) {
  const actors = new T.Group();
  const cell = 0.32, buckets = new Map();
  const nodes = [], enemies = [], ray = new T.Raycaster();
  const direction = new T.Vector3();
  const cube = new T.BoxGeometry(), skin = new T.MeshStandardMaterial({color:0x94ac76});
  const coat = new T.MeshStandardMaterial({color:0x47425c}), boots = new T.MeshStandardMaterial({color:0x29333d});
  const glow = new T.MeshBasicMaterial({color:0xb9ff85});
  const stats = document.getElementById("gameStats"), hud = document.getElementById("gameHud");
  const reticle = document.getElementById("reticle");
  let active=false, wave, score, health, remaining, spawnTimer, cooldown, immunity, flash, lastCell;
  function block(parent,x,y,z,w,h,d,material) {
    const mesh=new T.Mesh(cube,material);
    mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh);
    return mesh;
  }
  // En handhållen pulssändare ger spelaren återkoppling även när ett skott missar.
  const emitter=new T.Group();
  const cyan=new T.MeshBasicMaterial({color:0x76e2e4});
  block(emitter,0,0,0,0.085,0.075,0.22,boots);
  block(emitter,0,0.008,-0.115,0.072,0.048,0.018,cyan);
  block(emitter,0,-0.045,0.06,0.064,0.07,0.08,coat);
  emitter.position.set(0.17,-0.13,-0.34);
  const beamPoints=new Float32Array(6);
  const beamGeometry=new T.BufferGeometry();
  beamGeometry.setAttribute("position",new T.BufferAttribute(beamPoints,3));
  const beam=new T.Line(beamGeometry,new T.LineBasicMaterial({color:0x8bf9ff}));
  beam.frustumCulled=false;beam.visible=false;
  function makeEnemy(node) {
    const group=new T.Group(), body=new T.Group(); group.add(body);
    const legs=[-0.12,0.12].map(x=>block(body,x,0.31,0,0.17,0.62,0.19,boots));
    block(body,0,0.94,0,0.45,0.62,0.27,coat);
    block(body,0,1.47,0,0.34,0.38,0.31,skin);
    for(const x of [-0.09,0.09]) block(body,x,1.52,0.161,0.056,0.037,0.015,glow);
    for(const x of [-0.28,0.28]) {
      block(body,x,1.12,0.14,0.13,0.15,0.35,coat);
      block(body,x,1.10,0.37,0.12,0.13,0.18,skin);
    }
    group.position.copy(node.pos); actors.add(group);
    const enemy={group,body,legs,node,goal:node,phase:Math.random()*6};
    group.userData.enemy=enemy; enemies.push(enemy);
  }
  function display() {stats.textContent='Våg '+wave+'　 Hälsa '+health+'　 Träffade '+score+(muted?'　 Ljud av':'');}
  // Utforska verkliga gångytor från spelaren, även när två våningar har samma x/z.
  const address=(i,j)=>i+","+j;
  function makeGrid(x,z,y) {
    nodes.length=0; buckets.clear();lastCell=null;
    function visit(i,j,height) {
      const px=i*cell,pz=j*cell, key=address(i,j);
      const bucket=buckets.get(key) || [];
      const known=bucket.find(n=>Math.abs(n.pos.y-height)<0.06);
      if(known)return known;
      const n={i,j,pos:new T.Vector3(px,height,pz),links:[],distance:-1};
      bucket.push(n);buckets.set(key,bucket);nodes.push(n);return n;
    }
    const i=Math.round(x/cell),j=Math.round(z/cell);
    let root;
    for(const [di,dj] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
      const height=ground((i+di)*cell,(j+dj)*cell,y);
      if(height!==undefined){root=visit(i+di,j+dj,height);break;}
    }
    if(!root)return;
    for(let k=0;k<nodes.length;k++){
      const n=nodes[k];
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const i=n.i+di,j=n.j+dj;
        const mid=ground((n.i+di/2)*cell,(n.j+dj/2)*cell,n.pos.y);
        if(mid===undefined)continue;
        const height=ground(i*cell,j*cell,mid);
        if(height===undefined)continue;
        n.links.push(visit(i,j,height));
      }
    }
  }
  function nearest(x,z,y) {
    const i=Math.round(x/cell),j=Math.round(z/cell);
    let best=null,dist=Infinity;
    for(let di=-2;di<=2;di++)for(let dj=-2;dj<=2;dj++){
      for(const n of buckets.get(address(i+di,j+dj)) || []){
        if(Math.abs(n.pos.y-y)>1.2)continue;
        const d=(n.pos.x-x)**2+(n.pos.z-z)**2+(n.pos.y-y)**2;
        if(d<dist){dist=d;best=n;}
      }
    }
    return best;
  }
  function rebuild() {
    const p=camera.position;
    makeGrid(p.x,p.z,ground(p.x,p.z,p.y-1.65) ?? lastCell?.pos.y ?? p.y-1.65);
    for(const e of [...enemies]){
      const p=e.group.position,n=nearest(p.x,p.z,p.y);
      if(n){e.goal=e.node=n;}
      else {actors.remove(e.group);enemies.splice(enemies.indexOf(e),1);remaining++;}
    }
  }
  function route() {
    const p=camera.position,target=nearest(p.x,p.z,p.y-1.65);
    if(!target || target===lastCell)return;
    lastCell=target;
    for(const n of nodes)n.distance=-1;
    const queue=[target];target.distance=0;
    for(let i=0;i<queue.length;i++)for(const n of queue[i].links){
      if(n.distance>=0)continue;
      n.distance=queue[i].distance+1;queue.push(n);
    }
  }
  let sector=0;
  function spawn(){
    const p=camera.position;
    const options=nodes.filter(n=>n.distance>=12 && n.distance<=95);
    if(!options.length)return false;
    const side=n=>(Math.floor((Math.atan2(n.pos.z-p.z,n.pos.x-p.x)+Math.PI)/(Math.PI/2)))%4;
    const choices=options.filter(n=>side(n)===sector);
    sector=(sector+1)%4;
    const pool=choices.length?choices:options;
    makeEnemy(pool[Math.floor(Math.random()*pool.length)]);
    return true;
  }
  let audio,master,volume=1,muted=false,voiceTimer=0;
  function enableSound(){
    if(muted)return;
    try{
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (!master) { master=audio.createGain(); master.gain.value=volume; master.connect(audio.destination); }
      audio.resume().catch(()=>{});
    }catch{}
  }
  // D major pentatonic. Environmental sounds leave the upper register for melodic cues.
  const D3=146.8324, note=semitones=>D3*2**(semitones/12);
  function playVoice(source,output,start,length,level,pan,attack=.009) {
    const gain=audio.createGain(), end=start+length;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+attack);
    gain.gain.exponentialRampToValueAtTime(level*.002,end);
    output.connect(gain);
    const stereo=audio.createStereoPanner?.();
    if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(master);}else gain.connect(master);
    source.onended=()=>{source.disconnect();output.disconnect();gain.disconnect();stereo?.disconnect();};
    source.start(start);source.stop(end);
  }
  function tone(from,to,length,level,type,pan=0,delay=0){
    if(!audio || muted || audio.state!=="running")return;
    const osc=audio.createOscillator(), t=audio.currentTime+delay;
    osc.type=type;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+length*.62);
    playVoice(osc,osc,t,length,level,pan);
  }
  let noiseBuffer;
  function rustle(from,to,length,level,pan=0,delay=0) {
    if(!audio || muted || audio.state!=="running")return;
    if (!noiseBuffer) {
      noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), t=audio.currentTime+delay;
    source.buffer=noiseBuffer;
    source.playbackRate.value=.93+Math.random()*.14;
    filter.type="bandpass";filter.Q.value=.75;
    filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+length);
    source.connect(filter);
    playVoice(source,filter,t,length,level,pan,.012);
  }
  function stepSound(left) {
    const pan=left ? -.12 : .12;
    tone(left ? D3 : note(2),note(-12),.095,.071,"sine",pan);
    rustle(1250,440,.115,.083,pan,.012);
  }
  function jumpSound() {
    tone(note(7),note(19),.19,.065,"triangle");
    tone(note(19),note(26),.125,.025,"sine",.08,.085);
  }
  function presentationSound() {
    for (const [i,interval] of [7,12,16,19,21,24].entries()) {
      const pitch=note(interval), pan=(i-2.5)*.11, delay=i*.073;
      tone(pitch,pitch,i===5 ? .68 : .27,.083,"triangle",pan,delay);
      tone(pitch*2,pitch*2,.24,.018,"sine",-pan,delay+.025);
      tone(pitch,pitch,.32,.017,"sine",-pan,delay+.155);
    }
  }
  let motor;
  function updateBusSound(speed, throttle) {
    if (!audio || muted || document.hidden || !document.hasFocus() || audio.state!=="running") {
      stopBusSound();
      return;
    }
    const now=audio.currentTime;
    if (!motor) {
      const osc=audio.createOscillator(), filter=audio.createBiquadFilter(), gain=audio.createGain();
      // Uneven firing pulses give the engine body on small speakers.
      osc.setPeriodicWave(audio.createPeriodicWave(new Float32Array(9),
        new Float32Array([0,.72,.44,.28,.09,.16,.05,.07,.03])));
      filter.type="lowpass";
      gain.gain.value=.0001;
      osc.frequency.value=28;
      osc.connect(filter);filter.connect(gain);gain.connect(master);
      osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};
      osc.start();
      motor={osc,filter,gain};
    }
    const load=Math.abs(throttle), rpm=note(-24)+Math.abs(speed)*2.8+load*7;
    motor.osc.frequency.setTargetAtTime(rpm,now,.13);
    motor.filter.frequency.setTargetAtTime(rpm*(4+load*2),now,.18);
    motor.gain.gain.setTargetAtTime(.066+.023*load,now,.08);
  }
  function stopBusSound() {
    if (!motor) return;
    motor.gain.gain.setTargetAtTime(.0001,audio.currentTime,.015);
    motor.osc.stop(audio.currentTime+.08);
    motor=null;
  }
  function busStartSound() {
    for(let i=0;i<3;i++) {
      tone(65+i*6,42+i*5,.085,.072,"triangle",0,i*.072);
      rustle(620,220,.072,.062,0,i*.072);
    }
    tone(note(-12),note(-24),.32,.08,"triangle",0,.18);
  }
  function houseDoorSound(open) {
    if (open) {
      rustle(2300,850,.065,.11);
      tone(185,278,.22,.036,"triangle",0,.055);
      rustle(680,370,.23,.043,0,.06);
    } else {
      tone(250,173,.19,.03,"triangle");
      tone(108,53,.14,.12,"sine",0,.32);
      rustle(2400,820,.07,.12,0,.36);
    }
  }
  function busDoorSound() {
    rustle(3100,850,.40,.115,.12);
    tone(105,65,.09,.065,"triangle",.12,.36);
  }
  function setSound(level, silent) {
    volume=level;
    muted=silent;
    if (master) master.gain.setTargetAtTime(silent ? 0 : level,audio.currentTime,.015);
    display();
  }
  function start() {
    if(!muted)enableSound();voiceTimer=1;
    makeGrid(2.97,14,0); const start=nearest(2.97,14.0,0);
    if(!start){leave();return;}
    camera.position.copy(start.pos); camera.position.y=1.65; camera.lookAt(start.pos.x,1.4,3);
    scene.add(actors,camera,beam);camera.add(emitter); active=true; hud.hidden=false;
    wave=1;score=0;health=100;remaining=3;spawnTimer=0.15;cooldown=immunity=flash=0;lastCell=null;
    route();display();
  }
  function stop() {
    if(active)audio?.suspend().catch(()=>{});buckets.clear();
    active=false;hud.hidden=true;reticle.style.color="";reticle.textContent="+";
    emitter.removeFromParent();beam.removeFromParent();beam.visible=false;
    actors.clear();actors.removeFromParent();enemies.length=nodes.length=0;lastCell=null;
  }
  function showWeapon(visible) {
    emitter.visible = visible;
    reticle.hidden = !visible;
    if (!visible) { flash = 0; beam.visible = false; reticle.textContent = "+"; reticle.style.color = ""; }
  }
  function shoot() {
    if(!active || !emitter.visible || cooldown>0)return;
    cooldown=0.18;flash=0.12;
    scene.updateMatrixWorld(true); camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(),camera);ray.far=22;
    const hit=ray.intersectObjects(scene.children,true).find(h=>{
      if(!h.object.isMesh)return false;
      for(let p=h.object;p;p=p.parent) if(!p.visible || p===emitter)return false;
      return true;
    });
    emitter.localToWorld(new T.Vector3(0,0,-0.12)).toArray(beamPoints,0);
    (hit?.point || ray.ray.at(22,new T.Vector3())).toArray(beamPoints,3);
    beamGeometry.attributes.position.needsUpdate=true;beam.visible=true;
    let enemy;
    for(let p=hit?.object;p;p=p.parent) if(p.userData.enemy){enemy=p.userData.enemy;break;}
    reticle.style.color=enemy?"#abff81":"#82faff";reticle.textContent=enemy?"×":"✧";
    tone(670,95,0.14,0.085,"triangle");
    if(enemy)tone(230,65,0.21,0.06,"sawtooth");
    if(enemy) defeat(enemies.indexOf(enemy));
  }
  function defeat(index) {
    actors.remove(enemies[index].group);
    enemies.splice(index,1);
    score++;
    display();
  }
  function hitWithCar(car) {
    if (!active) return;
    const c = Math.cos(car.rotation.y), s = Math.sin(car.rotation.y);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const pos = enemies[i].group.position;
      const height = pos.y - car.position.y;
      if (height > (car.userData.bus ? 2.95 : 1.45) || height + 1.66 < .25) continue;
      const dx = pos.x - car.position.x, dz = pos.z - car.position.z;
      const beyondEnd = Math.max(0, Math.abs(dx*c - dz*s) - (car.userData.bus ? 5.75 : 2.12));
      const beyondSide = Math.max(0, Math.abs(dx*s + dz*c) - (car.userData.bus ? 1.26 : .9));
      if (beyondEnd*beyondEnd + beyondSide*beyondSide <= .22**2) defeat(i);
    }
  }
  function update(dt) {
    cooldown=Math.max(0,cooldown-dt);immunity=Math.max(0,immunity-dt);
    if(flash>0 && (flash-=dt)<=0){reticle.textContent="+";reticle.style.color="";}
    beam.visible=flash>0.06;
    const clearance=emitterClearance();
    emitter.scale.setScalar(clearance);
    emitter.position.set(0.17*clearance,-0.13*clearance,(-0.34+Math.max(0,flash)*0.23)*clearance);
    emitter.rotation.x=-0.7*(1-clearance);
    route();
    if(remaining && (spawnTimer-=dt)<=0) {
      if(spawn()) remaining--;
      spawnTimer=0.9;
    }
    for(const e of enemies) {
      const pos=e.group.position;
      if(pos.distanceToSquared(e.goal.pos)<0.0001) {
        e.node=e.goal;
        e.goal=e.node.links.find(n=>n.distance>=0 && n.distance<e.node.distance) || e.node;
      }
      direction.subVectors(e.goal.pos,pos);
      const dist=direction.length(),step=Math.min(dist,(0.88+Math.min(wave,8)*0.12)*dt);
      if(dist){pos.addScaledVector(direction,step/dist);e.group.rotation.y=Math.atan2(direction.x,direction.z);}
      e.phase+=dt*7;
      e.body.position.y=Math.abs(Math.sin(e.phase))*0.035;
      e.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(e.phase+i*Math.PI)*0.31);
      if(!immunity && Math.hypot(pos.x-camera.position.x,pos.z-camera.position.z)<0.55 && Math.abs(camera.position.y-1.65-pos.y)<0.47) {
        tone(118,42,0.29,0.1,"triangle");
        health=Math.max(0,health-20);immunity=1;display();
        if(!health){
          document.getElementById("gameResult").textContent="Du nådde våg "+wave+" och träffade "+score+" zombies.";
          leave();document.getElementById("gameOver").showModal();return;
        }
      }
    }
    if((voiceTimer-=dt)<=0 && enemies.length){
      voiceTimer=1.8+Math.random()*1.5;
      const e=enemies[Math.floor(Math.random()*enemies.length)];
      const local=camera.worldToLocal(e.group.position.clone()),dist=local.length();
      if(dist<18)tone(90+Math.random()*32,44,0.48,0.095/(1+0.17*dist),"sawtooth",Math.max(-1,Math.min(1,local.x/Math.max(1,dist))));
    }
    if(!enemies.length && !remaining){wave++;remaining=Math.min(3+wave,12);spawnTimer=1.4;display();}
  }
  return {get active(){return active;},start,stop,update,shoot,rebuild,enableSound,stepSound,jumpSound,presentationSound,busStartSound,busDoorSound,houseDoorSound,updateBusSound,stopBusSound,setSound,showWeapon,hitWithCar};
}
