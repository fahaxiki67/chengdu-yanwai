// 成都盐外 · v92 课间、午餐、寄宿生离返校自然步态与拉箱/撑伞动力学。时间单位为校内模拟分钟。
import * as T from 'three';
import { makePerson, makeFootShadow, poseWalk, poseGuide } from './people.js?v=92';

const clamp = x => Math.max(0, Math.min(1,x));
const smooth = value => { const x=clamp(value); return x*x*(3-2*x); };
const PI = Math.PI;
const white = 0xfaf8f1;
const blue = [0x23477c,0x315c91,0x143960,0x335685];
const bags = [0x335c53,0x394f76,0x8a3941,0x577997];
const cuts = ['crop','pony','tousled','bob','side','long','crop','twin'];
const templates = new Map();

// 同款校服共用顶点与材质，只复制各自的骨架节点。
function pupil(index, pack, season) {
  const n = index % 8, skirt = n===3 || n===7;
  const key = n+'-'+pack+'-'+season;
  if (!templates.has(key)) {
    const profile = {
      style:skirt?'skirt':'tracksuit', cut:cuts[n], slim:Boolean(n%2), glasses:n===4 || n===3,
      shirt:white, autumnColor:0xe2eafa, winterColor:blue[n%4], collar:true,
      bowTie:skirt, tieColor:skirt?0x913439:null, uniform:blue[n%4], skirtColor:0x263b5b,
      pants:0x1e304e, whiteShoes:n!==3, bagType:pack?'backpack':null, bagColor:bags[(n*3)%4],
      skin:n%3===1?0xffd7b3:0xeec39e, hair:n===3?0x3f2922:0x231e1a,
      height:.94+(n%3)*.026, widthScale:.96
    };
    templates.set(key, makePerson(profile,season));
  }
  const src=templates.get(key), copy=new Map();
  function branch(node) {
    const dst=node.clone(false);
    copy.set(node,dst);
    for (const child of node.children) dst.add(branch(child));
    return dst;
  }
  const model=branch(src.model);
  const limb=side=>Object.fromEntries(Object.entries(side).map(([k,v])=>[k,copy.get(v)??v]));
  return {model,season, pivot:copy.get(src.pivot), head:copy.get(src.head), torso:copy.get(src.torso),
    sides:src.sides.map(limb), tail:copy.get(src.tail), twinTails:src.twinTails?.map(limb), hemPivot:copy.get(src.hemPivot)};
}

function dress(actor, season, pack=false) {
  const key = season==='spring'?'autumn':season;
  if (actor.rig?.season!==key || actor.pack!==pack) {
    if(actor.rig) actor.g.remove(actor.rig.model);
    actor.pack=pack;
    actor.rig=pupil(actor.index,pack,key);
    actor.g.add(actor.rig.model);
  }
  return actor.rig;
}

function wave(rig,t,weight) {
  const {arm,elbow}=rig.sides[0];
  arm.rotation.z += weight * (-1.95+.18*Math.sin(5*t));
  arm.rotation.x *= 1-weight;
  elbow.rotation.x *= 1-weight;
  elbow.rotation.z = weight * (-.78+.46*Math.sin(8*t));
}

