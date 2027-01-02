// 二层回廊与折返梯。局部坐标中，楼梯在 -Z，房间在 +X。教室与寝室各自保留原始房间坐标。
import * as T from 'three';
import { isInteriorPosBlocked } from './interior-data.js?v=92';

const H=3.8, A=-10, B=-13.52, L=-16, W=1.8, D=14, steps=11;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export class SchoolWing {
  constructor(cfg) {
    this.cfg=cfg;
    this.school=cfg.id==='classroom';
    this.doors=this.school?[-4.05,4.05]:[0];
    this.door=this.school?4.05:0;
    this.turn=this.school?0:Math.PI/2;
    this.group=new T.Group();
    this.group.position.set(this.school?-6.56:0,0,this.school?0:5.76);
    this.group.rotation.y=this.turn;
    this.name=this.school?'中学教学楼':'学生宿舍';
    this.target=this.school?'老教室':'寝室';
    this.zone='';
    this.path=null;
    this.textures=[];
  }
  local(x,z) {
    return this.school ? {u:x+6.56,v:z} : {u:5.76-z,v:x};
  }
  world(u,v) {
    return this.school ? {x:u-6.56,z:v} : {x:v,z:5.76-u};
  }
  // Same horizontal position can represent either storey. Always approach a step from the previous height.
  surface(x,z,previous,margin=.28) {
    const {u,v}=this.local(x,z);
    if(u>W-margin) {
      if(previous<-.32) return null;
      const inDoor=this.doors.some(d=>Math.abs(v-d)<=.76-margin);
      if(inDoor && u<=2.67) return 0;
      if(isInteriorPosBlocked(this.cfg,x,z,margin)) return null;
      return this.cfg.getFloorY(x,z);
    }
    if(u< -W+margin || v<L+margin || v>D-margin) return null;
    if(v>=A) {
      if(previous < -H/2) {
        if(v<A+margin && u>-.10-margin) return null;
        return -H;
      }
      if(v<A+margin && u<.10+margin) return null;
      return 0;
    }
    if(v<=B-margin) return -H/2;
    if(Math.abs(u)<.10+margin) return null;
    const ascent=clamp((A-v)/(A-B),0,1);
    return u<0 ? -H+ascent*H/2 : -ascent*H/2;
  }
  area(pos) {
    const {u,v}=this.local(pos.x,pos.z);
    if(u>2.04) return 'room';
    if(v<=B) return 'landing';
    if(v<A) return u<0?'flight1':'flight2';
    return pos.y < -H/2 ? 'lower':'upper';
  }
  // Substeps prevent diagonal movement from crossing the central rail; landing corner auto-glides around central post.
  move(pos,dx,dz) {
    const count=Math.ceil(Math.hypot(dx,dz)/.075)||1;
    const tryOne=(x,z)=>{
      const y=this.surface(x,z,pos.y);
      if(y==null || Math.abs(y-pos.y)>.27) return false;
      pos.set(x,y,z);
      return true;
    };
    let moved=false;
    for(let i=0;i<count;i++) {
      const x=pos.x+dx/count,z=pos.z+dz/count;
      if(tryOne(x,z) || (dx && tryOne(x,pos.z)) || (dz && tryOne(pos.x,z))) moved=true;
      else {
        // 折返楼梯半平台转角防卡墙：靠近中柱端头时自动向可行通道侧做微小滑动让位
        const loc = this.local(pos.x, pos.z);
        if (loc.v <= A + 0.35 && loc.v >= L + 0.35 && Math.abs(loc.u) < 0.42) {
          const nudgeU = loc.u >= 0 ? 0.08 : -0.08;
          const nudged = this.world(loc.u + nudgeU, loc.v - 0.05);
          if (tryOne(nudged.x, nudged.z)) { moved = true; continue; }
        }
        break;
      }
    }
    return moved;
  }
  place(ctrl,where) {
    this.path=null;
    ctrl.seatedId=ctrl.seatedInfo=null;
    ctrl.thirdPerson=false;
    let p;
    if(where==='room') p={...this.cfg.spawn,y:0};
    else if(where==='upper') p={...this.world(-.25,this.door),y:0,yaw:this.turn+Math.PI/2,pitch:-.09};
    else if(where==='stairs') p={...this.world(-.9,-7.55),y:-H,yaw:this.turn+Math.PI,pitch:.04};
    else p={...this.world(-.46,11.8),y:-H,yaw:this.turn+Math.PI,pitch:-.09};
    ctrl.pos.set(p.x,p.y,p.z);
    ctrl.yaw=ctrl.yawTarget=p.yaw;
    ctrl.pitch=ctrl.pitchTarget=p.pitch;
    this.zone=this.area(ctrl.pos);
  }
  // Join the route at the current stair flight, in either direction.
  guide(ctrl,up) {
    const {v}=this.local(ctrl.pos.x,ctrl.pos.z);
    const area=this.area(ctrl.pos);
    const route=[];
    const push=(u,v)=>route.push(this.world(u,v));
    if(up) {
      if(area==='lower') push(-.88,Math.max(-9.42,Math.min(v,-8.9)));
      if(area==='lower'||area==='flight1') push(-.88,-14.58);
      if(!['upper','flight2'].includes(area)) push(.88,-14.58);
      if(area!=='upper') push(.88,-9.12);
      push(.45,this.door);
      push(2.9,this.door);
      if(this.school) push(5.38,4.05);
      else push(5.1,0);
    } else {
      if(area==='upper') push(.88,Math.max(-9.42,Math.min(v,-8.9)));
      if(area==='upper'||area==='flight2') push(.88,-14.58);
      if(!['lower','flight1'].includes(area)) push(-.88,-14.58);
      if(area!=='lower') push(-.88,-9.12);
      push(0,11.8);
    }
    this.path={up,route};
  }
  step(ctrl,dt) {
    const {route,up}=this.path, t=route[0];
    const dx=t.x-ctrl.pos.x,dz=t.z-ctrl.pos.z,d=Math.hypot(dx,dz);
    const onStair=this.local(ctrl.pos.x,ctrl.pos.z).v<A+.55;
    let diff=Math.atan2(dx,dz)-ctrl.yaw;
    diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    ctrl.yawTarget=ctrl.yaw+diff;
    ctrl.pitchTarget=onStair?(up?.11:-.43):-.09;
    if(Math.abs(diff)>1.0) return false;
    if(d>.045) {
      const step=Math.min(d,dt*(onStair?2.05:3.05));
      if(step===0) return false;
      if(this.move(ctrl.pos,dx*step/d,dz*step/d)) return true;
      this.path=null;
      ctrl.ctx.showToast('已停步，可用摇杆调整位置。');
      ctrl._renderHUD();
      return false;
    }
    route.shift();
    if(!route.length) {
      this.path=null;
      ctrl.yawTarget=up?this.cfg.spawn.yaw:this.turn;
      ctrl.pitchTarget=-.12;
      ctrl.ctx.showToast(up?'到了，欢迎回到'+this.target+'。':'已回到一楼，继续向前可出楼。');
      ctrl._renderHUD();
    }
    return false;
  }
  dispose() { this.textures.forEach(tex=>tex.dispose()); this.path=null; }
}

