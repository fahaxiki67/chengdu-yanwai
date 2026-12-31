// Local room coordinates. X is along the sill, the courtyard extends towards -Z.
// A small, illustrative campus diorama, no additional renderer or external images.
import * as T from 'three';

export function fitCabinets(id, root, scene, fac) {
  if (id !== 'dorm' && id !== 'shop') return;
  // The v83 GLB wraps the shelves in a solid cuboid. Keep only its back.
  const dorm = id === 'dorm';
  const [x,y,z,w,h,d] = dorm ? [1.78,1.02,2.85,.62,2.04,1.18] : [3.08,1.04,-.9,.72,2.08,1.32];
  const mat = new T.Matrix4();
  root.traverse(o=>{
    if (!o.isInstancedMesh || !/Furniture/i.test(o.name)) return;
    for(let i=0;i<o.count;i++) {
      o.getMatrixAt(i,mat);
      const v=mat.elements;
      if(Math.abs(v[12]-x)+Math.abs(v[13]-y)+Math.abs(v[14]-z)>.005) continue;
      mat.makeScale(.04,h,d).setPosition(x+w/2-.02,y,z);
      o.setMatrixAt(i,mat); o.instanceMatrix.needsUpdate=true;
      for(const s of [-1,1]) {
        fac.addBox(scene,0xe1e6e7,x,y,z+s*(d/2-.025),w,h,.05);
        fac.addBox(scene,0xd8dee2,x,y+s*(h/2-.04),z,w,.08,d);
      }
      if(dorm) fac.addBox(scene,0xc4c7cc,x,y,z,w,h,.035);
      else {
        for(let r=0;r<4;r++)for(let j=0;j<5;j++){
          fac.addBox(scene,0xfff6db,2.92,.67+r*.36,-1.34+j*.22,.056,.052,.056);
          fac.addBox(scene,0xffefd5,2.865,.54+r*.36,-1.34+j*.22,.01,.066,.09);
        }
      }
      break;
    }
  });
}

