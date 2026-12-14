// Metres in the walker's local frame: +z forward, +x lateral, y up.
// Every pose is a function of time, including sub-frame samples and seeks.
const tau = 2*Math.PI, {sin,cos,sqrt} = Math;
const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
const softMin=(a,b,k)=>Math.min(a,b)-.25*k*Math.max(0,1-Math.abs(a-b)/k)**2;

// The shoe sole in body() is an ellipsoid, centre (0,-.061,.051).
// Its support radius gives the ankle height at heel strike and toe-off.
// Integrating the height over angle rolls the shoe without slipping.
function radius(t){
  const y=.019*cos(t),z=.141*sin(t);
  return sqrt(y*y+z*z);
}
function target(phase, stride, side, gait, shift, yaw, roll, narrow) {
  const style=side*gait;
  const toeOut=side*(.082+.03*style);
  let pitch=0, lift=0, advance=side*.052, swing=0;
  if(stride){
    const release=.56+style*.006;
    const u=Math.max(0,(phase-release)/(1-release));
    const rise=smooth((phase-.322)/.339)**1.56;
    const drop=smooth((phase-.661)/.223);
    const heel=1-smooth(phase/.099)+smooth((phase-.815)/.15);
    pitch=(.886+style*.026)*rise*(1-drop)-(.184+style*.02)*heel;
    swing=sin(Math.PI*u)**2;
    // Pass low beside the supporting ankle, then clear the approaching heel.
    lift=.021*pulse(u,0,.265,.278,.61)+.022*pulse(u,.293,.705,.725,1);
    const travel=smooth(u+.096*u*(1-u));
    advance=stride*(.221+.003*style-phase+travel);
  }
  const y=.061*cos(pitch)+.051*sin(pitch)+radius(pitch);
  const arc=.061*sin(pitch)+.051*(1-cos(pitch))+
    pitch/6*(.019+4*radius(pitch*.5)+radius(pitch));
  // Turn the foot slightly outward, allow the pelvis to lead the loaded leg.
  const ax=side*(stride?(narrow?.055:.068)+.011*swing:.109)+arc*sin(toeOut)-shift;
  const az=advance+arc*cos(toeOut);
  const hx=side*.089*cos(yaw),hy=side*.089*sin(roll),hz=-side*.089*sin(yaw);
  const dx=ax-hx,dz=az-hz;
  const maxHeight=y+lift-hy+sqrt(Math.max(0,.816**2-dx*dx-dz*dz));
  return {hx,hy,hz,dx,dz,y:y+lift,pitch,toeOut,maxHeight};
}

function poseLeg(hip,f,height){
  const knee=hip.userData.knee, foot=hip.userData.foot||knee.userData.foot;
  const {dx,dz,toeOut,pitch}=f;
  hip.position.set(f.hx,.9+f.hy,f.hz);
  const x=dx*cos(toeOut)-dz*sin(toeOut), z=dz*cos(toeOut)+dx*sin(toeOut);
  const down=height+f.hy-f.y, v=sqrt(down*down+x*x);
  const abduction=Math.atan2(x,down), L=.40,S=.42;
  const bend=Math.acos(Math.max(-1,Math.min(1,(z*z+v*v-L*L-S*S)/(2*L*S))));
  const thigh=-Math.atan2(z,v)-Math.atan2(S*sin(bend),L+S*cos(bend));
  hip.rotation.set(thigh,toeOut,abduction,'YZX');
  knee.rotation.x=bend;
  if(foot){
    // Cancel the entire leg orientation before adding the sole's own pitch.
    // Rx(-thigh-bend) Rz(-abduction) Rx(pitch)
    const m=.5*(pitch-thigh-bend),p=.5*(pitch+thigh+bend),h=-.5*abduction;
    foot.quaternion.set(sin(m)*cos(h),sin(p)*sin(h),cos(p)*sin(h),cos(m)*cos(h));
  }
}

