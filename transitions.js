// The stereo mix is on the same 48 kHz clock as these 60 fps exposures.
// Three lead-in hits and two different, directional releases at 8 and 16 s.
export const transitionFragment=`
uniform sampler2D src,dst;
uniform float sec;
uniform int mode;
uniform vec2 exitAt,enterAt;
varying vec2 vUv;
const vec2 aspect=vec2(1.77777778,1.);
const vec3 gold=vec3(1.,.49,.108),teal=vec3(.075,.75,1.),ivory=vec3(1.,.87,.56);
const float PI=3.14159265359;
float ease5(float a){float p=clamp(a,0.,1.);return p*p*p*(10.+p*(-15.+6.*p));}
float sq(float a){return a*a;}
float line(float a,float w){return exp2(-1.443*abs(a)/w);}
mat2 spin(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
float hit(float a,float tail){return smoothstep(-.012,.0,a)*exp(-max(a,0.)/tail);}
float fill(float t){return hit(t+.5,.050)*.51+hit(t+.375,.056)*.72+hit(t+.25,.063);}
vec3 fit(vec3 c){
  vec3 excess=max(c-.768,0.);
  return min(c,vec3(.768))+.232*excess/(.232+excess);
}
vec2 mirror(vec2 uv){return 1.-abs(mod(uv,2.)-1.);}
float grain(float x){return fract(sin(x*71.337+8.223)*19373.1);}
// A band-limited, non-repeating set of rays. The rays move with the iris.
float rays(float a){
  float n=a*89./(2.*PI);
  return mix(grain(mod(floor(n),89.)),grain(mod(floor(n)+1.,89.)),smoothstep(.0,1.,fract(n)));
}
vec3 gateway(){
  float t=sec-8.;
  float gather=ease5((t+.59)/.54),strike=hit(t,.089);
  float lift=ease5((t+.24)/.27);
  float flight=1.-exp(-max(t,0.)*5.3);
  float launch=ease5((t+.12)/.37);
  float accent=fill(t),release=hit(t-.5,.056)*(1.-smoothstep(.55,.625,t));
  float strength=smoothstep(-.625,-.45,t)*(1.-smoothstep(.34,.625,t));
  vec2 center=mix(exitAt,enterAt,gather);
  vec2 q=(vUv-center)*aspect;
  float d=max(.00001,length(q)),a=atan(q.y,q.x);
  float edge=-.076+.181*smoothstep(-.49,-.18,t)+.248*lift+.86*pow(flight,1.6);
  float gap=d-edge;
  float impulse=strike*.098+.025*release;
  float squeeze=1.-.25*gather-.17*lift-.045*accent;
  float rim=line(gap,.049);
  float blur=.12*gather+.045*accent+.14*lift;
  float advance=.21*gather+.14*launch+.02*accent;
  float reveal=smoothstep(-.017,.021,-gap);
  float bend=.028*rim*strength+.012*strike;
  vec2 pulse=q*(1.-impulse-bend);
  vec3 old=vec3(0.),fresh=vec3(0.);
  // Old street turns around the marquee. The new focal point stays attached to the axle.
  for(int i=0;i<30;i++){
    float j=(float(i)+.5)/30.-.5;
    vec2 uv=exitAt+spin(-advance+blur*j*.71)*pulse*(squeeze-blur*j)/aspect;
    vec3 c=texture2D(src,mirror(uv)).rgb;
    old+=c*(1.+max(c-.48,0.)*.46*gather)/30.;
    vec2 uv2=enterAt+spin((.162-.035*j)*(1.-lift)+.021*strike*j)*pulse*
      (1.+.49*(1.-lift)-(.10*strike+.018*release)*j)/aspect;
    fresh+=texture2D(dst,mirror(uv2)).rgb/30.;
  }
  old*=1.-(.37+.24*smoothstep(.20,.91,d))*gather;
  vec3 col=mix(old,fresh,reveal);
  vec3 light=vec3(0.);
  // Three pulls inwards, each starting on the leading edge of a tom hit.
  for(int i=0;i<3;i++){
    float k=float(i),age=t+.50-.125*k;
    float p=clamp(age/(.49-.078*k),0.,1.);
    float r=mix(.76-.074*k,.10,1.-sq(1.-p));
    float alpha=smoothstep(-.014,.005,age)*(1.-smoothstep(.7,1.,p));
    float az=a+2.0944*k-3.7*p;
    float sector=pow(max(.0,.5+.5*cos(az*2.)),3.);
    float dist=d-r*(1.+.076*sin(3.*az+p));
    vec3 tint=mix(gold,teal,.66*mod(k,2.));
    light+=alpha*(.10+.9*sector)*tint*(.92*line(dist,.0026)+.28*line(dist,.022)+.16*line(dist+.022,.0038));
  }
  // A gold filigree follows the 24 illuminated segments of the wheel.
  float gear=pow(.5+.5*cos(24.*a-4.6*launch),5.);
  vec3 rimTone=mix(gold,teal,.58*smoothstep(-.04,.28,t)*(.54+.46*cos(2.*a-4.*t)));
  float border=smoothstep(-.39,-.20,t)*(1.-smoothstep(.20,.51,t));
  light+=border*(ivory*line(gap,.0035)*1.63+rimTone*(.6*line(gap,.026)+.54*line(gap+.012,.002)+
      (.5+.7*gear)*line(gap-.025,.0025)+.66*gear*line(gap-.045,.013)));
  // The impact lights the spokes, then the pressure wave runs past the camera.
  float ray=rays(a+.32*flight);
  float blast=hit(t,.183)*(1.-smoothstep(.33,.61,t));
  float beams=pow(ray,3.)*exp(-3.1*abs(d-.37))*smoothstep(.12,.35,d);
  light+=gold*blast*(1.26*beams+.60*line(gap-.026,.109));
  light+=ivory*strike*(line(d,.083)*1.4+line(q.y,.0026)*line(q.x,.49)+.29*line(q.y,.034)*line(q.x,.49));
  light+=teal*(strike+.66*release)*(.82*line(d-.35,.019)+.47*line(d-.32,.005));
  for(int i=0;i<3;i++){
    float b=a+float(i)*2.0944-4.*t;
    float flare=exp(-sq(sin(.5*b)*15.));
    light+=ivory*border*flare*(1.07*line(gap,.051)+.71*line(gap,.011));
  }
  col+=light;
  return mix(col,fit(col),strength);
}
float wave(float x,float t,float k,float v){
  return .496+2.41*(k-.5)+v*((.5-x)*.90+.123*sin(6.5*x-2.6-10.*t)+.038*sin(14.5*x+.4-14.*t));
}
vec3 river(){
  float t=sec-16.;
  float accent=fill(t),strike=hit(t,.080);
  float release=hit(t-.50,.045)*(1.-smoothstep(.55,.625,t));
  float k=ease5((t+.30)/.6),v=16.*sq(k*(1.-k));
  float strength=smoothstep(-.625,-.45,t)*(1.-smoothstep(.32,.625,t));
  float x=vUv.x,y=vUv.y;
  float h=wave(x,t,k,v);
  float dist=y-h;
  float foam=line(dist,.058);
  float spray=v*foam;
  float surge=ease5((t+.49)/.55);
  vec2 p=vUv-vec2(.50,.38);
  vec2 u=p*(1.-.023*accent-.069*strike-.019*release)+vec2(.50,.38);
  float glass=(.012*sin(41.*x-36.*t)+.019*sin(22.*x+18.*t))*spray;
  u.y+=glass+.039*v*(.5-x);
  vec3 col=vec3(0.);
  for(int i=0;i<40;i++){
    float j=(float(i)+.5)/40.-.5;
    float off=j*(v*.095+.029*accent+.049*strike);
    vec2 a=vec2(u.x-.38*k+off,u.y+.35*off-.05*v);
    vec2 b=vec2(u.x+.30*(1.-k)+off,u.y+.48*off+.06*v);
    vec3 c1=texture2D(src,mirror(a)).rgb;
    vec3 c2=texture2D(dst,mirror(b)).rgb;
    vec3 c=mix(c1*(1.-.48*surge),c2,1.-smoothstep(-.023,.023,dist+off*.73));
    col+=(c+max(c-.49,0.)*v*.7)/40.;
  }
  // Foreshortened reflections climb out of the river at each stroke.
  vec3 l=vec3(0.);
  for(int i=0;i<3;i++){
    float j=float(i),age=t+.5-j*.125;
    float p0=clamp(age/.42,0.,1.);
    float xx=x+1.2*p0-1.29;
    float xx2=(i==1)?(1.-x)+1.2*p0-1.29:xx;
    float path=.129+.062*j+.044*sin(x*5.+j-15.*t)+.079*p0;
    float r=y-path;
    float shape=smoothstep(-.018,.002,age)*(1.-smoothstep(.52,1.,p0))*line(xx2,.39);
    l+=mix(teal,ivory,mod(j,2.))*shape*(line(r,.003)*1.17+line(r,.022)*.42+line(r+.016,.0016)*.48);
  }
  // Broad aquamarine sheet with fine braided warm reflections on the crest.
  float ripple=.56+.22*sin(14.*x-12.*t)+.17*sin(33.*x-24.*t);
  l+=teal*v*(.48*line(dist,.124)+.58*line(dist,.013));
  for(int i=0;i<9;i++){
    float j=float(i),o=j-4.;
    float path=dist+.02*o+(.031+.003*o)*sin(10.*x+o*.84-t*(16.+o))+.012*sin(31.*x+o*.76-15.*t);
    float a=exp(-.004*o*o)*(.40+.60*sq(cos(x*5.+1.29*o+9.*t)));
    vec3 tone=mix(teal,ivory,mod(j,3.)<.5?.90:.06);
    l+=tone*a*v*(line(path,.0028)*.99+line(path,.017)*.21);
  }
  l+=ivory*v*(.52+ripple)*(1.25*line(dist,.0039)+.32*line(dist,.014));
  float hot=x-(.47+3.8*t);
  l+=vec3(.60,.90,1.)*strike*(1.18*line(hot,.15)*line(dist,.092)+.9*line(y-.5,.004)*line(hot,.3));
  vec2 impact=vec2(hot*1.77778,y-.543);
  float fan=pow(rays(atan(impact.y,impact.x)),3.);
  l+=vec3(.24,.78,1.)*strike*(.48+1.25*fan)*line(length(impact),.30);
  l+=vec3(1.,.92,.7)*strike*(.83*line(impact.y,.004)*line(impact.x,.71)+1.08*line(length(impact),.065));
  l+=gold*release*(line(y-.316,.021)*line(x-.48,.36)+.25*line(p.y,.22));
  col+=l;
  return mix(col,fit(col),strength);
}
void main(){
  vec3 c;
  if(mode==1)c=gateway();
  else if(mode==2)c=river();
  else{
    // A shorter lens response to the answering kick and the firework finale.
    float p=.16*hit(sec-8.75,.075)+.22*hit(sec-17.,.085)+hit(sec-22.75,.123);
    vec2 q=vUv-vec2(.5,.60);
    vec2 uv=vUv-q*p*.039;
    c=texture2D(src,uv).rgb;
    c+=p*vec3(.17,.074,.019)*exp(-dot(q,q)*11.);
  }
  gl_FragColor=vec4(c,1.);
}`;

