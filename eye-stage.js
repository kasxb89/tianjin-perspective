// An illustrated, spatially compressed portrait of the Tianjin Eye and Yongle Bridge.
// The Eye spans the Haihe between Hebei and Hongqiao; this is not Heping District.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export async function buildEyeStage(THREE, ramp, bankVisitor) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111839');
  const glow = [], noInk = [];
  const materials = new Map();
  const toon = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
    return materials.get(color);
  };
  const basic = (color) => new THREE.MeshBasicMaterial({ color });
  const steel = toon('#A6B5DB'), stone = toon('#495B88'), dark = toon('#18284C');
  const gold = basic('#FFC568'), lampM = basic('#FFE5B0'), cyan = basic('#75E6F2');
  const mesh = (geo, material, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d, material, x, y, z, parent = scene) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const cyl = (r, h, material, x, y, z, parent = scene, n = 12) => mesh(new THREE.CylinderGeometry(r, r, h, n), material, x, y, z, parent);
  const beam = (a, b, radius, material, parent = scene, n = 10) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), delta = B.clone().sub(A);
    const m = mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), n), material, 0, 0, 0, parent);
    m.position.copy(A.add(B).multiplyScalar(.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return m;
  };
  const texture = (width, height, paint) => {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    paint(c.getContext('2d'), width, height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  };
  // Bake in local coordinates. Moving a boat or a bus then costs one draw per
  // finish, regardless of the number of window mullions and deck fittings.
  function bake(parent) {
    const parts = new Map();
    for (const o of [...parent.children]) {
      if (!o.isMesh || o.userData.noMerge) continue;
      if (!parts.has(o.material)) parts.set(o.material, []);
      o.updateMatrix();
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(o.matrix); geo.clearGroups();
      parts.get(o.material).push(geo);
      parent.remove(o);
    }
    for (const [material, geometries] of parts) {
      const b = mesh(mergeGeometries(geometries, false), material, 0,0,0,parent);
      if (material.isMeshBasicMaterial) b.castShadow = b.receiveShadow = false;
    }
  }
  const glassMap=await new THREE.TextureLoader().loadAsync('./assets/eye-facade.png');
  glassMap.colorSpace=THREE.SRGBColorSpace;glassMap.anisotropy=8;glassMap.minFilter=THREE.LinearMipmapLinearFilter;
  const facadeCache = new Map();
  function facade(color, cols, rows, seed) {
    const key=seed%4;
    if(facadeCache.has(key))return facadeCache.get(key);
    const map=glassMap.clone();map.needsUpdate=true;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(1,(key%2===0?.82:.68));map.offset.set(key*.13,key*.06);
    const m=new THREE.MeshBasicMaterial({map,color:['#E2E8FF','#C4DBF2','#D1C8EB','#BCD9E2'][key]});
    facadeCache.set(key,m);return m;
  }
  function label(text, english, w, h, x, y, z, parent = scene) {
    const map = texture(1536, 192, (g, W, H) => {
      g.fillStyle = '#253D4A'; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#EBDFBE'; g.font = '700 82px "PingFang SC", "Microsoft YaHei", sans-serif'; g.fillText(text, W / 2, H * .43);
      g.fillStyle = '#B4C2C8'; g.font = '500 31px sans-serif'; g.fillText(english, W / 2, H * .84);
    });
    const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }), x, y, z, parent);
    m.castShadow = m.receiveShadow = false; glow.push(m); noInk.push(m); return m;
  }

  // An authored painting sits behind true 3D foreground and landmark geometry.
  const cityMap = await new THREE.TextureLoader().loadAsync('./assets/eye-city.png');
  cityMap.colorSpace=THREE.SRGBColorSpace; cityMap.anisotropy=8;
  const city = mesh(new THREE.PlaneGeometry(500,281.25), new THREE.MeshBasicMaterial({map:cityMap}), 0,95,-188);
  city.castShadow=city.receiveShadow=false; city.userData.paintBackground=true; noInk.push(city);

  // Layered water texture: broad colored reflections with stable horizontal ripples.
  const waterTex = texture(2048, 2048, (g, w, h) => {
    g.fillStyle = '#152749'; g.fillRect(0, 0, w, h);
    for(let i=0;i<52;i++) {
      const x=(i*347)%w, width=15+(i%6)*17;
      const grad=g.createLinearGradient(x,0,x+width,0);
      const color=i%3===0?'#E9A64F':i%3===1?'#54AAB8':'#7565BB';
      grad.addColorStop(0,'#152749');grad.addColorStop(.45,color);grad.addColorStop(1,'#152749');g.fillStyle=grad;
      g.globalAlpha=.25;g.fillRect(x,0,width,h);
    }
    g.globalAlpha=1;
    for (let j = 0; j < 72; j++) {
      g.fillStyle = j % 3 === 0 ? '#41628A66' : '#101E4A88';
      const x=((j*173)%1700),y=j*29;g.fillRect(x,y,250+(j%5)*66,6+(j%3)*3);
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(1, 3);
  const water = mesh(new THREE.PlaneGeometry(84, 310), new THREE.MeshBasicMaterial({ map: waterTex }), 0, -.3, -45);
  water.rotation.x = -Math.PI / 2; water.castShadow = water.receiveShadow = false;
  const riverTime = { value: 0 };
  water.material.onBeforeCompile = shader => {
    shader.uniforms.clockRiver = riverTime;
    shader.fragmentShader = 'uniform float clockRiver;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
        vec2 r = vMapUv;
        float swell = sin(r.y * 33. + clockRiver * 1.8 + r.x * 31.);
        float crest = sin(r.y * 121. + 2.4 * swell - clockRiver * 3.2);
        r.x += .0045 * swell + .0035 * crest;
        r.y += clockRiver * .007;
        vec3 river = texture2D(map, r).rgb;
        float pool = .5 + .5 * cos(29. * r.x + 1.6 * swell);
        vec3 lit = mix(vec3(.08,.37,.64), vec3(.92,.31,.05), pool);
        diffuseColor.rgb *= river + lit * smoothstep(.54,1.,crest) * .24 * pool;
      `);
  };

  // Two parallel embankments make the depth reveal readable on a widening lens.
  for (const side of [-1, 1]) {
    box(17, .85, 300, stone, side * 50.5, -.1, -45);
    box(.65, 1.4, 300, toon('#7B82A8'), side * 42.2, .15, -45);
    box(.5, .3, 300, toon('#D7B78D'), side * 42.0, 1.0, -45);
    box(.24, .23, 240, dark, side * 43.0, 1.65, -30);
    for (let z = 70; z >= -155; z -= 8) box(.24, 1.15, .24, dark, side * 43.0, 1.1, z);
    for (let z = 52; z >= -148; z -= 16) {
      const x = side * 49;
      cyl(.19, 5.8, dark, x, 3.2, z);
      cyl(.36, .45, toon('#56636A'), x, .65, z);
      beam([x, 5.8, z], [x - side * 1.6, 6.25, z], .16, dark);
      box(1.65, .22, .65, toon('#B9BDB1'), x - side * 1.45, 6.25, z);
      const lamp = box(1.1, .13, .42, lampM, x - side * 1.45, 6.10, z); glow.push(lamp); noInk.push(lamp);
    }
    for (let z = 34; z >= -131; z -= 33) {
      box(3.7, .26, 1.0, toon('#9A7C5C'), side * 53, .95, z);
      for (const dz of [-.34, .34]) box(3.7, .12, .11, toon('#C3A783'), side * 53, 1.1, z + dz);
      for (const dx of [-1.4, 1.4]) box(.22, .75, .8, dark, side * 53 + dx, .55, z);
      box(2.8, .8, 2.8, toon('#747E79'), side * 55.3, .7, z + 11);
      const shrub = mesh(new THREE.SphereGeometry(1.6, 10, 7), toon('#3C5C4B'), side * 55.3, 1.35, z + 11); shrub.scale.y = .65;
    }
  }

  // Architecture is simplified into broad window bays, cornices and warm ground floors.
  const buildings = [];
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = 24 - i * 27, x = side * (69 + (i % 2) * 5), h = [18, 27, 21, 31, 22, 35][i];
    buildings.push([x, z, 15, 18, h, i + (side > 0 ? 2 : 0)]);
  }
  for (const [i, x] of [-74, -53, -35, 35, 54, 76].entries()) buildings.push([x, -144, 12 + i % 3 * 2, 16, [27, 33, 23, 22, 36, 30][i], i + 3]);
  for (const [x, z, w, d, h, seed] of buildings) {
    const M = facade(['#35466D', '#43537C', '#53618B'][seed % 3], 4, Math.max(5, Math.round(h / 3.8)), seed);
    box(w, h, d, M, x, h / 2 + .4, z);
    box(w + .6, .5, d + .6, toon('#7587B0'), x, h + .55, z);
    // Cornices, stepped crowns and broad lit pilasters give each block a facade hierarchy.
    box(w*.76,1.0,d*.78,toon('#3B4C74'),x,h+1.3,z);
    const crown=box(w+.8,.22,d+.8,seed%3===0?cyan:gold,x,h+.88,z);glow.push(crown);noInk.push(crown);
    for(const xx of [-.47,.47]) box(.18,h-4,.22,toon('#526186'),x+w*xx,h/2+2,z+d/2+.13);
    
    for(const xx of [-.45,.45]) {const strip=box(.18,h*.8,.08,seed%3===1?cyan:gold,x+w*xx,h*.5,z+d*.5+.48);glow.push(strip);noInk.push(strip);}

    box(w + .15, .6, d + .15, toon('#596B77'), x, 3.5, z);
    box(w * .90, 2.3, d + .35, M, x, 1.65, z);
    box(w * .92, .18, d + .5, toon('#AD9D85'), x, 2.95, z);
    box(w * .20, 1.4, d * .20, toon('#84949B'), x + w * .15, h + 1.45, z);
  }

  // The bridge spans the river, with the wheel mounted above its main deck.
  box(112, 1.5, 8.5, toon('#6D7A81'), 0, 1.3, -35);
  box(112, .28, 9.0, toon('#B8B6A6'), 0, 2.18, -35);
  box(111, .12, 6.2, toon('#4E6573'), 0, 2.39, -35);
  for (const z of [-39.2, -30.8]) {
    box(112, .23, .24, dark, 0, 3.30, z);
    box(112, .13, .20, gold, 0, 2.55, z + .22);
    for (let x = -54; x <= 54; x += 4.5) box(.22, .9, .22, dark, x, 2.86, z);
  }
  for (const x of [-34, -19, 19, 34]) {
    box(3.8, 4.0, 7.2, toon('#83908F'), x, -.8, -35);
    box(5.2, .55, 8.4, toon('#B2B8AE'), x, .2, -35);
  }
  label('天津之眼', 'TIANJIN EYE · HAIHE', 18, 2.3, 0, 1.4, -30.45);

  const jade = toon('#237676'), enamel = toon('#096173'), brass = toon('#BC854F');
  const lacquer = toon('#A44237'), vermilion = basic('#FF6C43'), warm = basic('#FFCA7B');
  // The outer river piers frame the opening. The camera passes between the
  // lantern standards and reveals successive landings on both shores.
  function lantern(x,y,z,r,parent=scene) {
    mesh(new THREE.SphereGeometry(r,12,8),vermilion,x,y,z,parent).scale.y=1.19;
    for(const s of [-1,1]) cyl(r*.47,r*.21,brass,x,y+s*r*1.13,z,parent);
    cyl(r*1.015,r*.17,warm,x,y,z,parent);
    cyl(r*.13,r*.7,gold,x,y-r*1.54,z,parent);
  }
  const silk = new THREE.MeshBasicMaterial({map:texture(256,768,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#216676');grad.addColorStop(.6,'#103D58');grad.addColorStop(1,'#082644');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.strokeStyle='#FFCB81';g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);
    for(let i=0;i<9;i++){
      g.beginPath();g.arc(55+i*23,h-23,30+i*12,Math.PI,Math.PI*2);g.lineWidth=3;g.stroke();
    }
    g.fillStyle='#FFD598';g.textAlign='center';g.font='bold 130px "PingFang SC", sans-serif';
    [...'海河夜游'].forEach((c,i)=>g.fillText(c,w/2,158+i*141));
    g.fillStyle='#FF8652';g.fillRect(100,615,56,56);
    g.fillStyle='#FFF1CD';g.font='bold 42px serif';g.fillText('津',128,658);
  })});
  for(const side of [-1,1]){
    const px=side*30, pierZ=65;
    box(29,1.45,7.4,stone,px,.03,pierZ);
    box(29.4,.3,7.8,brass,px,.9,pierZ);
    box(29,.19,.17,gold,px,.62,pierZ+3.75);
    for(const z of [pierZ-3.55,pierZ+3.5]){
      box(29,.22,.22,enamel,px,2.2,z);
      box(29,.09,.17,gold,px,2.36,z);
      for(let i=0;i<=14;i++){
        const x=side*(16+2*i);
        box(.26,1.46,.26,dark,x,1.74,z);
        if(i%2===0){
          cyl(.3,.15,brass,x,2.55,z);
          mesh(new THREE.SphereGeometry(.27,9,6),lampM,x,2.8,z);
        }
        if(i<14) for(const dir of [-1,1])
          beam([x,1.63+dir*.43,z],[x+side*2,1.63-dir*.43,z],.061,brass,scene,6);
      }
    }
    for (const [i,k] of [17.5,31,44.5].entries()){
      const x=side*k,z=pierZ,H=13.5-i*1.3;
      cyl(.34,H,dark,x,H/2+1,z);
      for (const [r,h,y] of [[.84,.65,1.39],[.61,.42,1.92],[.45,1,2.6],[.55,.38,H-.9],[.62,.35,H+.83]])
        cyl(r,h,brass,x,y,z);
      for(const y of [3.25,H-.45,H+.57]) cyl(.43,.14,gold,x,y,z);
      cyl(.79,1.03,lampM,x,H+1.54,z,scene,8);
      mesh(new THREE.CylinderGeometry(.29,1.22,.8,8),jade,x,H+2.45,z);
      cyl(.19,.85,gold,x,H+3,z);
      box(6.2,.33,.48,enamel,x,H,z);
      box(6.5,.14,.5,brass,x,H+.22,z);
      for(const s of [-1,1]) {
        beam([x,H-2,z],[x+s*2.18,H,z],.15,brass);
        cyl(.067,1.23,dark,x+s*2.72,H-.62,z);
        lantern(x+s*2.72,H-2.25,z,.94);
      }
      box(2.02,6.32,.17,brass,x,H-4.55,z+.41);
      box(1.90,6.13,.19,silk,x,H-4.55,z+.45);
    }
    for (let j=0;j<6;j++){
      const z=26-j*19,x=side*40;
      box(5.7,.9,8.4,stone,x,.1,z);
      box(6,.3,8.8,brass,x,.72,z);
      for(const dz of [-3.4,3.4]){
        cyl(.19,6.3,dark,side*38,3.75,z+dz);
        cyl(.44,.72,lampM,side*38,7.02,z+dz);
        mesh(new THREE.CylinderGeometry(.1,.68,.55,8),enamel,side*38,7.65,z+dz);
      }
      box(.32,.26,7.5,brass,side*38,6.1,z);
      for(const dz of [-2,0,2])lantern(side*38,5.31,z+dz,.58);
      box(.18,.15,8.4,gold,side*37.06,.45,z);
    }
  }

  // Evening bridge traffic travels continuously in both lanes.
  const traffic = [];
  for(const dir of [-1,1]) for(let j=0;j<3;j++){
    const bus=j===1, w=bus?6.9:3.3;
    const vehicle=new THREE.Group();vehicle.userData.noMerge=true;scene.add(vehicle);
    const paint = bus ? (dir>0 ? cyan : gold) : (j===0 ? lacquer : steel);
    box(w,.72,1.5,paint,0,.59,0,vehicle);
    box(w*(bus?.95:.63),bus?1.09:.61,1.39,dark,0,bus?1.45:1.21,0,vehicle);
    box(w*(bus?.98:.65),.13,1.48,steel,0,bus?2:1.52,0,vehicle);
    if(bus) for(let p=-3;p<=3;p++)box(.72,.63,.09,p%3?warm:lampM,p*.88,1.44,.714,vehicle);
    for(const sign of [-1,1]){
      box(.32,.21,.14,sign===dir?lampM:vermilion,sign*(w/2-.19),.61,.77,vehicle);
      const tire=cyl(.32,1.59,dark,sign*w*.34,.3,0,vehicle); tire.rotation.x=Math.PI*.5;
    }
    bake(vehicle);vehicle.position.set(0,2.45,-35+dir*1.55);
    traffic.push({vehicle,dir,x:(j-1)*25-dir*17});
  }

  const wheel = new THREE.Group(); wheel.position.set(0, 30.5, -35); wheel.userData.noMerge = true; scene.add(wheel);
  const radius = 25.5;
  for (const z of [-.85, .85]) {
    mesh(new THREE.TorusGeometry(radius, .38, 10, 144), steel, 0, 0, z, wheel);
    mesh(new THREE.TorusGeometry(radius - .95, .23, 8, 144), toon('#9BAAAE'), 0, 0, z, wheel);
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * Math.PI * 2;
      beam([Math.sin(a) * 1.45, Math.cos(a) * 1.45, z], [Math.sin(a) * (radius - .8), Math.cos(a) * (radius - .8), z], .18, steel, wheel, 8);
    }
  }
  const rimLight = mesh(new THREE.TorusGeometry(radius + .05, .25, 8, 192), gold, 0, 0, 1.32, wheel); glow.push(rimLight); noInk.push(rimLight);
  const innerLight = mesh(new THREE.TorusGeometry(radius - 1.05, .18, 8, 192), cyan, 0,0,1.34,wheel);glow.push(innerLight);noInk.push(innerLight);
  for(let k=0;k<24;k++) {
    const a=k/24*Math.PI*2;
    const spoke=beam([Math.sin(a)*2.1,Math.cos(a)*2.1,1.38],[Math.sin(a)*(radius-1.4),Math.cos(a)*(radius-1.4),1.38],.13,k%3===0?cyan:gold,wheel,8);
    glow.push(spoke);noInk.push(spoke);
  }
  const hubLight=mesh(new THREE.TorusGeometry(2.0,.30,10,72),gold,0,0,1.85,wheel);glow.push(hubLight);noInk.push(hubLight);

  // Smooth waves of colour travel separately from the mechanical wheel.
  const ribbons=Array.from({length:24},(_,i)=>{
    const sweep=new THREE.MeshBasicMaterial({color:'#FFC07B'});
    const arc=mesh(new THREE.TorusGeometry(radius-1.92,.22,6,16,Math.PI/12-.034),sweep,0,0,1.49,wheel);
    arc.rotation.z=i*Math.PI/12; arc.castShadow=false;noInk.push(arc);glow.push(arc);
    return sweep;
  });
  const beforeColour=new THREE.Color('#FFA454'),afterColour=new THREE.Color('#33DAEF');
  const axle = cyl(1.65, 7.4, toon('#C6CBC2'), 0, 30.5, -35); axle.rotation.x = Math.PI / 2;
  for (const z of [-38.1, -31.9]) for (const side of [-1, 1]) {
    beam([side * 16, 2.5, z], [0, 30.5, z], .77, steel, scene, 14);
    box(4.2, .75, 4.2, toon('#D3D1BE'), side * 16, 2.8, z);
  }
  const hub = mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.0, 24), steel, 0, 0, 0, wheel); hub.rotation.x = Math.PI / 2;
  const cabins = [];
  const rose = basic('#FFA2C5');
  function cabinWindows(windowColor) {
    return new THREE.MeshBasicMaterial({ map: texture(512, 128, (g, w, h) => {
      g.fillStyle = '#304865'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 3 === 2 ? '#47748D' : windowColor;
        g.fillRect(i * 64 + 7, 20, 50, 88);
      }
    }) });
  }
  const cabinSurfaces = [cabinWindows('#F2BA78'), cabinWindows('#81EFEC'), cabinWindows('#F89FC8')];
  const cabinLights = [gold, cyan, rose];
  for (let k = 0; k < 48; k++) {
    const a = k / 48 * Math.PI * 2;
    const band = k >= 4 && k <= 9 ? 1 : k >= 29 && k <= 32 ? 2 : 0;
    const cabin = new THREE.Group(); cabin.position.set(Math.sin(a) * radius, Math.cos(a) * radius - .25, 0);
    wheel.add(cabin); cabins.push(cabin);
    cyl(.78, 1.25, cabinSurfaces[band], 0, -.48, 0, cabin, 12);
    cyl(.83, .20, toon('#D0C8AD'), 0, .25, 0, cabin, 12);
    cyl(.69, .18, toon('#758D9B'), 0, -1.17, 0, cabin, 12);
    beam([0, .35, 0], [0, .85, 0], .11, dark, cabin, 6);
    const led=cyl(.81,.18,cabinLights[band],0,-.98,0,cabin,12);glow.push(led);noInk.push(led);
  }
  // Rim color sectors provide a stable moving landmark within the near-symmetric wheel.
  for (const [first, count, material] of [[4, 6, cyan], [29, 4, rose]]) {
    const arc = count * Math.PI / 24;
    const sector = mesh(new THREE.TorusGeometry(radius + .26, .33, 8, 30, arc), material, 0, 0, 1.52, wheel);
    sector.rotation.z = Math.PI / 2 - (first + count - .5) * Math.PI / 24;
    sector.castShadow = sector.receiveShadow = false; glow.push(sector); noInk.push(sector);
  }

  // Two-deck river launch. Warm saloon panes, midnight enamel and a raised
  // pilothouse keep the silhouette legible when it passes in front of the span.
  const salonMap = texture(1024,192,(g,w,h)=>{
    g.fillStyle='#063346';g.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      const x=i*128+9;
      const light=g.createLinearGradient(0,8,0,178);
      light.addColorStop(0,'#FFF5CD');light.addColorStop(.54,i===2||i===6?'#90EDDF':'#FFBD67');
      light.addColorStop(1,'#A8463A');
      g.fillStyle=light;g.beginPath();g.roundRect(x,13,110,162,[45,45,4,4]);g.fill();
      g.fillStyle='#6F395A';g.fillRect(x,62,110,7);
      if(i%3!==1) {
        const cx=x+31+i*21%48;
        g.fillStyle='#453048';g.beginPath();g.arc(cx,114,16,0,Math.PI*2);g.fill();
        g.beginPath();g.ellipse(cx,166,27,34,0,0,Math.PI*2);g.fill();
      }
      g.fillStyle='#FFD777';g.fillRect(x-8,11,6,170);
    }
  });
  const salon = new THREE.MeshBasicMaterial({map:salonMap});
  function cruise(x, z, heading, size = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = heading; g.scale.setScalar(size);
    g.userData.noMerge = true; scene.add(g);
    const shape = new THREE.Shape();
    shape.moveTo(-1.8,4.4);shape.lineTo(-1.8,-3.3);
    shape.quadraticCurveTo(-1.7,-4.8,0,-5.6);shape.quadraticCurveTo(1.7,-4.8,1.8,-3.3);
    shape.lineTo(1.8,4.4);shape.closePath();
    const hull = mesh(new THREE.ExtrudeGeometry(shape,{depth:1.02,bevelEnabled:true,bevelSegments:2,bevelSize:.11,bevelThickness:.1}),enamel,0,-.22,0,g);
    hull.rotation.x = -Math.PI/2;
    box(3.8,.17,8.15,brass,0,.95,-.37,g);
    box(3.14,1.14,7.1,salon,0,1.66,-.51,g);
    box(3.72,.22,7.86,lacquer,0,2.3,-.49,g);
    box(3.8,.10,7.94,gold,0,2.43,-.49,g);
    box(3.45,.1,7.72,brass,0,2.54,-.49,g);
    for (const s of [-1,1]) {
      box(.11,.11,7.9,cyan,s*1.9,.43,-.42,g);
      box(.12,.12,8.14,gold,s*1.89,1.03,-.37,g);
      box(.1,.08,7.5,gold,s*1.7,3.08,-.42,g);
      for(let i=0;i<9;i++){
        const Z=-4+i*.89;
        cyl(.048,.56,enamel,s*1.7,2.83,Z,g,6);
        if(i%2===0)cyl(.073,1.24,lacquer,s*1.63,1.63,Z,g,8);
        if(i<8)mesh(new THREE.TorusGeometry(.12,.046,6,12),brass,s*1.93,.72,Z+.35,g).rotation.y=Math.PI/2;
      }
      for(let i=0;i<5;i++){
        const Z=-3.55+i*1.10;
        cyl(.075,1.26,lacquer,s*1.22,3.2,Z,g);
        lantern(s*1.28,3.45,Z,.186,g);
        if(i<4){
          cyl(.137,.36,i%2?steel:jade,s*.92,2.88,Z+.29,g);
          mesh(new THREE.SphereGeometry(.128,8,6),dark,s*.92,3.17,Z+.29,g);
        }
      }
      // Curved gold bows, matching gunwales and handrails.
      for(const h of [.48,1.03]) {
        beam([s*1.86,h,3.52],[s*1.31,h,4.79],.065,h<1?cyan:gold,g);
        beam([s*1.31,h,4.79],[0,h,5.56],.065,h<1?cyan:gold,g);
      }
    }
    for(let i=0;i<5;i++){
      const w=3.36-i*.36;
      box(w,.12,5.56-i*.31,i===0?gold:jade,0,3.83+i*.092,-1.31,g);
    }
    box(2.53,.82,1.73,salon,0,2.99,2.04,g);
    box(2.74,.17,2.01,jade,0,3.51,2.04,g);
    box(2.78,.09,2.04,lampM,0,3.60,2.04,g);
    cyl(.068,1.42,brass,0,4.27,2.01,g);
    mesh(new THREE.SphereGeometry(.136,10,7),lampM,0,5,2.01,g);
    bake(g);
    return {g,x,z,heading};
  }
  const boats=[cruise(-24,-8,Math.atan2(48,8),1.84), cruise(24,-75,-Math.PI/2-.18,1.1)];
  const heroBoat = boats[0];
  // Two foam ribbons widen and gradually dissolve into the river behind the stern.
  const wake = new THREE.Group(); wake.userData.noMerge = true; scene.add(wake);
  const foam = texture(96, 256, (g, w, h) => {
    const taper = g.createLinearGradient(0, 0, w, 0);
    taper.addColorStop(0, 'rgba(174,217,234,0)');
    taper.addColorStop(.35, 'rgba(174,217,234,.38)');
    taper.addColorStop(.5, 'rgba(220,244,251,.88)');
    taper.addColorStop(.75, 'rgba(174,217,234,.26)');
    taper.addColorStop(1, 'rgba(174,217,234,0)');
    g.fillStyle = taper;
    for (let row = 0; row < h; row++) {
      const t = row / (h - 1);
      g.globalAlpha = Math.sin(t * Math.PI * .77) ** .63 * (.78 + .22 * Math.sin(t * 29)) * t ** .54;
      g.fillRect(0, row, w, 1);
    }
  });
  const foamMaterial = new THREE.MeshBasicMaterial({ map: foam, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const positions = [], uv = [], indices = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, center = side * (2.0 + 4.9 * t ** 1.35), width = .44 + .92 * t;
      positions.push(center - width, 0, -6.5 - 13 * t, center + width, 0, -6.5 - 13 * t);
      uv.push(0, t, 1, t);
      if (i < 12) { const j = i * 2; indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const trail = mesh(geometry, foamMaterial, 0, 0, 0, wake);
    trail.castShadow = trail.receiveShadow = false; noInk.push(trail);
  }
  for(const side of [-1,1]) {
    const quayLight=box(.23,.18,238,gold,side*42.1,1.32,-30);glow.push(quayLight);noInk.push(quayLight);
    const cyanEdge=box(.15,.12,236,cyan,side*42.0,.43,-30);glow.push(cyanEdge);noInk.push(cyanEdge);
  }


  // Visitors use the same articulated walk as the street. Concentrate them
  // on the landings that actually enter the camera frustum. Each pair keeps
  // their pace but has independent heel strikes and an occasional glance.
  const walkers = [];
  const lookouts = [];
  const shore = (x,z,y,yaw,speed,top,hairStyle,look,prop,bag) => {
    const guest=bankVisitor(x,z,yaw,y,{
      kind:'casual',speed,look,top,hairStyle,prop,bag,mask:false,
      scale:.938+.087*(.5+.5*Math.sin(x+z*2.3)),
      topLen:['jacket','coat','hoodie','jacket','cardigan'][walkers.length%5],
      bottom:['#3a3249','#303045','#5c4852','#243653'][walkers.length%4]
    });
    scene.add(guest.g);
    walkers.push(guest);
    if (!speed && prop!=='phone') guest.g.traverse(part=>{
      if(part.userData.head)lookouts.push({head:part,guest,yaw,lag:.17+.11*Math.sin(z*2+x)});
    });
  };
  for(const side of [-1,1]){
    const travel=side<0?1.21:1.09;
    const angle=-side*Math.PI/2;
    // The camera passes just above this landing. Leave the lamp bases at
    // x=17.5 and 31 clear by using two staggered lanes along the balustrade.
    shore(side*29.1,64.24,1.05,angle,travel,'#dc9762','bob',-.33*side,'coffee');
    shore(side*28.7,63.26,1.05,angle,travel,'#417c8e','short',.28*side,undefined,'backpack');
    shore(side*22.3,66.7,1.05,-angle,1.31,'#aa4852','pony',.21*side);
    const spot=side<0?21.6:25.8;
    shore(side*spot,62.28,1.05,-side*2.9,0,'#f2cb99','short',-.14*side,'photo');
    shore(side*(spot+1.03),62.44,1.05,-side*2.57,0,'#667197','bun',.31*side);
    // Walk parallel to the water, with separate paths for each direction.
    // The bridge occupies z=-39.5…-30.5 and the lamps run along x=±49.
    shore(side*45.1,side>0?1.3:7.2,.326,0,1.26,'#d78463','short',-.45*side,undefined,'backpack');
    shore(side*46.6,17.4,.326,Math.PI,1.08,'#dda54f','long',.38*side);
    shore(side*44.9,-22.3,.326,0,1.14,'#ac5466','bob',-.58*side);
    shore(side*46.7,-10.5,.326,Math.PI,1.32,'#698ab0','short',.43*side);
    shore(side*45.7,-54.7,.326,0,1.02,'#ac8d72','short',-.22*side);
    // Watch the approaching launch from the low brass platform, above the water.
    shore(side*38.36,25.4+side*.68,.872,-side*2.31,0,'#eeb681','pony',.18*side,'photo');
    shore(side*38.83,7.4,.872,-side*2.06,0,'#ca6162','short',-.12*side,'coffee');
  }
  label('海河夜游', 'HAIHE RIVER WALK', 4.8, 1.3, -48, 2.5, 16);

  const amb = new THREE.AmbientLight('#718CCE', .90); scene.add(amb);
  const sun = new THREE.DirectionalLight('#F5D1B8', 1.28);
  sun.position.set(-75, 95, 85); sun.target.position.set(0, 14, -35); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 100, bottom: -80, near: 1, far: 350 });
  sun.shadow.bias = -.0007; sun.shadow.normalBias = .08;

  const shots = {
    flat: { x: 0, y: 29, zf: -35, W: 110, fov: 2, H: 0, el: 0, yaw: 0, lay: 0, cs: 1 },
    deep: { x: 0, y: 29, zf: -35, W: 110, fov: 46, H: 0, el: 0, yaw: 0, lay: 0, cs: 1 },
    corner: { x: 0, y: 29, zf: -35, W: 112, fov: 46, H: 0, el: 3, yaw: 14, lay: 0, cs: 1 }
  };
  const probes = [];
  for (const x of [-50, -25.5, 0, 25.5, 50]) for (const z of [30, -35, -110]) probes.push(new THREE.Vector3(x, 0, z));
  probes.push(new THREE.Vector3(0, 56.5, -35), new THREE.Vector3(-25.5, 30.5, -35), new THREE.Vector3(25.5, 30.5, -35));
  function tick(ms) {
    const t = THREE.MathUtils.clamp((ms - 8000) / 1000, 0, 8);
    riverTime.value = t;
    ribbons.forEach((m,i)=>{const u=.5+.5*Math.cos(i*Math.PI/6-t*2.1);
      m.color.copy(beforeColour).lerp(afterColour,u).multiplyScalar(1.+1.6*u*u);});
    for(const car of traffic) car.vehicle.position.x=car.x+car.dir*t*4.65;
    wheel.rotation.z = -t * Math.PI * 34 / (8 * 180);
    cabins.forEach((g) => { g.rotation.z = -wheel.rotation.z; });
    boats.forEach((b, i) => {
      const along = t / 8;
      b.g.position.set(b.x + along * (i === 0 ? 48 : -26), Math.sin(t * 2.1 + i) * .055, b.z + along * (i === 0 ? 8 : -4.8));
      b.g.rotation.z = Math.sin(t * 1.7 + i) * .014;
    });
    wake.position.set(heroBoat.g.position.x, -.19, heroBoat.g.position.z);
    wake.rotation.y = heroBoat.heading;
    for (const person of walkers) person.update(t);
    // The head follows the moving boat with a delayed upward glance toward
    // the firework. Apply only after walkPose has reset the local rotations.
    for (const {head,guest,yaw,lag} of lookouts) {
      const {x,z}=guest.g.position;
      const bearing=Math.atan2(heroBoat.g.position.x-x,heroBoat.g.position.z-z)-yaw;
      const gaze=Math.atan2(Math.sin(bearing),Math.cos(bearing));
      const rise=Math.exp(-Math.pow((t-(x<0?1.67:2.07)-lag)/.63,2));
      head.rotation.y+=THREE.MathUtils.clamp(gaze,-.61,.61)*(.8-.49*rise);
      head.rotation.x-=.32*rise;
    }
  }
  tick(0);
  const motionAnchors = () => ({
    boat: heroBoat.g.localToWorld(new THREE.Vector3(0, 1.8, 0)),
    cabin: cabins[6].getWorldPosition(new THREE.Vector3())
  });
  return { scene, amb, sun, glow, noInk, tick, probes, shots, motionAnchors, artBackground:true, hero:new THREE.Vector3(0,30.5,-35) };
}
