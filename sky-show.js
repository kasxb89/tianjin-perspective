// Animated festival lights. Each spark has its own depth, curved trajectory and fading trail.
export function riverShow(THREE,stage,pixels,cues){
  const time={value:0},origin=[],velocity=[],timing=[],paint=[];
  let state=75213;
  const rand=()=>((state=state*16807%2147483647)/2147483647);
  for(const [start,x,y,z,r,tone] of cues){
    const shade=new THREE.Color(tone);
    for(let i=0;i<108;i++){
      const a=Math.PI*2*i*.618034,h=1-(i+.5)/54,ring=Math.sqrt(1-h*h);
      const v=r*(.64+rand()*.39)*(i%5===0?.61:1);
      const life=1.3+rand()*.93, tint=shade.clone().lerp(new THREE.Color('#ffedbe'),rand()*.48);
      const launch=start+rand()*.065;
      for(let j=0;j<15;j++){
        origin.push(x,y,z);velocity.push(v*ring*Math.cos(a),h*v,v*ring*Math.sin(a));
        timing.push(launch,life,j/14);
        paint.push(tint.r,tint.g,tint.b);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [k,v] of Object.entries({position:origin,direction:velocity,timing,paint}))geo.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  const material=new THREE.ShaderMaterial({uniforms:{time,scale:{value:pixels/1920}},depthWrite:false,blending:THREE.AdditiveBlending,transparent:true,
    vertexShader:`uniform float time,scale; attribute vec3 direction,timing,paint; varying vec3 colorAt;
      void main(){
        float age=time-timing.x,tail=timing.z,t=clamp(age-tail*min(age*.52,.42),0.,2.5);
        float travel=1.-exp(-t*2.35);
        vec3 p=position+direction*travel+vec3(.43*t*t,-2.7*t*t,0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        float fade=smoothstep(.0,.21,age)*(1.-smoothstep(.5*timing.y,timing.y,age));
        colorAt=paint*fade*(1.-.92*tail);
        gl_PointSize=max(1.,(6.1-3.6*tail)*scale);
        if(age<0.||age>timing.y)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`varying vec3 colorAt;void main(){
      vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);gl_FragColor=vec4(colorAt*(exp(-3.6*d)+1.7*exp(-11.*d)),.76);
    }`
  });
  const show=new THREE.Points(geo,material); show.frustumCulled=false; show.userData.noMerge=true;
  stage.scene.add(show);stage.noInk.push(show);
  const before=stage.tick; stage.tick=ms=>{before(ms);time.value=ms/1000;};
}
