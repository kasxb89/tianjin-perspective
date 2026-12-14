// A code-built architectural vignette of Jinwan Plaza and Jiefang Bridge.
// The waterfront is compressed for the perspective-illusion sequence, not a surveyed map.
export async function buildJinwanStage(THREE, ramp, bridgePassenger, bankVisitor) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#151633');
  const glow = [], noInk = [], materialCache = new Map();
  const stone = '#807C9A', trim = '#D4B386', steel = '#39788B', darkSteel = '#23354F';
  const mat = (color, emissive = null, intensity = 0) => {
    const key = `${color}:${emissive}:${intensity}`;
    if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshToonMaterial({
      color, gradientMap: ramp, ...(emissive ? { emissive, emissiveIntensity: intensity } : {})
    }));
    return materialCache.get(key);
  };
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  };
  const box = (w, h, d, material, x, y, z, parent = scene) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const cylinder = (r, h, material, x, y, z, parent = scene, segments = 12) => add(new THREE.CylinderGeometry(r, r, h, segments), material, x, y, z, parent);
  const beam = (a, b, width, material, parent = scene) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
    const mesh = add(new THREE.CylinderGeometry(width, width, direction.length(), 8), material, 0, 0, 0, parent);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  };
  const texture = (w, h, paint) => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    paint(canvas.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8;
    return tex;
  };
  const textPlate = (words, sub, w, h, x, y, z, rotation = 0, parent = scene) => {
    const tex = texture(1024, 256, (g, W, H) => {
      g.fillStyle = '#17374A'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#C3AA76'; g.lineWidth = 10; g.strokeRect(10, 10, W - 20, H - 20);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#F0D89C'; g.font = '700 113px "PingFang SC", "Microsoft YaHei", sans-serif'; g.fillText(words, W / 2, H * .43);
      g.fillStyle = '#D7DDDC'; g.font = '500 35px "PingFang SC", sans-serif'; g.fillText(sub, W / 2, H * .81);
    });
    const mesh = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }), x, y, z, parent);
    mesh.rotation.y = rotation; mesh.castShadow = false; glow.push(mesh); return mesh;
  };
  // Illustrated carved masonry supplies detail without crawling screen-space linework.
  const carvedMap=await new THREE.TextureLoader().loadAsync(new URL('./assets/jinwan-facade.png',import.meta.url).href);
  carvedMap.colorSpace=THREE.SRGBColorSpace;carvedMap.anisotropy=8;
  carvedMap.minFilter=THREE.LinearMipmapLinearFilter;
  const facadeMaterials=new Map();
  const facade=(columns,rows,color,seed=0)=> {
    const key=seed%2;
    if(!facadeMaterials.has(key))facadeMaterials.set(key,new THREE.MeshBasicMaterial({map:carvedMap,color:key?'#E2DEEF':'#FFFFFF'}));
    return facadeMaterials.get(key);
  };
  const roof = (w, d, h, x, y, z, material) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(-w * .34, h); shape.lineTo(w * .34, h); shape.lineTo(w / 2, 0); shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    return add(geometry, material, x, y, z - d / 2);
  };

  // Calm, large-scale water colour. There are no animated noise textures or tiny white wave lines.
  const waterMap = texture(1024, 1024, (g, W, H) => {
    g.fillStyle = '#264D63'; g.fillRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#2F5C73'); grad.addColorStop(1, '#193B51');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (let j = 0; j < 12; j++) {
      g.fillStyle = j % 2 ? 'rgba(154,171,164,.05)' : 'rgba(128,172,189,.07)';
      g.fillRect(70 + (j % 3) * 80, j * 85 + 25, W * .7, 13);
    }
  });
  const water = add(new THREE.PlaneGeometry(160, 240), new THREE.MeshToonMaterial({ map: waterMap, gradientMap: ramp, color: '#91AAB5' }), 0, -.3, -8);
  water.rotation.x = -Math.PI / 2; water.castShadow = false;
  const paving = mat('#8E968F'), quay = mat('#776F63'), cap = mat('#B4AF9D');
  box(108, 1.0, 26, quay, 0, -.55, -39);
  box(108, .26, 26, paving, 0, .08, -39);
  box(108, .4, .8, cap, 0, .2, -25.8);
  for (const side of [-1, 1]) {
    box(23, .95, 115, quay, side * 36, -.6, 25);
    box(23, .22, 115, paving, side * 36, -.02, 25);
    box(.8, .48, 115, cap, side * 24.8, .08, 25);
    // Quiet paving strips, broad enough to retain a stable pixel footprint through the long lens.
    for (let j = 0; j < 8; j++) box(19.6, .035, .2, mat('#777F7C'), side * 36.7, .12, -20 + j * 13);
  }

  // Jinwan's European ensemble: a long colonnade and red-brown mansard roof with a central pavilion.
  const roofMat = mat('#293752'), pale = mat(stone), cream = mat(trim), shadow = mat('#474565');
  const buildings = [[-37, -40, 20, 13, 16], [-15, -40, 22, 13, 19], [11, -41, 27, 15, 21], [38, -43, 22, 13, 18]];
  for (let index = 0; index < buildings.length; index++) {
    const [x, z, w, d, h] = buildings[index];
    const face = facade(Math.round(w / 3.8), 3, index % 2 ? '#90899D' : '#767A94', index);
    const sideFace = facade(3, 3, '#686B88', index + 1);
    box(w, h - 4.3, d, [sideFace, sideFace, pale, pale, face, face], x, 4.3 + (h - 4.3) / 2, z);
    box(w, 4.3, d, shadow, x, 2.15, z);
    for (let k = 0; k < Math.round(w / 3.7); k++) {
      const xx = x - w / 2 + (k + .5) * w / Math.round(w / 3.7);
      box(2.55, 3.1, .16, mat('#F6BE78', '#E2A464', .65), xx, 1.9, z + d / 2 + .12);
      cylinder(.24, 4.2, cream, xx - 1.55, 2.1, z + d / 2 + 1.5);
      box(.9, .25, .9, cream, xx - 1.55, .22, z + d / 2 + 1.5);
      box(.8, .26, .8, cream, xx - 1.55, 4.12, z + d / 2 + 1.5);
    }
    for (const yy of [4.3, h * .54, h + .1]) box(w + .6, .35, d + .7, cream, x, yy, z);
    roof(w + .9, d + .9, 3.1, x, h + .27, z, roofMat);
    // Dormer windows and chimneys are coarse silhouettes rather than fine patterned noise.
    for (const offset of [-.28, .28]) {
      box(2.8, 1.9, 1.0, pale, x + w * offset, h + 1.6, z + d / 2 - 1.3);
      box(1.6, 1.25, .13, mat('#A3B9BF'), x + w * offset, h + 1.6, z + d / 2 - .7);
      roof(3.2, 1.3, .7, x + w * offset, h + 2.55, z + d / 2 - 1.2, roofMat);
    }
  }
  const pavilionX = 8, pavilionZ = -31.3;
  box(10.4, 1.0, 6, cream, pavilionX, .55, pavilionZ);
  for (const dx of [-4.2, -1.4, 1.4, 4.2]) {
    cylinder(.36, 8.0, cream, pavilionX + dx, 4.8, pavilionZ + 2.4, scene, 16);
    box(.95, .4, .95, cream, pavilionX + dx, 8.65, pavilionZ + 2.4);
  }
  box(11.2, .7, 6.6, cream, pavilionX, 9.15, pavilionZ);
  roof(11.8, 7.1, 2.3, pavilionX, 9.55, pavilionZ, roofMat);
  textPlate('津湾广场', 'JINWAN PLAZA · HAIHE', 12, 2.35, 8, 12.0, -25.9);
  // A modest clock turret gives the skyline a recognisable old-city cadence.
  box(6.4, 6.8, 6.4, pale, -16, 23.6, -39.3);
  box(6.9, .5, 6.9, cream, -16, 27.3, -39.3);
  const clockTex = texture(512, 512, (g, W, H) => {
    g.fillStyle = '#E8D9BA'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#405568'; g.lineWidth = 15; g.beginPath(); g.arc(W / 2, H / 2, W * .39, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 12; g.beginPath(); g.moveTo(W * .5, H * .5); g.lineTo(W * .5, H * .22); g.moveTo(W * .5, H * .5); g.lineTo(W * .71, H * .58); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(W * .5 + Math.sin(a) * W * .32, H * .5 - Math.cos(a) * H * .32); g.lineTo(W * .5 + Math.sin(a) * W * .36, H * .5 - Math.cos(a) * H * .36); g.stroke(); }
  });
  add(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: clockTex }), -16, 24.0, -35.95);
  const dome = add(new THREE.SphereGeometry(4.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#375E6A'), -16, 27.5, -39.3);
  dome.scale.y = .85;
  cylinder(.14, 2.2, cream, -16, 32.1, -39.3);

  // The detailed painted financial district supplies the distant skyline.

  // The Jiefang Bridge is the foreground depth ruler: steel deck, stone piers and large Warren trusses.
  const bridgeZ = -7, deckY = 1.55, steelMat = mat(steel), steelDark = mat(darkSteel);
  box(53, .75, 7.8, steelDark, 0, deckY - .3, bridgeZ);
  box(52.4, .18, 7.3, mat('#92958A'), 0, deckY + .13, bridgeZ);
  for (const xx of [-25, 25]) {
    box(3.8, 2.5, 10, mat('#8D8C7E'), xx, -.2, bridgeZ);
    box(4.4, .55, 10.8, mat('#B9B4A2'), xx, 1.05, bridgeZ);
  }
  const xs = [-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5, 26];
  for (const side of [-1, 1]) {
    const zz = bridgeZ + side * 3.65;
    beam([-26, deckY + .5, zz], [26, deckY + .5, zz], .3, steelMat);
    beam([-26, 7.4, zz], [26, 7.4, zz], .3, steelMat);
    for (let k = 0; k < xs.length; k++) {
      beam([xs[k], deckY + .55, zz], [xs[k], 7.4, zz], .22, steelMat);
      if (k < xs.length - 1) beam([xs[k], k % 2 ? 7.4 : deckY + .55, zz], [xs[k + 1], k % 2 ? deckY + .55 : 7.4, zz], .25, steelMat);
    }
    // A solid kerb and sparse uprights hold up at a telephoto pixel scale.
    beam([-26, deckY + .75, zz], [26, deckY + .75, zz], .18, mat('#D0BC8B'));
    for (let k = 0; k < 9; k++) cylinder(.16, .9, steelDark, -26 + k * 6.5, deckY + .45, zz);
  }
  for (const xx of [-26, -13, 0, 13, 26]) beam([xx, 7.4, bridgeZ - 3.65], [xx, 7.4, bridgeZ + 3.65], .22, steelMat);
  textPlate('解放桥', 'JIEFANG BRIDGE', 8.5, 1.55, 0, 6.3, bridgeZ + 4.05);

  const lamp = (x, z, height = 5.3) => {
    const bronze = mat('#4C5C5C'), warm = mat('#FFD78F', '#FFC365', 1.15);
    cylinder(.15, height, bronze, x, height / 2, z);
    cylinder(.34, .4, bronze, x, .2, z);
    box(.85, .18, .85, bronze, x, height, z);
    box(.65, .85, .65, warm, x, height + .46, z);
    box(.9, .18, .9, bronze, x, height + .98, z);
    const crown = add(new THREE.ConeGeometry(.63, .45, 4), bronze, x, height + 1.27, z); crown.rotation.y = Math.PI / 4;
  };
  const railing = (side, z0, z1) => {
    const x = side * 25.7, metal = mat('#607A7D');
    beam([x, .55, z0], [x, .55, z1], .13, metal); beam([x, 1.6, z0], [x, 1.6, z1], .15, metal);
    for (let z = z0; z <= z1 + .01; z += 6) cylinder(.16, 1.65, metal, x, .83, z);
  };
  for (const side of [-1, 1]) {
    railing(side, 1, 58); railing(side, -23, -13);
    for (const z of [-19, 6, 22, 39, 57]) lamp(side * 28.4, z);
    for (const z of [3, 26, 48]) {
      box(4.3, .35, 1.6, mat('#A1947D'), side * 32, .35, z);
      box(4.7, .2, 1.9, mat('#B9AF96'), side * 32, .63, z);
      for (const dx of [-1.5, -.5, .5, 1.5]) add(new THREE.SphereGeometry(.68, 10, 8), mat('#355C4F'), side * 32 + dx, 1.15, z);
      box(3.3, .2, .65, mat('#8E7155'), side * 35.5, .55, z + 2.7);
      for (const dz of [-.1, .35]) for (const dx of [-1.25, 1.25]) box(.18, .55, .18, mat('#4F5A59'), side * 35.5 + dx, .25, z + 2.7 + dz);
    }
  }
  for (const x of [-41, -27, -1, 24, 43]) lamp(x, -26.5, 4.6);

  const crossing=[];
  for (const [startX,travel,color] of [[-17,10.4,'#BA485A'],[-15.5,10.8,'#EDB55A'],[4,10.2,'#3892A4'],[6,10.8,'#B64152']]){
    const person=bridgePassenger(startX,bridgeZ+2.94,color,travel);
    scene.add(person.g);crossing.push(person);
  }

  // Walkable surfaces have four different elevations. The same rig as the
  // bridge crossing handles foot contact, carry poses and shoulder movement.
  const visitors=[],spectators=[];
  function shore(x,z,floor,yaw,speed,top,hairStyle,look,prop,bag){
    const i=visitors.length;
    const guest=bankVisitor(x,z,yaw,floor,{
      kind:'casual',top,mask:false,hairStyle,speed,look,prop,bag,
      scale:.936+.086*(.5+.5*Math.cos(z*3.91+x)),
      bottom:['#2a2944','#5e4d54','#383147','#35475b'][i%4],
      topLen:['hoodie','jacket','coat','cardigan','jacket'][i%5]
    });
    visitors.push(guest);
    scene.add(guest.g);
    if(!speed&&prop!=='phone')guest.g.traverse(part=>{
      if(part.userData.head)spectators.push({head:part,x,z,yaw,lag:.24+.15*Math.sin(x+z)});
    });
  }
  for(const side of [-1,1]){
    // The inland promenade is behind the landing. Keep clear of the lamp
    // bases at x=28.4 and of the raised roadway at z=-7.
    shore(side*27.01,5.3+side*.9,.096,0,1.15,'#bd635e','long',-.48*side);
    shore(side*29.68,18.5,.096,Math.PI,1.24,'#d5a361','short',.37*side,undefined,'backpack');
    shore(side*27.38,-22.7,.096,0,1.02,'#457487','bob',-.51*side);
    shore(side*26.44,-16.5,.096,-side*1.32,0,'#bd5161','short',-.25*side,'photo');
  }
  // A pair walking in front of the colonnade, passing two other groups.
  // Leave the projecting pavilion between x=2.8 and 13.2 unobstructed.
  shore(-24.1,-28.85,.213,Math.PI/2,1.17,'#9c4959','short',-.43);
  shore(-25.0,-29.82,.213,Math.PI/2,1.17,'#d79969','bob',.37,'coffee');
  shore(-7.2,-27.44,.213,-Math.PI/2,1.07,'#4b7d8a','pony',.26);
  shore(26.2,-28.4,.213,-Math.PI/2,1.21,'#af7255','short',.27,undefined,'backpack');
  shore(2.2,-27.73,.213,.21,0,'#cd9a65','long',.14,'photo');
  shore(1.21,-27.68,.213,.63,0,'#697893','short',.33);
  shore(15.8,-27.13,.213,-.39,0,'#e7b88b','bun',-.25,'phone');

  // The lit excursion boat crosses the open foreground channel.
  const boat = new THREE.Group(); boat.userData.noMerge = true; scene.add(boat);
  const hull = new THREE.Shape(); hull.moveTo(-1.7, -4.7); hull.lineTo(1.7, -4.7); hull.lineTo(1.9, 2.9); hull.quadraticCurveTo(0, 6.5, -1.9, 2.9); hull.closePath();
  const hullMesh = add(new THREE.ExtrudeGeometry(hull, { depth: 1.36, bevelEnabled: false }), mat('#772A36'), 0, -.41, 0, boat); hullMesh.rotation.x = -Math.PI / 2;
  box(3.1, .18, 8, mat('#D0BA8B'), 0, 1.02, -.2, boat);
  box(2.65, 1.65, 4.4, mat('#D8C4A0'), 0, 1.92, -.8, boat);
  box(2.95, .25, 4.8, mat('#3D5B69'), 0, 2.88, -.8, boat);
  const cabinGlass = new THREE.MeshBasicMaterial({ color: '#FFC779' });
  // Lit saloon windows are painted on both sides. Mipmapped silhouettes stay stable
  // while the moving launch turns from broadside toward the viewer.
  const saloon = new THREE.MeshBasicMaterial({ map:texture(1024,256,(g,w,h)=>{
    const light=g.createLinearGradient(0,0,0,h);
    light.addColorStop(0,'#FFF2CB'); light.addColorStop(.8,'#F59657'); light.addColorStop(1,'#AB5651');
    g.fillStyle=light; g.fillRect(0,0,w,h);
    // Warm backlight: passengers sit in pairs, look out or raise a phone.
    for(const [i,x]of [61,174,343,424,616,803,911].entries()){
      const h=[128,151,135,127,156,152,135][i], f=i%2?-1:1;
      g.save();g.translate(x,h);g.scale(f,1);g.rotate((i%3-1)*.12);
      const paint=['#3e2b43','#754047','#552740','#34354b'][i%4];g.fillStyle=paint;
      const O=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();};
      O(-2,106,48,69);O(-8,62,41,26);O(-1,30,13,24);O(0,1,21,27);O(-7,-9,23,20);O(18,4,5,4);
      if(i===2||i===5){O(-21,-16,13,14);O(-24,7,9,20);}
      if(i===0||i===4){O(20,-15,19,5);}
      if(i===3||i===6){O(28,79,13,42,-.7);O(55,61,9,45,.44);g.fillRect(65,-1,13,32);g.fillStyle='#9ccad4';g.fillRect(67,1,7,24);}
      g.restore();
    }
    g.fillStyle='#573434';
    for(let j=0;j<5;j++)g.fillRect(j*252,0,17,h);
    g.fillRect(0,58,w,13);
  })});
  for (const side of [-1, 1]) {
    const panel=add(new THREE.PlaneGeometry(4.15,1.08),saloon,1.34*side,2,-.8,boat);
    panel.rotation.y=side*Math.PI/2;
    const life=add(new THREE.TorusGeometry(.31,.091,8,24), mat('#F65A36','#E84121',.35),side*1.58,1.58,2.74,boat);
    life.rotation.y=Math.PI/2;
    for(const dz of [-.31,.31])box(.20,.16,.18,cream,side*1.58,1.58,2.74+dz,boat);
    box(.13,.15,4.94,cabinGlass,side*1.5,2.92,-.8,boat);
    box(.19,.51,5.3,mat('#0C4859'),side*1.52,3.21,-.8,boat);
    textPlate('海 河 游 船','HAIHE RIVER CRUISE',3.55,.56,1.63*side,3.2,-.8,side*Math.PI/2,boat);
  }
  box(3.36,.18,5.75,mat('#833132'),0,3.55,-.8,boat);
  box(3.51,.11,6.01,cabinGlass,0,3.67,-.8,boat);
  box(2.73,.18,5.55,mat('#17435F'),0,3.79,-.8,boat);
  cylinder(.085,1.16,cream,0,4.37,.05,boat);
  box(.95,.22,.28,cream,0,4.83,.05,boat);
  add(new THREE.SphereGeometry(.15,10,7),cabinGlass,0,5.13,.05,boat);
  for(const x of [-.72,.72]){
    box(.99,.84,.13, saloon,x,2.03,-3.03,boat);
    box(.36,.24,.23, cabinGlass, x,1.31,-3.68,boat);
  }
  box(2.0, 1.0, .16, cabinGlass, 0, 2.0, 1.48, boat);
  for (const side of [-1, 1]) {
    box(.11, .18, 7.6, cabinGlass, side * 1.61, .92, -.1, boat);
    beam([side * 1.5, 1.45, -4], [side * 1.5, 1.45, 3.5], .065, mat('#D8C6A5'), boat);
    for (const z of [-4, 0, 3.5]) cylinder(.11, .6, mat('#D8C6A5'), side * 1.5, 1.16, z, boat);
  }
  const wakeMaterial = new THREE.ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 wakeUV;
      varying float worldX;
      void main() {
        wakeUV = uv;
        vec4 world = modelMatrix * vec4(position, 1.);
        worldX = world.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 wakeUV;
      varying float worldX;
      uniform float seconds;
      void main() {
        float back = 1. - wakeUV.y;
        float side = abs(wakeUV.x - .5);
        float wing = .07 + .25 * back;
        float feather = .027 + .055 * back;
        float foam = 1. - smoothstep(0., feather, abs(side - wing));
        float wash = (1. - smoothstep(.01, .12 + .19 * back, side)) * .19;
        float ripples = .76 + .24 * cos(back * 34. - seconds * 8. - side * 12.);
        float bank = 1. - smoothstep(23.0, 24.45, abs(worldX));
        float alpha = (foam * ripples + wash) * (1. - smoothstep(.23, 1., back)) * bank;
        gl_FragColor = vec4(.34, .69, .79, alpha * .51);
      }`
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(13, 14), wakeMaterial);
  wake.rotation.x = -Math.PI / 2;
  wake.userData.noMerge = true;
  scene.add(wake);
  // Architectural illumination follows physical ledges; substantial bands survive the compressed lens.
  const gilt = new THREE.MeshBasicMaterial({ color: '#FFC57F' });
  const cyan = new THREE.MeshBasicMaterial({ color: '#61BED5' });
  const accent = (w,h,d,material,x,y,z) => {
    const m=box(w,h,d,material,x,y,z); m.castShadow=m.receiveShadow=false; glow.push(m); return m;
  };
  // Brass gallery lamps, carved landing stages and route boards frame the
  // compressed opening. Their positions are staggered so the lens passes each
  // successive row before settling close to the bridge.
  const bronze=mat('#294650'), brass=mat('#C58643','#FFB976',.15), wine=mat('#853244');
  const ivory=new THREE.MeshBasicMaterial({color:'#FFE4AE'});
  const lantern=(x,y,z,scale=1)=>{
    const post=new THREE.Group();scene.add(post);post.position.set(x,y,z);post.scale.setScalar(scale);
    cylinder(.37,.7,bronze,0,.35,0,post);
    add(new THREE.CylinderGeometry(.125,.255,4.8,10),bronze,0,3.1,0,post);
    for(const [h,r] of [[.75,.32],[1.08,.26],[4.59,.22],[5.52,.26]])cylinder(r,.13,brass,0,h,0,post);
    for(const s of [-1,0,1]){
      const offset=s*.82, level=s?5.24:5.97;
      if(s)beam([0,4.37,0],[offset,level-.3,0],.095,bronze,post);
      cylinder(.1,.58,bronze,offset,level-.28,0,post);
      cylinder(.34,.13,brass,offset,level,0,post);
      add(new THREE.CylinderGeometry(.39,.26,.89,6),ivory,offset,level+.48,0,post);
      add(new THREE.ConeGeometry(.52,.43,6),bronze,offset,level+1.11,0,post);
      add(new THREE.SphereGeometry(.104,8,6),brass,offset,level+1.38,0,post);
    }
  };
  const bannerMaterials=['海河夜游','津湾广场'].map((title,n)=>new THREE.MeshBasicMaterial({
    map:texture(256,1024,(g,w,h)=>{
      const gradient=g.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,n?'#156072':'#AC253F');gradient.addColorStop(1,n?'#09253B':'#551035');
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
      g.lineWidth=5;g.strokeStyle='#FCD98D';g.strokeRect(14,14,w-28,h-28);
      g.fillStyle='#FFE6A9';g.textAlign='center';g.font='700 141px "PingFang SC", sans-serif';
      [...title].forEach((word,i)=>g.fillText(word,w*.5,211+i*180));
      for(let j=0;j<3;j++){g.beginPath();g.moveTo(32,868+j*33);g.bezierCurveTo(87,827+j*33,152,923+j*33,224,866+j*33);g.stroke();}
    })
  }));
  const routeBanner=(x,y,z,n)=>{
    const sign=add(new THREE.PlaneGeometry(1.13,4.35),bannerMaterials[n],x,y,z);
    sign.castShadow=false;
    for(const h of [-2.2,2.2])box(1.8,.1,.11,brass,x,y+h,z);
  };
  for(const side of [-1,1]){
    const s=side, near=s*15.8;
    box(9.8,1.1,23,quay,s*20.55,.15,29.5);
    box(10,.28,23.4,cap,s*20.55,.76,29.5);
    box(4.9,.45,13,quay,s*22.1,.24,11.5);
    box(5.1,.2,13,cap,s*22.1,.55,11.5);
    for(let j=0;j<2;j++){
      const x=j?s*19.85:near, z0=j?5.5:18.6, z1=j?17.5:40.6, base=j?.63:.86;
      for(const y of [.38,1.12])beam([x,y+base,z0],[x,y+base,z1],.085,bronze);
      for(let z=z0;z<=z1;z+=2){
        cylinder(.095,1.29,bronze,x,.62+base,z);
        cylinder(.14,.16,brass,x,1.30+base,z);
      }
      accent(.15,.16,z1-z0,gilt,x-s*.26,base-.19,(z0+z1)*.5);
    }
    for(const [x,z] of [[16.7,s<0?27:20],[16.7,32],[16.7,40],[21.6,6.5]]){
      const ht=z>18?.9:.65;
      lantern(s*x,ht,z,1.23);
      if(z===20||z===27||z===40)routeBanner(s*(x+.83),ht+3.36,z,s>0?1:0);
    }
    // Mixed groups replace the rigid row by the railing. The narrow route
    // between lanterns and ticket offices is only wide enough for one lane.
    const approach=s<0;
    const lane=approach?0:Math.PI;
    const first=approach?24.16:33.95;
    const speed=approach?1.32:1.11;
    shore(s*18.21,first,.903,lane,speed,'#d56049','short',approach?.32:-.31,undefined,'backpack');
    shore(s*18.04,first+(approach?-1.18:1.31),.903,lane,speed,'#ddaf72','pony',approach?-.27:.25,'coffee');
    const lookoutZ=approach?22.67:26.31;
    shore(s*16.62,lookoutZ,.903,-s*2.39,0,'#548f95','bob',-.19*s,'photo');
    shore(s*16.85,lookoutZ+1.05,.903,-s*2.16,0,'#dec48d','short',.27*s);
    shore(s*16.56,36.65+s*.7,.903,-s*2.55,0,'#984960','long',.25*s,'coffee');
    // Separate walkers on the lower landing, clear of its front lamp.
    shore(s*22.83,approach?6.67:16.53,.653,lane,1.09,'#bb6c4e','short',.26*s);
    shore(s*20.63,12.95+s*1.91,.653,-s*1.95,0,'#d4946b','bun',.16*s,'photo');
    for(const z of [24,36]) {
      box(2.05,.58,3.15,quay,s*20.6,1.19,z);
      for(let i=0;i<3;i++) add(new THREE.SphereGeometry(.75,10,6),mat('#355C4F'),s*20.6,1.73,z+i-1);
    }
    // Painted passenger ferry ticket kiosks, at opposite ends of the quay.
    const kx=s*21.75, kz=s===1?32:26;
    box(5.3,3.55,4.2,bronze,kx,2.68,kz);
    for(const dx of [-1.5,0,1.5])box(1.35,1.66,.15,saloon,kx+dx,2.78,kz+2.11);
    for(const dz of [-1.15,.08,1.31])box(.15,1.75,1.1,saloon,kx-s*2.65,2.78,kz+dz);
    box(6.1,.27,5.1,wine,kx,4.45,kz);
    roof(6.1,5.1,1.55,kx,4.59,kz,roofMat);
    accent(6.15,.14,5.16,gilt,kx,4.45,kz);
    textPlate(s===1?'滨水码头':'海河游船',s===1?'HAIHE PIER':'RIVER CRUISE',5.1,1.17,kx,5.1,kz+2.64);
    for(const x of [13,19.5])lantern(s*x,7.55,bridgeZ+3.65,.51);
    lantern(s*26,7.55,bridgeZ-3.65,.55);
    for (const x of [28,39]) {
      box(11,.23,7.35,mat('#636670'),s*x,deckY+.105,bridgeZ);
      for(const z of [-3.5,3.5])box(11,.25,.33,cap,s*x,deckY+.32,bridgeZ+z);
    }
    box(18,1.9,7.15,quay,s*35,.71,bridgeZ);
  }
  for(let x=-42;x<44;x+=4)box(2.2,.04,.15,cream,x,1.79,bridgeZ);
  // Rounded fasteners, stepped beam caps and bolted gussets break up the
  // silhouette of both trusses without introducing screen-space hairlines.
  for(const x of xs){
    for(const y of [2.34,7.3]){
      box(.85,.69,.24,steelDark,x,y,bridgeZ+3.95);
      for(const dx of [-.25,.25])for(const dy of [-.17,.17]){
        const rivet=cylinder(.065,.12,brass,x+dx,y+dy,bridgeZ+4.09,scene,8);
        rivet.rotation.x=Math.PI/2;
      }
    }
    if(x<26)for(let j=1;j<5;j++)box(.11,.76,.14,steelMat,x+j*1.3,2.05,bridgeZ+3.88);
  }
  for (const [x,z,w,d,h] of buildings) {
    for (const y of [4.35,h*.54,h+.18]) accent(w+.9,.13,d+.95,gilt,x,y,z);
    // Corner piers, engaged columns and projecting lintels give the facade a real spatial rhythm.
    for (const side of [-1,1]) {
      box(.7,h-4.2,.9,cream,x+side*(w/2-.35),(h+4.2)/2,z+d/2+.48);
      box(1.05,.5,1.3,cream,x+side*(w/2-.35),h-.1,z+d/2+.48);
    }
    for (let j=0;j<Math.round(w/3.7);j++) {
      const xx=x-w/2+(j+.5)*w/Math.round(w/3.7);
      const front=z+d/2;
      box(2.15,2.39,.12,saloon,xx,1.69,front+.25);
      box(.15,2.59,.21,bronze,xx,1.66,front+.36);
      const awning=box(2.89,.24,1.61,j%3?wine:bronze,xx,3.54,front+1.04);
      awning.rotation.x=.28;
      box(2.94,.26,.15,j%3?wine:bronze,xx,3.21,front+1.83);
      accent(2.9,.085,.14,gilt,xx,3.05,front+1.83);
      box(2.2,.2,.75,cream,xx,h*.74,z+d/2+.35);
      box(.22,2.5,.25,cream,xx-1.2,h*.76,z+d/2+.4);
      box(.22,2.5,.25,cream,xx+1.2,h*.76,z+d/2+.4);
      // Roof balustrade, dormer pediments and softly lit attic windows.
      box(.25,.7,.3,cream,xx,h+.6,z+d/2+.35);
      accent(1.5,.8,.1,gilt,xx,h+1.65,z+d/2-.65);
    }
    accent(w*.67,.16,.18,gilt,x,h+3.32,z+d/2+.52);
    for(const dx of [-.24,0,.24]) {
      const xx=x+w*dx,zz=z+d/2+.53;
      box(2.1,1.72,.36,cream,xx,h+1.61,zz);
      box(1.62,1.31,.39,saloon,xx,h+1.6,zz+.035);
      box(.12,1.37,.15,bronze,xx,h+1.6,zz+.25);
      roof(2.41,.9,.54,xx,h+2.49,zz,roofMat);
    }
    // Roof corner urns are boldly shaped, not thin silhouettes.
    for (const side of [-1,1]) {
      cylinder(.42,.55,cream,x+side*(w*.43),h+1.1,z+d/2-.1);
      add(new THREE.SphereGeometry(.47,10,7),cream,x+side*w*.43,h+1.65,z+d/2-.1);
    }
  }
  // Copper dome and lit drum crown the central silhouette.
  const crown = add(new THREE.TorusGeometry(4.18,.16,8,48),gilt,-16,27.65,-39.3); crown.rotation.x=Math.PI/2; crown.castShadow=false;
  glow.push(crown);
  for(const side of [-1,1]) {
    accent(51.5,.12,.16,cyan,0,7.55,bridgeZ+side*3.65);
    accent(51.5,.12,.16,gilt,0,deckY+.66,bridgeZ+side*3.78);
    accent(.2,.18,105,gilt,side*25.3,.45,25);
  }
  // A gold taxi crosses the camera-facing lane, with oncoming traffic in the far lane.
  const cars=[];
  for (const [index, paint] of ['#F5B933', '#73CBDD'].entries()) {
    const car = new THREE.Group();
    car.userData.noMerge = true;
    scene.add(car);
    cars.push(car);
    const body = mat(paint, paint, .15), windows = mat('#243650'), rubber = mat('#1D2334');
    box(4.25, .66, 1.55, body, 0, 2.2, 0, car);
    const cabin = new THREE.Shape();
    cabin.moveTo(-1.52, 0);
    cabin.lineTo(-1.04, .63);
    cabin.lineTo(.54, .63);
    cabin.lineTo(1.19, 0);
    cabin.closePath();
    add(new THREE.ExtrudeGeometry(cabin, { depth: 1.34, bevelEnabled: false }), windows, 0, 2.52, -.67, car);
    box(1.65, .13, 1.39, body, -.27, 3.16, 0, car);
    if (index === 0) box(.55, .24, .54, gilt, -.24, 3.32, 0, car);
    for (const dx of [-1.37, 1.3]) for (const dz of [-.78, .78]) {
      const wheel = add(new THREE.CylinderGeometry(.36, .36, .19, 12), rubber, dx, 1.86, dz, car);
      wheel.rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      const head = box(.18, .24, .38, gilt, 2.12, 2.27, side * .61, car);
      const tail = box(.17, .20, .35, mat('#D94C55', '#F75661', .7), -2.12, 2.3, side * .62, car);
      head.castShadow = tail.castShadow = false;
      box(1.16, .22, .035, mat('#F5E8CA'), -.15, 2.29, side * .785, car);
    }
  }
  // The sightseeing bus and the taxis keep their lane and separation for the full shot.
  const bus=new THREE.Group(); bus.userData.noMerge=true; scene.add(bus);
  const enamel=mat('#CF3047','#D23231',.22), glass=mat('#193455'), tyre=mat('#1D2334');
  box(9.45,1.15,2.22,enamel,0,2.68,0,bus);
  box(9.3,1.54,2.14,glass,0,3.83,0,bus);
  box(9.36,.22,2.16,cream,0,4.66,0,bus);
  box(5.1,.2,1.47,steelDark,-.53,4.85,0,bus);
  box(9.45,.22,2.25,cream,0,3.16,0,bus);
  for(const s of [-1,1]){
    box(9.25,.115,.12,gilt,0,4.53,s*1.09,bus);
    for(const dx of [-2.94,2.98]){
      const tyreMesh=cylinder(.53,.27,tyre,dx,2.28,s*1.06,bus,16);
      tyreMesh.rotation.x=Math.PI/2;
      const rim=cylinder(.29,.29,cream,dx,2.28,s*1.08,bus,12);
      rim.rotation.x=Math.PI/2;
    }
    for(let j=0;j<4;j++)box(1.96,1.08,.075,saloon,-3.4+j*2.21,3.88,s*1.08,bus);
    box(.1,.29,.56,s===1?ivory:enamel,s*4.74,2.55,.71,bus);
    box(.1,.29,.56,s===1?ivory:enamel,s*4.74,2.55,-.71,bus);
    textPlate('天津观光','TIANJIN CITY TOUR',3.93,.76,0,2.68,s*1.13,s===1?0:Math.PI,bus);
    box(.2,.31,2.25,cream,s*4.71,2.08,0,bus);
  }
  box(.1,1.03,1.94,saloon,4.65,3.82,0,bus);
  const taxi2=cars[1].clone();scene.add(taxi2);
  // Project a few broad, travelling reflections onto the river. Derivatives
  // attenuate the smaller waves while the camera is still on the long lens.
  const waterTime={value:0}, launchXZ={value:new THREE.Vector2()};
  water.material.onBeforeCompile=shader=>{
    shader.uniforms.riverTime=waterTime;
    shader.uniforms.launchXZ=launchXZ;
    shader.fragmentShader='uniform float riverTime; uniform vec2 launchXZ;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec2 riverP = (vMapUv - .5) * vec2(160., -240.) - vec2(0.,8.);
      float tFlow=riverTime;
      float slowWave=sin(riverP.y*2.14 + riverP.x*.37 + tFlow*1.9);
      float smallWave=sin(riverP.y*5.51 - tFlow*3.6 + sin(riverP.x*.81 + tFlow*.8));
      float band=(.55+.24*slowWave+.21*smallWave)*(1.-smoothstep(.22,1.6,fwidth(riverP.y)));
      float col=abs(abs(riverP.x+.32*slowWave+.18*smallWave)-13.);
      float postLight=exp(-col*1.8)*exp(-.078*abs(riverP.y+3.4));
      float deckLight=exp(-abs(riverP.y+3.35)*.23);
      vec2 trail=riverP-launchXZ;
      float ferryLight=exp(-.15*pow(abs(trail.x+.37*slowWave+.2*smallWave),2.)-.28*abs(trail.y-1.1));
      outgoingLight += band * (vec3(.72,.36,.095)*(postLight+.68*ferryLight) + vec3(.025,.083,.138)*deckLight);
      #include <opaque_fragment>`);
  };
  const tick = (ms) => {
    const seconds = THREE.MathUtils.clamp((ms - 16000) / 1000, 0, 8);
    const progress = seconds / 8;
    const boatYaw = Math.atan2(28, -1.2);
    boat.position.set(14 - 28 * progress, -.04 + .045 * Math.sin(seconds * 3.0), .9 + 1.2 * progress);
    waterTime.value=seconds;
    launchXZ.value.set(boat.position.x,boat.position.z);
    boat.rotation.set(.018 * Math.sin(seconds * 3.0), boatYaw, .025 * Math.sin(seconds * 2.5));
    wake.position.set(boat.position.x + 11.4 * Math.sin(boatYaw), -.245,
                      boat.position.z + 11.4 * Math.cos(boatYaw));
    wake.rotation.set(-Math.PI / 2, 0, boatYaw);
    wakeMaterial.uniforms.seconds.value = seconds;
    cars[0].position.set(-23 + 46 * progress, 0, bridgeZ + 1.79);
    cars[1].position.set(23 - 46 * progress, 0, bridgeZ - 1.46);
    cars[1].rotation.y = Math.PI;
    bus.position.set(-33+46*progress,0,bridgeZ+1.37);
    taxi2.position.set(34-46*progress,0,bridgeZ-1.46);
    taxi2.rotation.y=Math.PI;
    crossing.forEach(person=>person.update(seconds));
    for(const visitor of visitors)visitor.update(seconds);
    for(const {head,x,z,yaw,lag} of spectators){
      const bearing=Math.atan2(boat.position.x-x,boat.position.z-z)-yaw;
      const gaze=Math.atan2(Math.sin(bearing),Math.cos(bearing));
      // Some watch the ferry, others look up toward the burst on their side.
      const burst=x<0?1.67:2.12;
      const rise=z>0?Math.exp(-Math.pow((seconds-burst-lag)/.67,2)):0;
      head.rotation.y+=THREE.MathUtils.clamp(gaze,-.63,.63)*(.87-.52*rise);
      head.rotation.x+=.065-.36*rise;
    }
  };
  tick(0);

  const amb = new THREE.AmbientLight('#929DD5', .92); scene.add(amb);
  const sun = new THREE.DirectionalLight('#FFC8A2', 1.28); sun.position.set(-38, 48, 34); sun.target.position.set(0, 0, -24); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 180 });
  sun.shadow.bias = -.0007; sun.shadow.normalBias = .08;

  // Bake each rigid assembly in its own coordinates so vehicle trim and
  // lights share draw calls without interfering with articulated walkers.
  scene.updateMatrixWorld(true);
  const buckets = new Map(), remove = [];
  const rigidRoots=new Set([boat,bus,...cars,taxi2]);
  const inverseRoots=new Map([...rigidRoots].map(root=>[root,root.matrixWorld.clone().invert()]));
  scene.traverse(object => {
    if (!object.isMesh || Array.isArray(object.material)) return;
    let root=scene;
    for (let p = object; p; p = p.parent) if (p.userData.noMerge) {
      if(!rigidRoots.has(p))return;
      root=p;break;
    }
    const isGlow = glow.includes(object), isNoInk = noInk.includes(object);
    const key = `${root.id}:${object.material.uuid}:${isGlow}:${isNoInk}:${object.castShadow}:${object.receiveShadow}`;
    if (!buckets.has(key)) buckets.set(key, { root, material: object.material, glow: isGlow, noInk: isNoInk, castShadow: object.castShadow, receiveShadow: object.receiveShadow, geometries: [] });
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    const transform=root===scene?object.matrixWorld:object.matrixWorld.clone().premultiply(inverseRoots.get(root));
    geometry.applyMatrix4(transform); buckets.get(key).geometries.push(geometry); remove.push(object);
  });
  remove.forEach(object => object.parent.remove(object)); glow.length = 0; noInk.length = 0;
  for (const bucket of buckets.values()) {
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      if (!bucket.geometries.every(geometry => geometry.getAttribute(name))) continue;
      const size = bucket.geometries[0].getAttribute(name).itemSize;
      const count = bucket.geometries.reduce((sum, geometry) => sum + geometry.getAttribute(name).array.length, 0);
      const array = new Float32Array(count); let offset = 0;
      for (const geometry of bucket.geometries) { const input = geometry.getAttribute(name).array; array.set(input, offset); offset += input.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, bucket.material); mesh.castShadow = bucket.castShadow; mesh.receiveShadow = bucket.receiveShadow; bucket.root.add(mesh);
    if (bucket.glow) glow.push(mesh); if (bucket.noInk) noInk.push(mesh);
    bucket.geometries.forEach(geometry => geometry.dispose());
  }
  noInk.push(wake);
  const cityMap=await new THREE.TextureLoader().loadAsync(new URL('./assets/jinwan-city.png',import.meta.url).href);
  cityMap.colorSpace=THREE.SRGBColorSpace;cityMap.anisotropy=8;
  cityMap.minFilter=THREE.LinearMipmapLinearFilter;
  const city = new THREE.Mesh(new THREE.PlaneGeometry(520,260),new THREE.MeshBasicMaterial({map:cityMap}));
  city.position.set(0,75,-192);city.userData.noMerge=true;city.userData.paintBackground=true;
  city.castShadow=city.receiveShadow=false;scene.add(city);noInk.push(city);
  const shot = values => ({ x: 0, y: 19.5, zf: -33, W: 104, fov: 2, H: 0, el: 0, yaw: 0, lay: 0, cs: 1, ...values });
  const shots = {
    flat: shot({}),
    deep: shot({ y: 18.5, W: 98, fov: 42, H: -.03 }),
    corner: shot({ x: 1.5, y: 18.5, W: 98, fov: 42, H: -.03, yaw: -12 })
  };
  const probes = [];
  for (const x of [-42, -24, 0, 24, 42]) for (const y of [0, 7.4, 20, 35]) for (const z of [25, -7, -33, -66]) probes.push(new THREE.Vector3(x, y, z));
  const motionAnchors = () => ({
    taxi: cars[0].position.clone().add(new THREE.Vector3(0, 2.6, 0)),
    boat: boat.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
    walker: crossing[0].g.position.clone().add(new THREE.Vector3(0, 1.3, 0))
  });
  return { scene, amb, sun, glow, noInk, tick, probes, shots, motionAnchors, artBackground:true };
}