// Remove only the original solid partition and its painted-on door from the v83 instances.
function openWall(root,school) {
  const m=new T.Matrix4();
  root.traverse(o=>{
    if(!o.isInstancedMesh) return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const [x,y,z]=m.elements.slice(12,15);
      const remove=school
        ? ((x< -4.54 && Math.abs(z)<.02 && y<2) || (x< -4.46 && Math.abs(Math.abs(z)-4.05)<.54 && y<2.2))
        : (z>3.65 && Math.abs(x)<.51 && y<2.18);
      if(remove) o.setMatrixAt(i,m.makeScale(0,0,0));
    }
    o.instanceMatrix.needsUpdate=true;
  });
}

export function buildWing(cfg,root,scene,disposables) {
  const wing=new SchoolWing(cfg), school=wing.school, group=wing.group;
  openWall(root,school);
  scene.add(group);
  const wall=0xfff6df, trim=school?0x32685d:0x375a78, band=school?0xa4c4b6:0x9dbacf;
  const wood=school?0x99502d:0xad6545, gold=0xffc561, dark=0x394949;
  const boxes=[],lights=[],leaves=[],shade=[];
  const block=(...args)=>boxes.push(args);
  const signs=[];
  const label=(txt,x,y,z,w,h,ry=0,bg=trim,fg=0xfff6df)=>signs.push({txt,x,y,z,w,h,ry,bg,fg});
  const rail=(x,y1,z1,y2,z2,c,r=.06)=>{
    const slope=-Math.atan((y2-y1)/(z2-z1));
    block(c,x,(y1+y2)/2,(z1+z2)/2,r,r,Math.hypot(y2-y1,z2-z1),slope);
  };
  function plant(x,y,z,size=1){
    block(0xa86043,x,y+.18,z,.33,.36,.33);
    block(0xd78e66,x,y+.35,z,.39,.08,.39);
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.16*size;
      leaves.push([[0x327558,0x72994c,0x4a905c][i%3],x+r*Math.cos(a),y+.37+size*(.24+.09*(i%3)),z+r*Math.sin(a),.105,.38*size,.085,.7*Math.sin(a),0,-.66*Math.cos(a)]);
    }
  }
  function board(y,z){
    const width=school?2.65:2.0;
    block(0x66412a,1.735,y+1.64,z,.10,1.17,width);
    block(school?0x205949:0xb8895b,1.67,y+1.64,z,.045,1.09,width-.075);
    label(school?'校 园 之 窗':'宿 舍 公 约',1.637,y+2.04,z,1.26,.21,-Math.PI/2);
    for(let i=0;i<4;i++){
      const p=z+(i-1.5)*width*.23;
      block([0xfff6d8,0xf4e1b1,0xe4efee,0xffead8][i],1.635,y+1.52,p,.026,.64,width*.2);
      block(i%2?0xb75441:0x29696c,1.615,y+1.73,p,.015,.067,width*.16);
      for(let j=0;j<5;j++) block(0x9c9280,1.614,y+1.6-j*.072,p,.014,.014,width*(j===4?.09:.15));
      block(0xd35639,1.604,y+1.83,p,.016,.04,.04);
    }
  }
  function door(y,z,text,open){
    for(const s of [-1,1]) block(wood,1.865,y+1.16,z+s*.785,.255,2.32,.096);
    block(wood,1.865,y+2.34,z,.265,.13,1.67);
    if(!open){
      block(wood,1.77,y+1.14,z,.094,2.28,1.47);
      block(0x583825,1.70,y+1.57,z,.055,.88,1.13);
      block(0xaacacc,1.665,y+1.57,z,.03,.78,1.03);
      for(const a of [-.25,.25]) block(wood,1.641,y+1.57,z+a,.028,.79,.043);
      block(wood,1.639,y+1.55,z,.03,.044,1.08);
      for(const a of [-.31,.31]) block(0x784128,1.695,y+.56,z+a,.065,.78,.55);
      block(0xffd379,1.62,y+1,z+.56,.15,.055,.23);
    } else {
      block(0xe6ba6b,1.90,y+.009,z,.34,.02,1.48);
      // Two leaves fold back against the classroom side of the wall.
      for(const s of [-1,1]){
        block(wood,2.04,y+1.12,z+s*1.19,.074,2.22,.72);
        block(0xc0d7d0,2.084,y+1.59,z+s*1.19,.022,.77,.53);
        block(0xd8af63,2.104,y+1.01,z+s*1.43,.068,.055,.16);
      }
    }
    label(text,1.686,y+2.66,z,1.24,.35,-Math.PI/2,open?0xa43e29:trim);
  }
  for(const y of [-H,0]){
    const upstairs=y===0, fy=upstairs?2:1;
    // Terrazzo slab, joint lines, colored edge and sunlight bands under the window bays.
    block(0xded6c6,0,y-.11,2,3.8,.22,24);
    for(let i=-9;i<=13;i++) block(0xbfb7a9,0,y+.001,i,3.6,.004,.014);
    for(let i=-1;i<=1;i++) block(0xbfb7a9,i,y+.001,2,.014,.004,24);
    for(const s of [-1,1]){
      block(trim,s*1.49,y+.004,2,.08,.009,24);
      block(0xb28c60,s*1.39,y+.004,2,.021,.009,24);
      block(0x92928b,s*1.766,y+.07,2,.09,.14,24);
    }
    // The right-hand wall is split at the actual walkable openings.
    let from=A;
    for(const z of [...(upstairs?wing.doors:[]),D+.76]){
      const end=z-.76, len=end-from, mid=(from+end)/2;
      block(wall,1.88,y+1.85,mid,.16,3.7,len);
      block(band,1.795,y+.6,mid,.045,1.2,len);
      block(trim,1.772,y+1.2,mid,.05,.054,len);
      if(end<D-.01)block(wall,1.88,y+3,z,.16,1.4,1.52);
      from=z+.76;
    }
    const doors=school?[-7.74,-4.05,4.05,8.05,12.1]:[-8,-4,0,4,8,12];
    doors.forEach((z,i)=>{
      const open=upstairs && wing.doors.includes(z);
      door(y,z,open?(school?'老教室 · '+(z<0?'前门':'后门'):'203 寝室'):fy+'0'+(i+1)+(school?' 教室':' 室'),open);
    });
    board(y,school?0:6);
    if(!school) board(y,-6);
    // Deep window reveals and unbroken views of the planted courtyard.
    block(wall,-1.89,y+.425,2,.18,.85,24);
    block(band,-1.788,y+.42,2,.035,.84,24);
    block(0xe8dbbf,-1.8,y+.885,2,.39,.08,24);
    block(wall,-1.89,y+3.25,2,.2,.77,24);
    for(let j=0;j<=8;j++){
      const z=A+j*3;
      block(wall,-1.81,y+1.81,z,.29,3.62,.29);
      block(band,-1.804,y+.57,z,.31,1.14,.31);
      if(j===8) break;
      block(0xa4afad,-1.858,y+2.41,z+1.5,.07,.065,2.92);
      block(trim,-1.823,y+1.07,z+1.5,.065,.065,2.92);
      for(const off of [1,2])block(0xb3b9b3,-1.86,y+1.91,z+off,.062,2,.057);
      shade.push([0xffedbd,-.6,y+.011,z+1.65,2.25,.003,2.5,0,.21]);
      if(j%2===0) {
        block(0xf1e6d3,0,y+3.39,z,3.6,.4,.24);
        block(0x867d6c,0,y+3.42,z+1.65,.36,.115,1.66);
        lights.push([0xfff5d7,0,y+3.349,z+1.65,.33,.058,1.60]);
      }
      if(j===2||j===6) plant(-1.465,y,z+.3,.95);
    }
    if(!school) {
      // Notice board, parcel cubbies, slippers and hung blue-white school uniforms distinguish the dormitory wing.
      for(const z of [2,10]){
        block(0x735041,1.57,y+.44,z,.44,.88,1.48);
        for(let a=0;a<3;a++)for(let b=0;b<3;b++){
          block(0x493e32,1.343,y+.163+a*.27,z+(b-1)*.46,.032,.22,.415);
          for(const s of [-1,1])block([0xc4dfdf,0xe4b871,0xded6c6][(a+b)%3],1.322,y+.11+a*.27,z+(b-1)*.46+s*.082,.062,.083,.126);
        }
      }
      // 宿舍走廊窗侧晾衣杆与晾晒的盐外蓝白校服（纯 InstancedMesh 几何，0 新增纹理）
      for (const hz of [-1.2, 6.2]) {
        block(0xb6bec4, -1.56, y + 2.34, hz, 0.032, 0.032, 1.56);
        for (const off of [-0.36, 0.34]) {
          // 衣架横梁 + 白衫主体 + 蓝肩袖片（对应盐外经典蓝白校服）
          block(0xd6c9b2, -1.56, y + 2.24, hz + off, 0.024, 0.024, 0.42);
          block(0xf5f4ec, -1.56, y + 1.92, hz + off, 0.055, 0.56, 0.38);
          block(0x23477c, -1.56, y + 2.12, hz + off, 0.062, 0.14, 0.42);
          block(0x1f3554, -1.56, y + 1.52, hz + off, 0.050, 0.26, 0.32);
        }
      }
    }
    block(wall,0,y+1.82,D+.09,3.9,3.64,.18);
    block(band,0,y+.57,D-.005,3.65,1.15,.041);
    if(upstairs){
      label(school?'静 心 求 学':'轻 声 慢 行',0,y+1.8,D-.05,2.02,.48,Math.PI);
      for(const s of [-1,1]) plant(s*1.32,y,13.57);
    } else {
      block(trim,0,y+1.15,D-.04,2.2,2.3,.1);
      for(const s of [-1,1])block(0xa8c2c4,s*.51,y+1.4,D-.111,.95,1.56,.06);
      label('出 口  ↓',0,y+2.66,D-.12,1.16,.36,Math.PI);
    }
    for(const s of [-1,1]) block(0x6c786d,s*.84,y+3.31,-7.6,.032,.58,.032);
    block(trim,0,y+2.92,-7.6,2.22,.44,.07);
    label(upstairs?'二楼   ·   下楼 ↘':'一楼   ·   ↖ 上楼',0,y+2.92,-7.556,2.2,.42);
    label(upstairs?(school?'老教室  201  ↗':'203  寝室  ↖'):'一楼   ·   出口 ↑',0,y+2.92,-7.644,2.2,.42,Math.PI);
    // Shadows under each floor beam.
    for(let z=-9;z<=13;z+=3)block(0xbaa98d,1.748,y+3.39,z,.085,.15,.32);
  }
  block(0xfff7e8,0,3.71,-1,3.97,.22,30.4);
  // Two connected flights with a full-width half landing. Actual risers match the smooth walking surface.
  const tread=(A-B)/steps, rise=H/2/steps;
  block(0xe2d7bf,0,-H/2-.105,(B+L)/2,3.65,.21,B-L);
  for(const s of [-1,1]){
    const start=s<0?-H:0;
    for(let i=0;i<steps;i++){
      const z=A-(i+.5)*tread;
      const y=start-s*(i+(s<0?1:0))*rise;
      block(0xdacdb9,s*.9,y-.155,z,1.79,.31,tread+.001);
      block(0x746659,s*.9,y-.065,z-s*tread*.475,1.79,.13,.022);
      block(i===0||i===steps-1?gold:trim,s*.9,y+.003,z-s*tread*.38,1.77,.008,.042);
      for(const x of [.084,1.71]){
        block(0x515e60,s*x,y+.45,z,.039,.96,.04);
      }
    }
    for(const x of [.084,1.71]){
      rail(s*x,start+1,A,-H/2+1,B,wood,.084);
      rail(s*x,start+.52,A,-H/2+.52,B,dark,.035);
    }
    block(wall,s*1.9,-.1,-13,.2,7.45,6);
    // Protect the floor edge opposite the accessible flight.
    const y=s<0?0:-H;
    if(s>0) block(band,.9,y+1.74,-10.04,1.8,3.48,.095);
    else {
      block(wood,-.9,y+1.03,-10,1.8,.095,.095);
      for(let j=0;j<=10;j++)block(dark,-1.74+j*.17,y+.51,-10,.036,1.02,.036);
    }
  }
  block(wall,0,-3.07,-16.07,3.95,4.37,.16);
  block(wall,0,3.16,-16.07,3.95,1.1,.16);
  for(const x of [-1.76,-.9,0,.9,1.76])block(0x889592,x,.86,-16,.075,3.54,.085);
  for(const y of [-.7,.5,1.7])block(0x889592,0,y,-16,3.62,.06,.08);
  label('1½   ·   右转上楼  →',0,-.48,-15.92,2.24,.37);
  label('↑  二 楼',.9,-1.82,-9.975,1.16,.37);
  // An exterior layer is shared by both floors, so trees pass the windows with true parallax.
  block(0x88a365,-6,-4.13,-2,22,.22,50);
  block(0xc6b597,-8,-4,-2,2.1,.08,44);
  for(let k=-6;k<=6;k++){
    const z=k*3.7;
    block(0x664e38,-6.4,-1.35,z,.26,5.3,.25);
    for(let j=0;j<9;j++){
      leaves.push([[0x6e9947,0x568459,0x95b957,0x5d995b][j%4],-6.4+Math.cos(j*2.4)*1.26,.46+Math.sin(j*1.72)*1.27,z+Math.sin(j*2.4)*1.4,1.3,1.2,1.4]);
    }
    block(0xe4d9c3,-15,1,z,4,10,3.75);
    for(let floor=0;floor<3;floor++)block(0x638196,-12.95,-2.13+floor*3.1,z,.14,1.9,2.7);
  }
  for(let j=-4;j<=4;j++){
    leaves.push([j%2?0x5b955e:0x82a754,j*2,-.7+Math.sin(j),-23,2.4,2.3,2.4]);
    block(0x765645,j*2,-2,-23,.29,4,.29);
  }
  const box=new T.BoxGeometry(), ball=new T.IcosahedronGeometry(1,1);
  const matte=new T.MeshStandardMaterial({roughness:.88});
  const glow=new T.MeshBasicMaterial();
  const sun=new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false});
  disposables.materials.push(matte,glow,sun);
  function batch(rows,geo,material){
    const part=new T.InstancedMesh(geo,material,rows.length);
    const object=new T.Object3D();
    rows.forEach(([c,x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
      object.position.set(x,y,z);object.scale.set(w,h,d);object.rotation.set(rx,ry,rz);object.updateMatrix();
      part.setMatrixAt(i,object.matrix);
      part.setColorAt(i,new T.Color(c));
    });
    group.add(part);
    return part;
  }
  batch(boxes,box,matte);batch(leaves,ball,matte);batch(lights,box,glow);
  const shafts=batch(shade,box,sun);
  // One canvas atlas for all wayfinding signs, with a single merged draw call.
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d'), vertices=[],uv=[],indices=[];
  const color=n=>'#'+n.toString(16).padStart(6,'0');
  signs.forEach(({txt,x,y,z,w,h,ry,bg,fg},i)=>{
    const col=i%2*512,row=Math.floor(i/2)*64;
    g.fillStyle=color(bg);g.fillRect(col,row,512,64);
    g.fillStyle=color(fg);g.textAlign='center';g.textBaseline='middle';
    g.font='bold 43px "PingFang SC", sans-serif';
    g.save();g.translate(col+256,row+33);g.scale(8*h/w,1);g.fillText(txt,0,0,w/h*60);g.restore();
    const n=vertices.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      vertices.push(x+(u-.5)*w*Math.cos(ry),y+(v-.5)*h,z-(u-.5)*w*Math.sin(ry));
      uv.push((col+2+508*u)/1024,1-(row+62-60*v)/1024);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  });
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace;wing.textures.push(tex);
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geom.setIndex(indices);
  const ink=new T.MeshBasicMaterial({map:tex});
  disposables.materials.push(ink); group.add(new T.Mesh(geom,ink));
  wing.setNight=night=>{
    shafts.visible=!night;
    matte.emissive.setHex(night?0x292627:0x22201b);
    glow.color.setHex(night?0xffda95:0xfff8df);
  };
  return wing;
}