// 手腕给出把手位置，箱体绕后轮倾斜：v92 增加起步滞后(lag)、转弯外弧(turnArc)与停步回正(settle)，保证手不穿把、轮子接地不悬空。
const wrist=new T.Vector3();
export function pullCase(rig,bag,t,move,raining,opts={}) {
  const state = bag.userData._caseDyn || (bag.userData._caseDyn = { lagMove: 0, arcYaw: 0 });
  const dt = Math.min(0.1, Math.max(0.016, opts.dt || 0.016));
  // 起步滞后（缓慢跟上）与停步平滑回正
  const followRate = move > state.lagMove ? 4.2 : 6.8;
  state.lagMove += (move - state.lagMove) * Math.min(1, dt * followRate);
  const targetArc = Math.max(-0.24, Math.min(0.24, -(opts.turnRate || 0) * 0.22 * state.lagMove));
  state.arcYaw += (targetArc - state.arcYaw) * Math.min(1, dt * 5.2);

  const {arm,elbow}=rig.sides[1];
  arm.rotation.set(.48+.09*state.lagMove, state.arcYaw * 0.35, .30 + Math.abs(state.arcYaw) * 0.14);
  elbow.rotation.set(-.16 - .06 * state.lagMove, 0, 0);
  wrist.set(0,-.286,.008);
  for(let j=elbow;j && j!==rig.model.parent;j=j.parent) {
    j.updateMatrix();
    wrist.applyMatrix4(j.matrix);
  }
  // 停步回正至接近直立(0.09 rad)，行走倾斜拉动(0.29 rad) + 转弯走外弧横向微偏
  const settleTilt = 0.095 + 0.205 * state.lagMove + 0.010 * state.lagMove * Math.sin(t * 11.5);
  bag.rotation.set(settleTilt, state.arcYaw, -state.arcYaw * 0.18);
  const ground = Math.max(0.012, 0.075 * Math.sin(settleTilt));
  const rawScaleY = (wrist.y - ground) / (0.96 * Math.cos(settleTilt));
  bag.scale.y = Math.max(0.66, Math.min(1.12, rawScaleY));
  const outerOffsetX = state.arcYaw * 0.22;
  bag.position.set(
    wrist.x + outerOffsetX,
    ground,
    wrist.z - (wrist.y - ground) * Math.tan(settleTilt) - 0.03 * state.lagMove
  );
  if(raining) holdUmbrella(rig, opts.umbrella);
}

function holdUmbrella(rig, umbrella = null) {
  // 左手略外展抬肘，使伞柄与伞骨避开肩部与头顶，绝不穿肩
  rig.sides[0].arm.rotation.set(-.42, .06, -.26);
  rig.sides[0].elbow.rotation.set(-1.42, 0, -.12);
  if (umbrella) {
    umbrella.position.set(-.25, .04, .34);
    umbrella.rotation.set(-.04, 0, .12);
  }
}

export function prepareWalker(g,index,bag=null) {
  const far=new T.Group();
  for(const child of [...g.children]) if(child!==g.userData.umbrella) far.add(child);
  g.add(far);
  // 留出右手拉箱，左手外展持伞避让肩膀。
  const umbrella=g.userData.umbrella;
  if (umbrella) {
    umbrella.position.set(-.25, .04, .34);
    umbrella.rotation.set(-.04, 0, .12);
  }
  g.userData.walker={g,far,index,bag,prevYaw:g.rotation.y||0,turnRate:0,phaseSeed:((index*1.6180339)%1)*6.283};
}

export function posePupil(w,season,t,ds,dt,rain,near) {
  const a=w.g.userData.walker;
  const bag=a.bag;
  if(!near) {
    a.far.visible=true;
    if(a.rig) a.rig.model.visible=false;
    if(bag) {
      w.armR.rotation.set(.50,0,.31);
      bag.position.set(.435,.025,-.39);bag.rotation.set(.24,0,0);bag.scale.y=.76;
    }
    return;
  }
  a.far.visible=false;
  const rig=dress(a,season,!!bag || !!a.schoolbag?.visible);
  rig.model.visible=true;
  const speed=dt>0 && ds<3?ds/dt:0;
  const move=dt===0?(a.move||0):clamp(speed*1.9);
  a.move=move;
  // 估算转弯角速度，驱动行李箱转弯外弧
  const curYaw = w.g.rotation.y || 0;
  let dyaw = curYaw - (a.prevYaw || curYaw);
  while (dyaw > PI) dyaw -= PI * 2;
  while (dyaw < -PI) dyaw += PI * 2;
  a.turnRate = dt > 0.001 ? clamp(dyaw / dt, -2.5, 2.5) : (a.turnRate || 0) * 0.85;
  a.prevYaw = curYaw;

  const phase=w.phase*.93;
  // 错峰异步：每人使用黄金角独立频率与相位，避免 30 秒内出现全员同步转头或同步招手
  const seed = a.phaseSeed || (a.index * 1.618);
  const lookFreq = 1.15 + ((a.index % 5) * 0.27);
  poseWalk(rig,phase,move,bag?0:clamp((speed-2)/3)*.42,0,0,t+seed,true,{ near: true });
  const look=Math.sin(t*lookFreq+seed*1.7);
  rig.head.rotation.y+=look*.24;
  rig.head.rotation.x+=.04*Math.sin(t*(1.7+((a.index%4)*0.31))+seed);
  if(bag) {
    pullCase(rig,bag,t,move,rain,{ dt: dt || 0.016, turnRate: a.turnRate, umbrella: w.g.userData.umbrella });
    const hello=(a.index%4===3 || a.index===5) && !rain ? smooth((Math.sin(t*(0.72+(a.index%3)*0.19)+seed*2.3)-.52)*2.6) : 0;
    wave(rig,t+seed,hello);
  } else if(rain) holdUmbrella(rig, w.g.userData.umbrella);
}

