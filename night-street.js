// The avenue's framing towers, gold gateways and suspended lights occupy real depths.
export function dressStreet({THREE,scene,box,put,mat,cyl,tube,canvasT,campaign,say,vsay,GLOW,TICK,NOINK}){
  const unlit = c => new THREE.MeshBasicMaterial({color:c});
  const metal=mat('#352b35'), bronze=mat('#b68348'), rim=unlit('#ffbd6c'), ice=unlit('#8ee3ee');
  const pearl=unlit(new THREE.Color(1.9,1.2,.39)),ruby=unlit('#eb482c'),papaya=unlit('#fe8652');
  function plaque(w,h,x,y,z,angle,map,bright=1){
    const panel=new THREE.MeshBasicMaterial({map});panel.color.setScalar(bright);
    const o=put(new THREE.Mesh(new THREE.PlaneGeometry(w,h),panel),x,y,z,0,angle);GLOW.push(o);
    return o;
  }
  // Wide foreground frames separate quickly under the moving lens.
  for(const s of [-1,1]){
    const x=23.7*s,z=58,y=13.3,neon=s<0?rim:ice;
    const map=canvasT(1024,1792,(g,w,h)=>campaign(g,w,h,s<0?'opera':'haitang'));
    box(12.2,25,5.5,metal,x,12.5,z-3.06);
    box(11.86,20.85,.38,bronze,x,y,z-.19);
    if(s<0){
      const logo=canvasT(1200,195,(g,w,h)=>{
        g.fillStyle='#10233c';g.fillRect(0,0,w,h);
        say(g,'天 津 世 纪 都 会',w/2,81,108,'#ffeac8',800);
        say(g,'M E T R O P O L I T A N    P L A Z A',w/2,164,33,'#9de7f9',700);
      });
      plaque(11.6,1.9,x,25.4,z+.055,0,logo,1.28);
    }
    const ad=plaque(11.55,20.5,x,y,z+.055,0,map,1.25);
    for(const a of [-1,1]){
      box(.13,24,.2,neon,x+a*6,12.25,z+.04);
      for(let k=0;k<3;k++)box(12.6-k*.35,.11,.24,k===1?neon:bronze,x,y+a*(10.55+.28*k),z);
      for(let k=0;k<5;k++)box(.14,22,.45,bronze,x+6.22*a,12,z-1.05*k-.44);
    }
    TICK.push(ms=>ad.material.color.setScalar(1.26+.1*Math.sin(ms*.0035+s)));
  }
  // Local shop signs seen obliquely at eye level, with a different rhythm on each side.
  const stores=['海河邮局','津门曲社','海棠里','老城茶馆','滨江书局','金街影社','津味点心','夜航唱片','相声小馆','里巷花事','桂花糕坊','和平剧社'];
  const colors=['#bc3d2d','#105669','#5a204c','#c45022','#18396b','#006865'];
  for(let i=0;i<12;i++){
    const s=i%2?1:-1,z=-13.2-Math.floor(i/2)*8.65-(s>0?2.4:0);
    const x=s*(9.3+(i%3)*.31),height=[5.4,4.45,6.25,4.9][i%4], y=4.48+height/2+(i%3)*.79;
    const a=-s*.22,w=1.56;
    box(w+.18,height+.24,.42,metal,x,y,z,a);
    for(const side of [-1,1])box(3.15,.14,.22,bronze,s*10.75,y+side*height*.39,z-.29);
    const map=canvasT(256,896,(g,W,H)=>{
      g.fillStyle=colors[(i*5+Math.floor(i/2))%6];g.fillRect(0,0,W,H);
      g.strokeStyle='#ffc586';g.lineWidth=9;g.strokeRect(11,11,W-22,H-22);
      vsay(g,stores[i],W/2,142,151,'#fff0bb',800,1.09);
      say(g,'T I A N J I N',W/2,H-79,31,'#fff5c3',700);
    });
    plaque(w,height,x+Math.sin(a)*.26,y,z+Math.cos(a)*.26,a,map,1.47);
  }
  // Enamel marquee and backlit stepped edges.
  for (const side of [-1,1]) {
    const x=side*7.55;
    for(let k=0;k<3;k++){
      const xx=x-side*k*.25;
      box(.22,7.4-k*.29,.53,bronze,xx,3.9,-15.25);
      box(.075,6.6-k*.35,.1,rim,xx,4.06,-14.94);
    }
    for(let k=0;k<3;k++){
      const block=box(1.24-k*.24,.17,.92,k===1?rim:metal,x,7.64+k*.21,-15.28);
    }
    for(let k=0;k<5;k++)box(.075,1.46,.06,k%2===0?rim:bronze,side*(5.92+k*.22),6.52,-15.29).rotation.z=-side*.28;
  }
  for(const y of [5.63,7.58])box(14.7,.084,.08,rim,0,y,-15.36);
  // Warm globes between the shops. Each chain sags according to its span.
  const sphere=new THREE.SphereGeometry(1,12,8);
  const bulb=(m,x,y,z,d,h=d)=>{const o=put(new THREE.Mesh(sphere,m),x,y,z);o.scale.set(d,h,d);o.castShadow=false;return o;};
  for (let i=0;i<6;i++) {
    const z=-20.8-i*8.25, h=6.25+.85*(i%2);
    const points=[];
    for(let j=-12;j<=12;j++){
      const x=j*.78, y=h+.027*x*x;
      points.push([x,y,z]);
      if(j%4===0){
        const L=.45+.25*((i+j+16)%3);
        cyl(.027,.027,L,bronze,x,y-L/2,z,6);
        bulb((j/4+i)%2?ruby:papaya,x,y-L-.28,z,.26,.31);
        for(const dy of [.03,-.58])cyl(.145,.145,.09,rim,x,y-L+dy,z,10);
        cyl(.045,.055,.19,ruby,x,y-L-.7,z,6);
      }else bulb(pearl,x,y-.08,z,.067,.086);
    }
    tube(points,.025,bronze,24);
  }
  // The last courtyard opens onto a luminous Art Deco theatre.
  const marquee=canvasT(2048,736,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#102439');grad.addColorStop(.49,'#402239');grad.addColorStop(1,'#101b33');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){g.lineWidth=i===1?4:9;g.strokeStyle=['#e08449','#ffe3a7','#b76e48'][i];g.strokeRect(14+i*14,14+i*14,w-28-i*28,h-28-i*28);}
    for(const off of [-785,785]){
      g.save();g.translate(w/2+off,h/2);g.strokeStyle='#fbd184';g.lineWidth=5;
      for(let k=0;k<16;k++){g.rotate(Math.PI/8);g.beginPath();g.ellipse(0,70,k%2?24:45,k%2?92:64,0,0,Math.PI*2);g.stroke();}
      g.restore();
    }
    say(g,'金 街 夜 话',w/2,330,228,'#ffe4b6',900);
    say(g,'T I A N J I N    •    B I N J I A N G    D A O',w/2,555,51,'#fdaf73',600);
    say(g,'✦       和  平  剧  社       ✦',w/2,136,54,'#e79262',700);
  });
  box(16.4,6.1,.55,metal,0,11.6,-69.4);
  plaque(16,5.75,0,11.6,-69.05,0,marquee,1.42);
  for(let i=0;i<5;i++)box(14+i*.9,.19,.95,i%2?bronze:rim,0,7.3-i*.23,-68.97);
  for(let i=-8;i<=8;i++)bulb(pearl,i,5.91,-68.74,.104);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)box(.22,14-i*.89,.4,i%2?bronze:rim,s*(8.45+i*.44),9,-69.32);
    const p=canvasT(450,808,(g,W,H)=>campaign(g,W,H,s>0?'opera':'haitang'));
    plaque(4.5,8.1,s*6.72,6.25,-64.83,-s*.55,p,1.36);
    box(4.76,8.35,.38,metal,s*6.91,6.25,-65.14,-s*.55);
  }
  // Painted footlights, curtains, mullions and brass pull handles at the theatre doors.
  const curtain=canvasT(1536,640,(g,w,h)=>{
    const b=g.createLinearGradient(0,0,0,h); b.addColorStop(0,'#4d1425'); b.addColorStop(.65,'#cf5236'); b.addColorStop(1,'#391730');
    g.fillStyle=b; g.fillRect(0,0,w,h);
    for(let i=0;i<38;i++){
      const x=i*w/38,shade=g.createLinearGradient(x,0,x+w/38,0);
      shade.addColorStop(0,'#220f2966');shade.addColorStop(.35,'#ffbe801c');shade.addColorStop(1,'#32142568');
      g.fillStyle=shade;g.fillRect(x,0,w/38,h);
    }
    g.lineWidth=7;g.strokeStyle='#f1b96f';
    for(let k=0;k<4;k++)for(let i=0;i<2;i++){
      g.beginPath();g.arc((k+.5)*w/4,-52,207+i*15,.08,Math.PI-.08);g.stroke();
    }
    say(g,'津  门  好  戏',w/2,h*.51,115,'#ffe0a3',800);
    say(g,'每 晚 七 点 半    •    好 戏 开 场',w/2,h*.74,43,'#fff0ad',600);
  });
  box(10.2,5.1,.55,metal,0,2.57,-68.4);
  plaque(9.7,4.56,0,2.58,-68.09,0,curtain,1.35);
  for(const s of [-1,1])for(let i=0;i<2;i++){
    const x=s*(4.6+i*.54);
    cyl(.2,.26,5.4,bronze,x,2.73,-67.64,12);
    for(const h of [.34,.7,4.77,5.14])cyl(.32,.33,.12,rim,x,h,-67.64,12);
  }
  for(let k=0;k<3;k++)box(9.5+k*.8,.1,1.22,bronze,0,.25-k*.1,-67.5+k*.47);
  for(let k=-10;k<=10;k++)bulb(pearl,k*.426,.34,-66.98,.074);
  // Moving light runs along the roofline and reflects on the wet paving.
  const wave=new THREE.ShaderMaterial({
    uniforms:{sec:{value:0}}, vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float sec;void main(){float b=.5+.5*cos(v.x*19.-sec*3.5);gl_FragColor=vec4(mix(vec3(.48,.10,.032),vec3(2.4,1.52,.51),b*b),1.);}'
  });
  put(new THREE.Mesh(new THREE.PlaneGeometry(17,.14),wave),0,7.93,-68.4);
  TICK.push(ms=>wave.uniforms.sec.value=ms/1000);
}
