// 成都盐外 · 课间、午餐和寄宿生离返校。时间单位为校内模拟分钟。
import * as T from 'three';
import { makePerson, makeFootShadow, poseWalk } from './people.js?v=82';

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

// 手腕给出把手位置，箱体绕后轮倾斜。调整拉杆长度，保持轮子接地。
const wrist=new T.Vector3();
export function pullCase(rig,bag,t,move,raining) {
  const {arm,elbow}=rig.sides[1];
  arm.rotation.set(.52+.06*move,0,.32);
  elbow.rotation.set(-.18,0,0);
  wrist.set(0,-.286,.008);
  for(let j=elbow;j && j!==rig.model.parent;j=j.parent) {
    j.updateMatrix();
    wrist.applyMatrix4(j.matrix);
  }
  const angle=.17+.16*move+.012*Math.sin(t*12);
  bag.rotation.x=angle;
  const ground=.08*Math.sin(angle);
  bag.scale.y=(wrist.y-ground)/(.96*Math.cos(angle));
  bag.position.set(wrist.x,ground,wrist.z-(wrist.y-ground)*Math.tan(angle));
  if(raining) holdUmbrella(rig);
}

function holdUmbrella(rig) {
  rig.sides[0].arm.rotation.set(-.34,0,-.12);
  rig.sides[0].elbow.rotation.set(-1.55,0,0);
}

export function prepareWalker(g,index,bag=null) {
  const far=new T.Group();
  for(const child of [...g.children]) if(child!==g.userData.umbrella) far.add(child);
  g.add(far);
  // 留出右手拉箱，左手持伞。
  const umbrella=g.userData.umbrella;
  umbrella.position.set(-.18,0,.31);
  umbrella.rotation.z=.08;
  g.userData.walker={g,far,index,bag};
}

export function posePupil(w,season,t,ds,dt,rain,near) {
  const a=w.g.userData.walker;
  const bag=a.bag;
  if(!near) {
    a.far.visible=true;
    if(a.rig) a.rig.model.visible=false;
    if(bag) {
      w.armR.rotation.set(.52,0,.31);
      bag.position.set(.435,.025,-.39);bag.rotation.x=.26;bag.scale.y=.76;
    }
    return;
  }
  a.far.visible=false;
  const rig=dress(a,season,!!bag || !!a.schoolbag?.visible);
  rig.model.visible=true;
  const speed=dt>0 && ds<3?ds/dt:0;
  const move=dt===0?(a.move||0):clamp(speed*1.9);
  a.move=move;
  const phase=w.phase*.93;
  poseWalk(rig,phase,move,bag?0:clamp((speed-2)/3)*.42,0,0,t+a.index,true);
  const look=Math.sin(t*1.8+a.index*.8);
  rig.head.rotation.y+=look*.28;
  rig.head.rotation.x+=.045*Math.sin(2.6*t+a.index);
  if(bag) {
    pullCase(rig,bag,t,move,rain);
    const hello=(a.index%4===3 || a.index===5) && !rain ? smooth((look-.35)*2) : 0;
    wave(rig,t,hello);
  } else if(rain) holdUmbrella(rig);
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
  return {update,snapshot:()=>actors.filter(a=>a.g.visible).map(a=>a.g.position.toArray())};
}