const materials=new Map();
function part(parent,geo,color,x,y,z) {
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.76}));
  const mesh=new T.Mesh(geo,materials.get(color));
  mesh.position.set(x,y,z); parent.add(mesh);return mesh;
}
function notebook() {
  const book=new T.Group();
  for(const s of [-1,1]) {
    const page=new T.Group();book.add(page);page.rotation.z=s*.25;
    part(page,new T.BoxGeometry(.169,.011,.22),0x26796f,s*.084,0,0);
    part(page,new T.BoxGeometry(.16,.017,.211),0xfff7de,s*.082,.013,0);
    for(let i=0;i<4;i++)part(page,new T.BoxGeometry(.112,.002,.006),0x76869a,s*.082,.023,.032*i-.073);
  }
  return book;
}
function basketball() {
  const ball=new T.Group();
  part(ball,new T.SphereGeometry(.136,18,12),0xd66427,0,0,0);
  for(const [x,y] of [[0,0],[PI/2,0],[0,PI/2]]) {
    part(ball,new T.TorusGeometry(.135,.004,4,28),0x41291d,0,0,0).rotation.set(x,y,.35);
  }
  return ball;
}

export const recesses=[525,575,675,885,980];
export const breakAt=m=>recesses.find(start=>m>=start && m<start+12);
const places=[
  // 横向、纵向坐标，面向角，出门顺序。两条通道绕开台阶前的老师。
  [.61,43.52,-2.27,0],[-.2,43.68,2.27,2],
  [-1.36,43.65,2.95,1],[-2.8,43.91,2.16,3],
  [2.52,44.02,-2.05,6],[3.47,43.4,-1.42,8],
  [-4.48,44.25,2.1,5],[1.76,44.32,-2.22,4]
];
function personalPose(a,r,t,still) {
  const i=a.index;
  const [left,right]=r.sides;
  const beat=Math.sin(t*2.4+i);
  r.torso.rotation.z+=.025*beat*still;
  r.head.rotation.y+=still*.21*Math.sin(t*1.6+i);
  r.head.rotation.x+=still*(.045*beat+.05);
  if(i===0){
    // 两手托住作业本，旁边的同学跟着低头看。
    for(const {s,arm,elbow} of r.sides){
      arm.rotation.x-=.31*still;
      arm.rotation.z-=s*.24*still;
      elbow.rotation.x-=1.41*still;
    }
    // 回教室时把本子收在身前。
    const carry=1-still;
    a.book.position.set(0,.29,.34-.145*carry);
    a.book.rotation.x=.24+1.18*carry;
    left.arm.rotation.x=left.arm.rotation.x*still-.17*carry;
    left.arm.rotation.z=left.arm.rotation.z*still+.16*carry;
    left.elbow.rotation.x=left.elbow.rotation.x*still-1.62*carry;
    left.elbow.rotation.z=.26*carry;
    r.head.rotation.x+=.35*still;
  }
  if(i===1) {
    r.head.rotation.x+=.31*still;
    r.torso.rotation.x+=.12*still;
    right.arm.rotation.x-=.4*still;
    right.elbow.rotation.x-=(1.04+.26*beat)*still;
  }
  if(i===2) {
    // 球从手下自由落下再反弹。每次触地后重新计算这一拍。
    const u=(t*1.32)%1;
    const bounce=4*u*(1-u);
    a.ball.position.set(-.39,.15+.65*bounce,.32);
    a.ball.rotation.x=t*3.4;
    left.arm.rotation.z-=.23*still;
    left.arm.rotation.x-=.31*still;
    left.elbow.rotation.x-=.86*still*Math.pow(bounce,3);
    r.head.rotation.x+=.24*still;
    const carry=1-still;
    a.ball.position.x+=.1*carry;
    a.ball.position.z-=.12*carry;
    a.ball.position.y=a.ball.position.y*still+.99*carry;
    left.arm.rotation.x=left.arm.rotation.x*still-.12*carry;
    left.elbow.rotation.x=left.elbow.rotation.x*still-1.1*carry;
  }
  if(i===3 || i===5) wave(r,t+i,still*smooth(beat+.24));
  if(i===4 || i===6 || i===7){
    right.arm.rotation.x-=.33*still;
    right.elbow.rotation.x-=(.88+.4*beat)*still;
    r.head.rotation.y+=.23*beat*still;
  }
}

