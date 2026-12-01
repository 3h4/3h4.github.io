// Korta förstapersonsuppdrag i samma lokaler som teamfilmerna.
export function teamMission({ THREE, scene, camera, team, tables, makeProp, hud, onStage }) {
  const buffet = [4.24, .76, 15.92], kitchen = [8.6, .9, 17.4];
  const storage = [11.7, .66, 4.65];
  const jobs = [];
  function job(prop, from, to, pick, drop, stage) {
    jobs.push({ prop, from, to, pick, drop, stage });
  }
  if (team === "plasma") {
    job("glasses", kitchen, [3.7,.76,16], "Hämta glasbrickan i köket", "Ställ fram välkomstglasen", "D");
    job("stack", kitchen, buffet, "Hämta förrättstallrikarna", "Duka fram förrätten", "C");
    job("plate", kitchen, [4.85,.76,16], "Hämta varmrätten", "Ställ fram varmrätten", "E");
  } else if (team === "heavy") {
    for (let i=0; i<3; i++)
      job("chair", [6.8+i*.55,.66,3.55], [storage[0]+i*.5,storage[1],storage[2]],
        "Hämta en stol vid scenkanten", "Ställ stolen i möbelrummet");
  } else {
    const coffee = team === "liquid";
    for (const t of tables.filter(t => !t.bare).slice(0,3)) {
      job(coffee ? "thermos" : "plate1", [buffet[0],coffee ? .92 : .78,buffet[2]],
        [t.x+t.w/2,coffee ? .92 : .78,t.y+t.h/2],
        coffee ? "Hämta en kaffetermos vid buffén" : "Hämta en tallrik vid buffén",
        coffee ? "Ställ termosen på det markerade bordet" : "Servera tallriken vid det markerade bordet");
    }
  }
  const group = new THREE.Group(), items = new Map();
  scene.add(group);
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.15),
    new THREE.MeshBasicMaterial({ color: 0xffb52b, depthTest: false }));
  marker.renderOrder = 20;
  group.add(marker);
  let index = 0, carrying = false, obj, lastText;
  function place() {
    const j = jobs[index];
    if (!items.has(j.prop)) items.set(j.prop, makeProp(j.prop));
    obj = items.get(j.prop).clone();
    group.add(obj);
    obj.position.set(...j.from);
    marker.position.set(j.from[0], j.from[1]+.65, j.from[2]);
  }
  if (jobs.length) place();
  hud.hidden = false;
  function distance() {
    return camera.position.distanceTo(marker.position);
  }
  function update() {
    const j = jobs[index];
    if (carrying) {
      obj.position.set(.28,-.35,-.73).applyQuaternion(camera.quaternion).add(camera.position);
      obj.quaternion.copy(camera.quaternion);
    }
    const label = j ? (carrying ? j.drop : j.pick) : "";
    const text = j ? (index+1) + "/" + jobs.length + " · " + label +
      (distance() <= 2.15 ? " · Tryck R" : " · " + Math.ceil(distance()) + " m")
      : jobs.length ? "Uppdraget klart! Välj nästa team under Inställningar." : "Uppdraget kräver bord i salen.";
    if (text !== lastText) hud.textContent = lastText = text;
  }
  function interact() {
    if (!jobs[index] || distance() > 2.15) return;
    const j = jobs[index];
    if (!carrying) {
      carrying = true;
      marker.position.set(j.to[0],j.to[1]+.65,j.to[2]);
    } else {
      carrying = false;
      obj.rotation.set(0,0,0);
      obj.position.set(...j.to);
      if (j.stage) onStage(j.stage);
      if (++index < jobs.length) place(); else marker.visible = false;
    }
    update();
  }
  update();
  return { update, interact, stop() {
    scene.remove(group);
    marker.geometry.dispose();
    marker.material.dispose();
    hud.hidden = true;
  }};
}