// Every streak is an instanced, shutter-length quad. Positions come from the
// particle's time, depth and velocity, keeping motion reproducible on seeks.
export function buildPlumes(THREE){
  const plane=new THREE.PlaneGeometry(2,2),mesh=new THREE.InstancedBufferGeometry();
  mesh.setIndex(plane.index);mesh.setAttribute('position',plane.getAttribute('position'));
  const n=2410, seeds=new Float32Array(4*n), types=new Float32Array(n);
  let state=4896;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  for(let i=0;i<n;i++){
    types[i]=i<540?1:i<820?2:i<2080?3:4;
    seeds.set([random(),random(),random(),random()],i*4);
  }
  mesh.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
  mesh.setAttribute('kind',new THREE.InstancedBufferAttribute(types,1));
  mesh.instanceCount=n;
  const mat=new THREE.ShaderMaterial({
    uniforms:{age:{value:0},section:{value:1},hub:{value:new THREE.Vector2()}},
    blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec4 seed;
      attribute float kind;
      uniform float age,section;
      uniform vec2 hub;
      varying vec3 light;
      varying vec2 spot;
      varying float span;
      const vec2 asp=vec2(1.77777778,1.);
      const float tau=6.283185307;
      vec2 aim(float t) {
        float a=tau*seed.x;
        if(kind<1.5){
          // Accelerating ember sprays leave the rim, breaking up in depth.
          float speed=.23+seed.y*1.33;
          float drag=(1.-exp(-4.3*t))*.57*speed;
          float z=max(.46,1.-seed.z*drag*.83);
          a+=drag*.27;
          vec2 dir=vec2(cos(a),sin(a));
          vec2 pos=dir*(.342+drag)+vec2(0.,-.48*t*t);
          return (hub-.5)*asp+pos/z;
        }
        if(kind<2.5){
          // Three take-up pulses, drawn towards the aperture.
          float u=clamp(t/.245,0.,1.);
          float r=.104+(.39+seed.y*.34)*(1.-u*u);
          a+=u*(.53+seed.w*.15);
          return (hub-.5)*asp+vec2(cos(a),sin(a))*r;
        }
        float x=seed.x;
        float start=(seed.y-.53)*.135;
        float p=clamp((start+.3)/.6,0.,1.);
        float k=p*p*p*(10.+p*(-15.+6.*p)),v=16.*k*k*(1.-k)*(1.-k);
        float h=.496+2.41*(k-.5)+v*((.5-x)*.90+.123*sin(6.5*x-2.6-10.*start)+.038*sin(14.5*x+.4-14.*start));
        float airflow=1.-exp(-4.*t);
        float z=max(.42,1.-airflow*seed.z*.49);
        // Spray is projected off the actual moving crest, then pulled down.
        vec2 pos=vec2((x-.5)*asp.x,h-.5);
        float speed=.17+seed.w*.82;
        pos+=vec2((seed.z-.17)*.72, .78*speed-.32*seed.z)*airflow;
        pos.y-=2.47*t*t;
        if(kind>3.5){
          // Slow droplets against the darker side of the river.
          pos=vec2((x-.5)*asp.x,.131*seed.z-.272+.061*sin(x*8.));
          pos+=vec2(.69*airflow,.89*speed*airflow-2.65*t*t);
        }
        return pos/z;
      }
      void main(){
        bool gate=kind<2.5;
        float start=kind<1.5?-.006+.053*seed.w:(kind<2.5?-.50+.125*floor(3.*seed.z)+.036*seed.w:
            (kind<3.5?(seed.y-.53)*.135:-.08+.22*seed.y));
        float t=age-start;
        float life=kind<1.5?.22+.34*seed.z:(kind<2.5?.242:.16+.36*seed.z);
        if(gate!=(section<1.5)||t<0.||t>=life){
          gl_Position=vec4(3.,3.,3.,1.);spot=vec2(1.);span=0.;light=vec3(0.);return;
        }
        vec2 head=aim(t),tail=aim(max(0.,t-.004-.013*seed.w));
        vec2 d=head-tail;
        float width=(.0015+.0033*pow(seed.w,5.))*(gate?1.:.79);
        float lengthPx=max(length(d),.00001);
        vec2 along=d/lengthPx;
        span=lengthPx/width;
        vec2 vertex=position.xy;
        spot=vec2(vertex.x*(1.+span*.5)+span*.5,vertex.y);
        vec2 p=tail+width*(along*spot.x+vec2(-along.y,along.x)*spot.y);
        gl_Position=vec4(2.*p/asp,0.,1.);
        float fade=smoothstep(0.,.015,t)*(1.-smoothstep(.18*life,life,t))*(1.-smoothstep(.47,.613,age));
        vec3 amber=mix(vec3(1.,.28,.029),vec3(1.,.92,.59),seed.w);
        vec3 aqua=mix(vec3(.11,.64,1.),vec3(.77,1.,1.),seed.w);
        vec3 tone=gate?amber:(seed.z<.185?amber:aqua);
        light=tone*fade*(.43+.85*seed.y)*(.97+.18*sin(36.*t+9.*seed.x));
      }`,
    fragmentShader:`
      varying vec3 light;
      varying vec2 spot;
      varying float span;
      void main(){
        float end=clamp(spot.x,0.,span);
        vec2 r=vec2(spot.x-end,spot.y);
        float d=dot(r,r);
        float intensity=(.16*exp(-3.*d)+.93*exp(-10.*d))*(.23+.77*end/max(.001,span));
        gl_FragColor=vec4(light*intensity,1.);
      }`
  });
  const cloud=new THREE.Mesh(mesh,mat),sc=new THREE.Scene();
  cloud.frustumCulled=false;sc.add(cloud);
  return (R,cam,u)=>{
    if(!u.mode.value)return;
    const t=u.sec.value-u.mode.value*8;
    if(t<-.507||t>.615)return;
    mat.uniforms.age.value=t;
    mat.uniforms.section.value=u.mode.value;
    mat.uniforms.hub.value.lerpVectors(u.exitAt.value,u.enterAt.value,THREE.MathUtils.smootherstep(t,-.59,-.05));
    const clear=R.autoClear;
    R.autoClear=false;R.render(sc,cam);R.autoClear=clear;
  };
}