export function schoolDay(campus) {
  const actors=places.map((_,index)=>{
    const g=new T.Group(), shadow=makeFootShadow(.39);
    g.add(shadow);campus.add(g);g.visible=false;
    const a={g,index,shadow};
    if(index===0) a.book=notebook();
    if(index===2) {a.ball=basketball();g.add(a.ball)}
    return a;
  });
  function update(day,m,t,season,badWeather) {
    const start=breakAt(m);
    const lunch=m>=720 && m<730;
    const active=day<=5 && (day!==5 || m<990) && !badWeather && (lunch || start!==undefined);
    for(const a of actors) {
      const {g,index:i}=a;
      g.visible=false;
      if(!active)continue;
      const [x,z,yaw,order]=places[i];
      const lane=x>-.5?1:-1;
      const door=-.5+.91*lane;
      const elapsed=lunch?m-720:m-start;
      const out=elapsed-(lunch ? order*.51 : (8-order)*.28);
      const back=elapsed-8.35-order*.23;
      if(out<0 || (!lunch && back>1.76))continue;
      let px,pz,rot,step,run,phase;
      if(lunch) {
        // 沿北门台阶下到横路，成对向西拐弯去食堂。
        const distance=out*(5.4+(i%3)*.28);
        const along=clamp((distance-3)/2);
        const bend=smooth(along);
        const crossZ=42.64+(i%3)*.43;
        px=door-(distance>3?(distance-3)*along:0);
        pz=48.33-(48.33-crossZ)*clamp(distance/5);
        if(px < -21.5)continue;
        rot=PI+bend*PI/2;step=1;run=.74;
        phase=distance*3.51+i;
      } else {
        const leaving=clamp(out/1.7), returning=clamp(back/1.76);
        const away=leaving-returning;
        const lateral=smooth((away-.48)/.52);
        px=door+(x-door)*lateral;pz=48.33+(z-48.33)*away;
        const forward=Math.atan2((x-door)*2.8*Math.sin(PI*clamp((away-.48)/.52)),z-48.33);
        const face=back>-.42?forward+(forward>0?-PI:PI):forward;
        step=Math.max(1-smooth((leaving-.88)/.12),smooth((back+.04)/.2));
        const turn=back>-.42?smooth((back+.42)/.55):step;
        rot=yaw+Math.atan2(Math.sin(face-yaw),Math.cos(face-yaw))*turn;
        run=.31*step;
        phase=(back>0?2-away:away)*Math.hypot(x-door,z-48.33)*4.35+i;
      }
      g.visible=true;
      g.position.set(px,.61+.57*smooth((pz-45.05)/1.55),pz);
      g.rotation.y=rot;
      const r=dress(a,season);
      poseWalk(r,phase,step,run,0,0,t+i,true);
      // 抬肘、收小臂，双手与对侧膝盖一同向前。
      for(const {s,arm,elbow} of r.sides){
        arm.rotation.x=(s*.56*Math.sin(phase)+.16)*step;
        elbow.rotation.x=-.14-step*(.38+run*.87);
        arm.rotation.z=s*(.1+.09*step);
      }
      r.torso.rotation.x*=.57;
      r.head.rotation.x*=.57;
      if(a.book && a.book.parent!==r.torso) {
        r.torso.add(a.book);a.book.position.set(0,.301,.34);a.book.rotation.x=.24;
      }
      if(a.book) a.book.visible=!lunch;
      if(a.ball) a.ball.visible=!lunch;
      if(!lunch) personalPose(a,r,t,1-step);
      else r.sides[0].elbow.rotation.z=0;
    }
  }
  let captureHidden = false;
  function setCaptureHidden(hide) {
    captureHidden = Boolean(hide);
    if (captureHidden) {
      for (const a of actors) a.g.visible = false;
    }
  }
  const wrappedUpdate = (day, m, t, season, badWeather) => {
    if (captureHidden) {
      for (const a of actors) a.g.visible = false;
      return;
    }
    update(day, m, t, season, badWeather);
  };
  return {
    update: wrappedUpdate,
    setCaptureHidden,
    snapshot: () => actors.filter((a) => a.g.visible).map((a) => a.g.position.toArray()),
  };
}

