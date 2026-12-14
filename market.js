// Four independent carts behind the Binjiang Dao gateway. Local +Z faces the customer.
export function buildMarket(THREE, scene, TICK, GLOW, NOINK) {
  const cream = '#ffe6ac', brass = '#dc9a4e', timber = '#632d28', dark = '#261f30';
  const shops = [
    [-1,-24,'津门烧饼','现烤出炉','芝麻烧饼','五香酥饼','¥ 4','¥ 6','#ca4336','#792238'],
    [ 1,-24,'茉莉茶铺','手作鲜茶','茉莉奶绿','桂花乌龙','¥ 12','¥ 15','#19877c','#104559'],
    [-1,-37,'海河糖墩','冰糖葫芦','山楂糖墩','草莓糖墩','¥ 6','¥ 9','#ea6235','#872327'],
    [ 1,-37,'花间小筑','今日鲜花','春日小束','海棠花束','¥ 19','¥ 29','#c36084','#652b54']
  ];
  // Keep every printed surface in one mipmapped atlas to avoid a draw call per price tag.
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 2048;
  const ctx = atlas.getContext('2d');
  const type = (str,x,y,size,color=cream,serif=false) => {
    ctx.fillStyle=color;
    ctx.font='bold '+size+'px '+(serif?'"Songti SC","STSong",serif':'"PingFang SC","Microsoft YaHei",sans-serif');
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(str,x,y);
  };
  const texture = new THREE.CanvasTexture(atlas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  const print = new THREE.MeshBasicMaterial({map:texture});
  const materials = new Map();
  const glow = new THREE.MeshBasicMaterial({color:new THREE.Color(2.7,1.4,.54)});
  const bulb = new THREE.MeshBasicMaterial({color:new THREE.Color(1.65,.23,.055)});
  const cube = new THREE.BoxGeometry(1,1,1);
  const ball = new THREE.SphereGeometry(1,10,6);
  const drum = new THREE.CylinderGeometry(1,1,1,12);
  const steam = new THREE.ShaderMaterial({
    uniforms:{seconds:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float seconds; varying vec2 st;
      void main(){
        float a=0.;
        for(int i=0;i<4;i++){
          float k=float(i),h=fract(seconds*.63+k*.25),r=.065+.16*h;
          vec2 d=st-vec2(.45+.18*h*sin(6.*h+seconds*1.6+k)+k*.04,.08+.84*h);
          a+=sin(h*3.141593)*exp(-dot(d,d)/(r*r));
        }
        gl_FragColor=vec4(1.,.89,.73,a*.41*smoothstep(0.,.16,st.y)*smoothstep(0.,.2,1.-st.y));
      }`
  });
  TICK.push(ms=>{steam.uniforms.seconds.value=ms*.001;});
  shops.forEach(([side,z,title,motto,item1,item2,p1,p2,accent,shade],i)=>{
    const cart = new THREE.Group();
    cart.name=title;
    cart.position.set(side*5.57,.008,z);
    cart.rotation.y=-side*1.035;
    scene.add(cart);
    function add(geo,m,x,y,z,w=1,h=1,d=1) {
      if(typeof m==='string'){
        if(!materials.has(m)) materials.set(m,new THREE.MeshBasicMaterial({color:m}));
        m=materials.get(m);
      }
      const o = new THREE.Mesh(geo,m);
      o.position.set(x,y,z); o.scale.set(w,h,d);
      cart.add(o); return o;
    }
    const box=(x,y,z,w,h,d,c)=>add(cube,c,x,y,z,w,h,d);
    const orb=(x,y,z,w,h,d,c)=>add(ball,c,x,y,z,w,h,d);
    const pot=(x,y,z,r,h,c)=>add(drum,c,x,y,z,r,h,r);
    const label=(u,v,uw,vh,x,y,z,w,h,yaw=0)=>{
      const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setXY(k,(u+uv.getX(k)*uw)/2048,1-(i*512+v+(1-uv.getY(k))*vh)/2048);
      const o=add(g,print,x,y,z);o.rotation.y=yaw;return o;
    };
    ctx.save(); ctx.translate(0,i*512);
    ctx.fillStyle=shade;ctx.fillRect(0,0,2048,512);
    ctx.lineWidth=6;ctx.strokeStyle=brass;
    ctx.strokeRect(18,19,1436,179);ctx.strokeRect(18,236,1436,234);
    for(const x of [160,1310]){
      ctx.beginPath();ctx.arc(x,108,69,0,Math.PI*2);ctx.stroke();
      type(x===160?'津':'味',x,114,97,cream,true);
    }
    type([...title].join('  '),736,116,157,'#fff4c9',true);
    for(const x of [370,1102]){
      ctx.fillStyle=brass;ctx.fillRect(x-242,398,484,5);
      type((x<700?item1:item2)+'   '+(x<700?p1:p2),x,341,96);
    }
    ctx.fillStyle=dark;ctx.fillRect(1472,0,338,512);
    ctx.strokeRect(1491,21,300,451);
    type('今日推荐',1641,107,62);
    type(item1,1641,206,52,'#fff7e5');type(p1,1641,266,45,'#ff945c');
    type(item2,1641,345,52,'#fff7e5');type(p2,1641,407,45,'#ff945c');
    ctx.fillStyle=accent;ctx.fillRect(1810,0,238,512);
    [...motto].forEach((ch,k)=>type(ch,1928,72+k*119,104,'#fff9d7',true));
    ctx.restore();
    // Brass-bound woodwork, painted cabinet, fluted canopy and a lit fascia.
    for(const s of [-1,1])for(const t of [-1,1]){
      pot(1.69*s,1.36,.66*t,.05,2.72,timber);
      pot(1.69*s,2.05,.66*t,.062,.12,brass);
      orb(1.69*s,.12,.66*t,.13,.13,.07,dark);
    }
    box(0,.53,0,3.52,.79,1.5,shade);
    box(0,.97,0,3.76,.105,1.75,brass);
    box(0,.91,0,3.69,.038,1.67,glow);
    box(0,.17,0,3.61,.075,1.55,timber);
    label(8,224,1456,256,0,.54,.758,3.45,.64);
    box(0,1.62,-.75,3.47,1.35,.075,timber);
    for(const s of [-1,1]){
      box(1.73*s,2.1,0,.065,.075,1.65,brass);
      label(1480,8,322,478,1.105*s,1.68,-.7,.71,1.04);
      box(1.84*s,2.35,.72,.38,.045,.05,brass);
      box(1.97*s,1.65,.72,.037,1.35,.63,accent);
      label(1819,8,220,485,1.995*s,1.65,.72,.63,1.35,s*Math.PI/2);
      label(8,8,1456,200,1.77*s,.55,0,1.48,.27,s*Math.PI/2);
      // Paper lanterns and tassels below the outer valance.
      const x=s*1.41;
      pot(x,2.19,1,.024,.32,timber);
      orb(x,1.96,1,.19,.249,.19,bulb);
      for(const q of [-1,1])pot(x,1.96+q*.227,1,.103,.067,brass);
      pot(x,1.63,1,.032,.18,accent);
    }
    for(let k=0;k<13;k++){
      const x=(k-6)*.31,m=k%2?cream:accent;
      box(x,2.66,.02,.31,.067,2.2,m).rotation.x=.204;
      box(x,2.372,1.09,.31,.15,.058,m);
      orb(x,2.301,1.09,.154,.091,.037,m);
      orb(x,2.236,.94,.042,.055,.042,glow);
    }
    box(0,2.89,.13,3.66,.57,.13,brass);
    label(8,8,1456,200,0,2.89,.204,3.585,.504);
    box(0,2.57,.48,3.5,.036,.06,glow);
    for(let k=0;k<3;k++){
      const x=(k-1)*.87;
      if(i===0){
        for(let j=0;j<=k;j++){
          pot(x,1.1+.129*j,.435,.349,.125,brass);
          pot(x,1.144+.129*j,.435,.354,.038,timber);
        }
        for(let j=0;j<5;j++){
          const a=j*1.256;
          orb(x+.2*Math.sin(a),1.173+k*.129,.435+.2*Math.cos(a),.115,.049,.109,cream);
        }
        if(k!==1) NOINK.push(add(new THREE.PlaneGeometry(.89,.83),steam,x,1.58+k*.129,.435));
      } else if(i===1){
        box(x,1.064,.449,.786,.081,.512,timber);
        for(let j=0;j<4;j++){
          const a=x+(j-1.5)*.184;
          pot(a,1.244,.509,.083,.284,[cream,'#a2d7a2',brass][k]);
          pot(a,1.314,.509,.086,.078,accent);
          pot(a,1.383,.509,.094,.039,cream);
          pot(a,1.466,.509,.012,.142,timber);
        }
      } else if(i===2){
        pot(x,1.137,.49,.275,.227,brass);
        for(let j=-2;j<=2;j++){
          const a=x+j*.129,h=1.57+.065*Math.sin(j*1.86+k);
          pot(a,h-.12,.49,.012,.581,cream);
          for(let p=-2;p<=2;p++)orb(a,h+p*.097,.49,.061,.057,.061,p===1?accent:'#f33232');
        }
      } else {
        pot(x,1.19,.49,.212,.33,'#8ac3c1');
        pot(x,1.34,.49,.228,.057,brass);
        for(let j=0;j<12;j++){
          const a=j*2.399,r=.28*Math.sqrt(j/12);
          const px=x+r*Math.cos(a),pz=.49+r*Math.sin(a),y=1.7-r*.73;
          orb(px,y-.119,pz,.112,.18,.104,'#288461');
          orb(px,y,pz,.108,.101,.112,[cream,'#f5888a',accent][(j+k)%3]);
        }
      }
    }
  });
}