export function buildOutlook(root, scene, fac, classroom) {
  const group=new T.Group();
  group.position.set(classroom?4.66:0,0,classroom?0:-3.78);
  group.rotation.y=classroom?-Math.PI/2:0;
  scene.add(group);
  // Preserve door glass on the opposite wall and the fixed safety grilles.
  const m=new T.Matrix4();
  root.traverse(o=>{
    if(!o.isInstancedMesh || !/Glass|Metal/i.test(o.name)) return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const [x,y,z] = m.elements.slice(12,15);
      if(classroom && x<4) continue;
      if(/Metal/i.test(o.name) && !(classroom && Math.abs(z)<2.1 && Math.abs(y-1.94)<.01)) continue;
      o.setMatrixAt(i,m.makeScale(0,0,0));
    }
    o.instanceMatrix.needsUpdate=true;
  });
  const leaves=[];
  const base=classroom ? .995 : 1.04, height=classroom?1.9:1.58;
  for(const x of classroom?[-3.75,-1.25,1.25,3.75]:[-1.08,1.08]){
    const slider=new T.Group();
    group.add(slider); slider.position.set(x,base+height/2,-.07);
    if(classroom && Math.abs(x)<2) {
      for(const u of [-.7,0,.7])fac.addBox(slider,0xb2b8bc,u,0,0,.04,1.9,.04);
    }
    const panel=fac.addBox(slider,0xb5d4e4,0,0,0,2.16,height,.016,{opacity:.24});
    panel.material.depthWrite=false;
    for(const sign of [-1,1]){
      fac.addBox(slider,0xb2bfc6,sign*1.055,0,0,.045,height,.038);
      fac.addBox(slider,0xb2bfc6,0,sign*(height/2-.02),0,2.16,.04,.038);
    }
    fac.addBox(slider,0x536067,Math.sign(x)*1.01,-.24,.034,.04,.2,.04);
    leaves.push({slider,x});
  }
  // Batch repeated architecture and foliage by geometry.
  const rects=[], crowns=[], lights=[], clouds=[], stars=[];
  const block=(...p)=>rects.push(p);
  let seed=classroom?31:54;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const ground=classroom?-5.8:-4.2;
  block(0x88ab68,0,ground-.11,-34,184,.2,72);
  block(0xe7d6bb,0,ground,-8,134,.04,4.1);
  block(0xe8dfc5,0,ground,-16,3,.045,32);
  if(classroom){
    block(0xc65c46,0,ground+.03,-15,66,.04,5);
    for(let k=0;k<=5;k++)block(0xffe6c8,0,ground+.06,-12.5-k,66,.02,.035);
    for(const x of [-9,9])block(0xf2e9cc,x,ground+.06,-22,.09,.03,9);
    block(0xf2e9cc,0,ground+.06,-26.5,18,.03,.08);
  }
  for(let k=-5;k<=5;k++){
    const x=k*10,h=6+random()*10;
    block(0x9fb2b9,x,h/2-4,-54,9,h,6);
  }
  const distance=classroom?34:24;
  for(let wing=-1;wing<=1;wing++){
    const x=wing*20+(classroom?3:-2), z=-distance+Math.abs(wing)*3;
    const col=classroom?0xe6dac4:0xc0876d, n=wing===0?4:3;
    block(col,x,ground+n*1.6,z,19.8,n*3.2,4);
    block(0x754839,x,ground+n*3.2+.3,z,20.5,.64,4.6);
    for(let f=0;f<n;f++){
      const y=ground+f*3.2;
      block(0xffedcf,x,y+.18,z+2.24,20,.4,1);
      for(let i=-3;i<=3;i++){
        const u=x+i*2.7;
        const list=random()>.56?lights:rects;
        list.push([0x577687,u,y+1.78,z+2.04,2.18,1.95,.09]);
        block(0xe1e7da,u,y+1.78,z+2.11,.075,1.95,.07);
        block(0xf7e5c8,u,y+2.26,z+2.12,2.2,.08,.07);
      }
    }
  }
  function tree(x,z,h,r) {
    block(0x654833,x,ground+h*.43,z,.24,h*.86,.24);
    for(let j=0;j<15;j++){
      const a=j*2.4,t=Math.sqrt(random()),v=random()*.85+.7;
      crowns.push([[0x4f8550,0x779d49,0x397765,0x90b857,0x638e3c][j%5],
        x+Math.cos(a)*t*r,ground+h+(1-t)*r*1.26+random()*.8,z+Math.sin(a)*t*r,v*1.2,v,v*1.15]);
    }
  }
  for(let k=-7;k<=7;k++)tree(k*4,-distance+5+random(),3+random()*2,1.65);
  for(let k=-4;k<=4;k++)if(k!==0)tree(k*5.4,-5-random()*2,5.9+random()*1.3,2.1);
  for(let k=-5;k<=5;k++){
    const x=k*6+2;
    block(0x374f4c,x,ground+1.95,-10,.09,3.9,.09);
    lights.push([0xfff1ce,x,ground+4,-10,.32,.5,.32]);
  }
  for(let j=0;j<14;j++){
    const x=random()*96-48,y=6+random()*12;
    for(let k=0;k<4;k++)clouds.push([0xfff9ea,x+k*2,y+random()*1.2,-48,3+random()*2,1+random(),2]);
  }
  for(let j=0;j<120;j++)stars.push([0xfaf7e9,random()*110-55,5+random()*32,-48,.043,.043,.043]);
  const cube=fac.boxGeo(1,1,1), sphere=new T.IcosahedronGeometry(1,1);
  const solid=fac.stdMat(0xffffff,{unique:true});
  // The controller registers these unlit materials for disposal on exit.
  const plain=[];
  function batch(list,geo,unlit=false){
    const mat=unlit?new T.MeshBasicMaterial():solid;
    if(unlit)plain.push(mat);
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([c,x,y,z,w,h,d],i)=>{
      mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,new T.Color(c));
    });
    group.add(mesh);
    return mesh;
  }
  batch(rects,cube);batch(crowns,sphere);
  const glow=batch(lights,cube,true), cloud=batch(clouds,sphere,true), star=batch(stars,sphere,true);
  let amount=0;
  return {
    plain,
    light(night){
      scene.background.setHex(night?0x172a4b:0x8fcbed);
      cloud.visible=!night; star.visible=night;
      solid.color.setHex(night?0x96aacb:0xffffff);
      lights.forEach(([c],i)=>glow.setColorAt(i,new T.Color(night?0xffd78a:c)));
      glow.instanceColor.needsUpdate=true;
    },
    update(dt,open){
      amount+=((open?1:0)-amount)*(1-Math.exp(-dt*7));
      for(const {slider,x} of leaves){
        const moving=classroom?Math.abs(x)<2:x<0;
        slider.position.x=x+(moving?(classroom?Math.sign(x):1)*2.04*amount:0);
        slider.position.z=moving?-.08:-.16;
      }
    }
  };
}