export function walkPose(w,t){
  const seed=w.phase*tau, style=sin(seed*3.71+1.13), walk=w.speed>0;
  const stride=walk?w.stride*(w.skirt?.95:1):0;
  // Mild changes in pace are tied to distance, so they never drag planted feet.
  const drift=.028*(sin(1.66*t+seed)-sin(seed))+.012*(sin(3.02*t-2*seed)+sin(2*seed));
  const d=walk?t*w.speed+drift:0;
  const cycle=(walk?d/(stride*w.scale):0)+w.phase;
  const p=cycle-Math.floor(cycle), a=p*tau;
  const shift=walk?-(.031+.004*style)*sin(a-.09)-.003*sin(3*a-.45):
    .043*Math.tanh(1.72*sin(1.06*t+seed))+.006*cos(2.48*t+seed);
  const yaw=walk?.098*cos(a-.05):.048*sin(1.03*t+seed);
  const roll=walk?-.052*sin(a+.18):shift*.89;
  const feet=[target(p,stride,-1,style,shift,yaw,roll,w.skirt),
    target((p+.5)%1,stride,1,style,shift,yaw,roll,w.skirt)];
  let height=walk?.873-(.019+.0017*style)*cos(2*a-.29)-.045*Math.max(stride-1.115,0)*cos(a+.11)**6+.0018*style*sin(a):.889+.0028*sin(2.25*t+seed);
  for(const f of feet)height=softMin(height,f.maxHeight,walk?.017:.009);
  const g=w.g;
  g.position.copy(w.p0).addScaledVector(w.dir,d);
  const edge=Math.min(Math.abs(g.position.x),Math.abs(g.position.z));
  const floor=.003+.16*smooth((edge-6.8)/.4);
  g.position.x+=shift*w.scale*w.dir.z;
  g.position.z-=shift*w.scale*w.dir.x;
  g.position.y=floor+(height-.9)*w.scale;
  for(const hip of w.legs)poseLeg(hip,feet[hip.userData.side>0?1:0],height);

  // The chest trails the pelvis. Let the gaze settle rather than sweeping
  // left and right every step; the neck absorbs most of the shoulder roll.
  const breath=sin((2.19+.22*style)*t+seed);
  const glance=.5+.5*Math.tanh(2.45*sin((1.38+.28*style)*t+seed*2.67));
  const lean=walk?.021*sin(a-.53):.35*shift;
  const chestYaw=(walk?-.086*cos(a-.28):.036*breath)+w.look*.24*glance;
  const chestPitch=w.lean+.01*breath+(walk?.014*sin(2*a-.57):0)+(w.browse?.043+.051*glance:0);
  if(w.torso){
    w.torso.rotation.set(chestPitch,chestYaw,lean+.005*breath);
    w.torso.position.y=.951+.003*breath;
  }
  if(w.head){
    w.head.rotation.y=w.look*glance-.78*chestYaw+.022*breath;
    w.head.rotation.x=w.nod+.039*(glance-.5)+.013*breath+(walk?.013*sin(2*a-1.17):0);
    w.head.rotation.z=-lean*.88+.011*sin(1.82*t+seed);
  }
  for(const arm of w.arms){
    const u=arm.userData,side=u.side,el=u.elbow,hand=u.hand;
    if(w.server){
      const sec=(t*(.42+.054*style)+w.phase+side*.148)%1;
      const handoff=pulse(sec,.085,.37,.55,.922);
      const gather=pulse(sec,.43,.69,.78,1);
      arm.rotation.x=-.12-.66*handoff-.083*gather;
      arm.rotation.z=side*(.17-.12*handoff+.055*gather);
      if(el)el.rotation.x=-1.12+.51*handoff-.23*gather;
      if(hand)hand.rotation.x=.23*gather-.09*handoff;
      continue;
    }
    const swing=walk?-side*cos(a-.27-.04*style):0;
    if(u.held){
      // Preserve the authored grip and isolate the load from elbow motion.
      const init=u.restPose??={pitch:arm.rotation.x,bend:el?.rotation.x||0};
      const delta=(w.prop==='umbrella'?.026:.048)*swing+.011*breath;
      const flex=-.45*delta+(w.prop==='phone'?-.068*glance:.012*breath);
      arm.rotation.x=init.pitch+delta;
      if(el)el.rotation.x=init.bend+flex;
      if(hand){
        hand.rotation.x=-(delta+flex+chestPitch-w.lean);
        hand.rotation.z=-.72*lean;
      }
      continue;
    }
    const reach=w.browse&&side===w.browse?smooth((glance-.19)/.67):0;
    const swingLag=walk?-side*cos(a-.71):0;
    arm.rotation.x=.077+swing*w.amplitude*(1+.086*side*style)+.018*breath-.68*reach;
    arm.rotation.z=side*(.105+.013*breath+.083*reach+.028*swing*swing);
    if(el)el.rotation.x=-.278+.113*swingLag-.65*reach-.029*breath;
    if(hand){
      hand.rotation.x=.052+.051*swingLag-.071*reach;
      hand.rotation.z=side*.04*breath;
    }
  }
  return floor;
}