// 规划书第 10 页 · 20 秒放学示范片段（0–5s 老师收手让行 → 5–12s 两同学出楼梯口回头等同伴 → 12–20s 避开进门同学在梧桐道会合）
// 严格 0 新增 WebGL 纹理、复用雕塑人物骨架、三段可独立点击/暂停/跳过、退出 100% 隐藏不留残影。
export const DISMISSAL_DEMO_SEGMENTS = Object.freeze([
  { id: 'teacher_yield', start: 0, end: 5, label: '0–5s 老师让行', desc: '放学铃声刚落，中学部门口老师先微笑收手，侧身让出楼梯口通道。' },
  { id: 'wait_friend', start: 5, end: 12, label: '5–12s 回头等同伴', desc: '两位同学一前一后走出楼梯口，走在前面的同学停步回头等同伴跟上。' },
  { id: 'avenue_meet', start: 12, end: 20, label: '12–20s 梧桐道会合', desc: '二人自然侧步避开迎面返楼的同学，向东汇入傍晚的梧桐大道。' },
]);

export function createDismissalDemo(campus) {
  const root = new T.Group();
  root.name = 'v92DismissalDemo20s';
  root.visible = false;
  campus.add(root);

  let initialized = false;
  let teacherRig = null, stuARig = null, stuBRig = null, stuCRig = null;
  let teacherG = null, stuAG = null, stuBG = null, stuCG = null;

  function ensureActors() {
    if (initialized) return;
    initialized = true;
    const makeUnit = (profile) => {
      const g = new T.Group();
      const sh = makeFootShadow(0.39);
      g.add(sh);
      const rig = makePerson(profile, 'summer');
      g.add(rig.model);
      root.add(g);
      return { g, rig };
    };
    const tObj = makeUnit({
      tier: 'teacher', adult: true, style: 'briefcase', cut: 'side', glasses: true,
      shirt: 0x32465a, pants: 0x26313d, skin: 0xf1c7a3, hair: 0x2c221e, bagColor: 0x6b4128,
      height: 1.07, widthScale: 0.95,
    });
    const aObj = makeUnit({
      tier: 'secondary', style: 'tracksuit', cut: 'crop',
      shirt: white, uniform: blue[0], collar: true, pants: 0x1e304e, whiteShoes: true,
      bagType: 'backpack', bagColor: bags[0], skin: 0xeec39e, hair: 0x231e1a,
      height: 0.97, widthScale: 0.90,
    });
    const bObj = makeUnit({
      tier: 'secondary', style: 'skirt', cut: 'pony', slim: true,
      shirt: white, uniform: blue[1], collar: true, bowTie: true, tieColor: 0x913439,
      skirtColor: 0x263b5b, pants: 0x1e304e, whiteShoes: true,
      bagType: 'backpack', bagColor: bags[2], skin: 0xffd7b3, hair: 0x2b201c,
      height: 0.93, widthScale: 0.86,
    });
    const cObj = makeUnit({
      tier: 'secondary', style: 'tracksuit', cut: 'tousled',
      shirt: white, uniform: blue[2], collar: true, pants: 0x1e304e, whiteShoes: true,
      bagType: 'backpack', bagColor: bags[1], skin: 0xeec39e, hair: 0x231e1a,
      height: 0.96, widthScale: 0.89,
    });
    teacherG = tObj.g; teacherRig = tObj.rig;
    stuAG = aObj.g; stuARig = aObj.rig;
    stuBG = bObj.g; stuBRig = bObj.rig;
    stuCG = cObj.g; stuCRig = cObj.rig;
  }

  let active = false;
  let paused = false;
  let elapsed = 0;
  let captureHidden = false;
  const DURATION = 20;

  function segIndexAt(t) {
    if (t < 5) return 0;
    if (t < 12) return 1;
    return 2;
  }

  function start(segIdx = 0) {
    ensureActors();
    const s = DISMISSAL_DEMO_SEGMENTS[Math.max(0, Math.min(2, segIdx || 0))];
    elapsed = s.start;
    active = true;
    paused = false;
    root.visible = !captureHidden;
    applyFrame(elapsed);
    return getState();
  }

  function jumpToSegment(segIdx) {
    ensureActors();
    const s = DISMISSAL_DEMO_SEGMENTS[Math.max(0, Math.min(2, segIdx || 0))];
    elapsed = s.start;
    if (!active) active = true;
    root.visible = !captureHidden;
    applyFrame(elapsed);
    return getState();
  }

  function stop() {
    active = false;
    paused = false;
    root.visible = false;
  }

  function togglePause() {
    if (!active) return false;
    paused = !paused;
    return paused;
  }

  function setCaptureHidden(hide) {
    captureHidden = Boolean(hide);
    root.visible = active && !captureHidden;
  }

  function applyFrame(t) {
    if (!initialized) return;
    const baseY = 0.61;
    const stepLift = (z) => baseY + 0.52 * smooth((z - 45.05) / 1.65);

    // 1) 老师（0–5s：先轻微招手，随后收起手势、平稳向西侧步让出楼梯口）
    const yieldK = smooth(clamp((t - 1.2) / 2.6));
    const waveW = (1 - smooth(clamp((t - 0.6) / 1.5))) * 0.85;
    teacherG.position.set(-0.62 - yieldK * 1.38, stepLift(44.2), 44.2 - yieldK * 0.35);
    teacherG.rotation.y = PI - yieldK * 0.95;
    poseGuide(teacherRig, t + 1.4, waveW, { style: 'briefcase', near: true, yieldSide: yieldK, phaseSeed: 2.3 });

    // 2) 同学 A & B（5–12s：走出楼梯口，A 在 7.6–10.4s 放慢停步回头等 B 跟上；12–20s：并肩向东避开迎面 C，在梧桐道口会合）
    let ax, az, ayaw, amove, aHeadTurn = 0;
    let bx, bz, byaw, bmove;
    if (t < 5) {
      const k = smooth(t / 5) * 0.25;
      ax = 0.22; az = 48.1 - k * 1.8; ayaw = PI; amove = 0.35;
      bx = -0.35; bz = 48.5 - k * 1.2; byaw = PI; bmove = 0.25;
    } else if (t < 12) {
      const u = (t - 5) / 7;
      // A 前半段先下台阶到 z=43.8，中段停步回头看同伴，后段转身准备向东
      const aWalk = smooth(clamp(u / 0.42));
      ax = 0.22 + aWalk * 1.35;
      az = 47.65 - aWalk * 3.85;
      amove = u < 0.42 ? 0.92 : (u > 0.82 ? 0.65 : 0.04);
      const lookBack = smooth(clamp((u - 0.38) / 0.16)) * (1 - smooth(clamp((u - 0.78) / 0.18)));
      ayaw = PI + lookBack * 2.15 + smooth(clamp((u - 0.76) / 0.24)) * (-PI * 0.5);
      aHeadTurn = lookBack * 0.42;

      // B 稍慢 1.5s 出门，小步加快追上 A 并肩
      const bWalk = smooth(clamp((u - 0.16) / 0.68));
      bx = -0.35 + bWalk * 1.35;
      bz = 48.20 - bWalk * 4.90;
      bmove = (u > 0.14 && u < 0.88) ? 1.0 : 0.08;
      byaw = PI - smooth(clamp((u - 0.78) / 0.22)) * (PI * 0.5);
    } else {
      const u = clamp((t - 12) / 8);
      const eu = smooth(u);
      // 12–20s：沿横向道向东走至梧桐大道北口 (17.5, 44.2 -> 50.5)，中段 (u≈0.35..0.62) 微微向南侧步避开迎面返楼的 C
      const dodge = Math.sin(clamp((u - 0.28) / 0.36) * PI) * (u > 0.28 && u < 0.64 ? 1 : 0);
      const turnIntoAve = smooth(clamp((u - 0.72) / 0.28));
      ax = 1.57 + eu * 15.4;
      az = 43.80 - dodge * 0.85 + turnIntoAve * 6.2;
      ayaw = PI * 0.5 * (1 - turnIntoAve);
      amove = u < 0.96 ? 0.95 : 0.15;

      bx = 1.00 + eu * 15.3;
      bz = 43.30 - dodge * 0.65 + turnIntoAve * 5.8;
      byaw = PI * 0.5 * (1 - turnIntoAve);
      bmove = u < 0.96 ? 0.95 : 0.15;
    }
    stuAG.position.set(ax, stepLift(az), az);
    stuAG.rotation.y = ayaw;
    poseWalk(stuARig, t * 4.4, amove, 0, 0, 0, t + 0.3, false, { near: true });
    stuARig.head.rotation.y += aHeadTurn;

    stuBG.position.set(bx, stepLift(bz), bz);
    stuBG.rotation.y = byaw;
    poseWalk(stuBRig, t * 4.6 + 1.1, bmove, 0, 0, 0, t + 1.9, true, { near: true });

    // 3) 同学 C（12–20s 迎面从东往西返回教学楼，与 A/B 错身避让零碰撞）
    const cVis = t >= 11.4;
    stuCG.visible = cVis;
    if (cVis) {
      const cu = clamp((t - 11.4) / 8.6);
      const cx = 14.5 - cu * 15.2;
      const dodgeC = Math.sin(clamp((cu - 0.30) / 0.34) * PI) * (cu > 0.30 && cu < 0.64 ? 1 : 0);
      const cz = 44.65 + dodgeC * 0.82;
      stuCG.position.set(cx, stepLift(cz), cz);
      stuCG.rotation.y = -PI * 0.5;
      poseWalk(stuCRig, t * 4.5 + 2.4, cu < 0.95 ? 0.92 : 0.1, 0, 0, 0, t + 3.1, false, { near: true });
    }
  }

  function getCameraPose() {
    const seg = segIndexAt(elapsed);
    if (seg === 0) {
      return { camLocal: [-0.8, 2.7, 36.8], tgtLocal: [-0.6, 1.55, 44.6] };
    }
    if (seg === 1) {
      return { camLocal: [2.4, 2.65, 36.4], tgtLocal: [0.4, 1.5, 44.8] };
    }
    const u = clamp((elapsed - 12) / 8);
    const focusX = 2.0 + smooth(u) * 14.5;
    const focusZ = 43.8 + smooth(clamp((u - 0.72) / 0.28)) * 5.6;
    return {
      camLocal: [focusX - 4.8, 3.1, focusZ - 6.6],
      tgtLocal: [focusX + 1.2, 1.45, focusZ + 0.6],
    };
  }

  function getState() {
    const segIdx = segIndexAt(elapsed);
    const seg = DISMISSAL_DEMO_SEGMENTS[segIdx];
    const cam = getCameraPose();
    return {
      active,
      paused,
      elapsed: Number(elapsed.toFixed(2)),
      duration: DURATION,
      segIdx,
      segId: seg.id,
      segLabel: seg.label,
      segDesc: seg.desc,
      ended: active && elapsed >= DURATION - 0.02,
      camLocal: cam.camLocal,
      tgtLocal: cam.tgtLocal,
    };
  }

  function update(dt) {
    if (!active) return null;
    if (!paused) {
      elapsed = Math.min(DURATION, elapsed + Math.min(0.08, Math.max(0, dt || 0)));
    }
    applyFrame(elapsed);
    return getState();
  }

  return { start, jumpToSegment, stop, togglePause, setCaptureHidden, update, getState, isActive: () => active };
}
