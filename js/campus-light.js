// 盐外 · 梧桐道。共用网格和原有材质，独立的确定性采样不改变学生、天气的随机序列。
import * as THREE from 'three';

const { sin, cos, PI } = Math;
function noise(i) {
  const v = sin(i * 37.31 + 4.17) * 15431.49;
  return v - Math.floor(v);
}

// 叶团主体和边缘的叶片合为一个网格。保留旧球状几何给低矮草丛和雪帽。
export function makeCrown(detailed) {
  const shell = new THREE.SphereGeometry(1, 13, 9);
  const { position, uv } = shell.attributes;
  const xyz = [], coords = [], colors = [], indices = Array.from(shell.index.array);
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const normals = [];
  function radius(x, y, z) {
    return 0.96 + 0.14 * sin(6*x + 4*y) * cos(5*z - 3*y)
      + 0.09 * sin(8*z - 5*x) * cos(7*y + 3*x) + 0.047 * sin(11*x - 7*y + 5*z);
  }
  function point(p, n, tone, u, v) {
    xyz.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    const h = Math.min(1, Math.max(0, p.y * 0.5 + 0.5));
    colors.push((0.58 + 0.85*h)*tone, (0.77 + 0.52*h)*tone, (0.76 + 0.13*h)*tone);
    coords.push(u, v);
  }
  for (let i=0; i<position.count; i++) {
    v.fromBufferAttribute(position, i);
    const {x,y,z} = v, r = radius(x,y,z);
    const n = new THREE.Vector3(x + 0.18*sin(13*z), y + 0.17*cos(9*x), z + 0.18*sin(12*y)).normalize();
    point(v.multiplyScalar(r), n, 0.87 + (r-0.86)*1.14, uv.getX(i), uv.getY(i));
  }
  const side = new THREE.Vector3(), tangent = new THREE.Vector3();
  const count = detailed ? 90 : 21;
  for (let i=0; i<count; i++) {
    const a = i * 2.399963, y = (i+0.5)*2/count-1, r = Math.sqrt(1-y*y);
    const axis = v.set(r*cos(a), y, r*sin(a));
    const root = axis.clone().multiplyScalar(radius(axis.x, axis.y, axis.z) * 0.90);
    side.crossVectors(axis, up).normalize();
    tangent.crossVectors(side, axis);
    for (let j=-1; j<=1; j++) {
      const dir = axis.clone().addScaledVector(side, j*0.74).addScaledVector(tangent, noise(i+j*22)-0.35).normalize();
      const n = dir.clone().addScaledVector(up, 0.52).normalize();
      const length = 0.17 + noise(i*5+j)*0.083;
      const mid = root.clone().addScaledVector(dir, length*0.56);
      const tone = 1.05 + noise(i*4+j)*0.55;
      const start = xyz.length/3;
      point(root,n,0.73,0.5,0.2);
      point(mid.clone().addScaledVector(side, -0.066),n,tone,0.38,0.35);
      point(root.clone().addScaledVector(dir,length),n,tone*1.15,0.5,0.5);
      point(mid.clone().addScaledVector(side, 0.066),n,tone,0.62,0.35);
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  shell.setIndex(indices);
  for (const [name, data, size] of [['position',xyz,3],['normal',normals,3],['color',colors,3],['uv',coords,2]]) {
    shell.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  }
  return shell;
}

// 梧桐树高枝从两侧伸向道路上方。以树干为原点，不动地面树池或通行边界。
export function makeBoughs() {
  const pos=[], col=[], idx=[];
  const tube = (a,b,base,tip) => {
    const dir=b.clone().sub(a).normalize();
    const u=new THREE.Vector3().crossVectors(dir,new THREE.Vector3(0,0,1)).normalize();
    const v=new THREE.Vector3().crossVectors(dir,u);
    const k=pos.length/3;
    for(let j=0;j<6;j++){
      const side=u.clone().multiplyScalar(cos(j*PI/3)).addScaledVector(v,sin(j*PI/3));
      for(const p of [a.clone().addScaledVector(side,base),b.clone().addScaledVector(side,tip)]) {
        pos.push(p.x,p.y,p.z); col.push(0.23,0.158,0.096);
      }
      const l=k+j*2, m=k+(j+1)%6*2;
      idx.push(l,m,m+1,l,m+1,l+1);
    }
  };
  const P=(...p)=>new THREE.Vector3(...p);
  const joint=P(1.05,4.2,0.16), bend=P(2.12,5.01,0.22);
  tube(P(0,2.46,0),joint,0.20,0.135);
  tube(joint,bend,0.139,0.096);
  tube(joint,P(1.4,5.54,-1.2),0.102,0.04);
  tube(bend,P(3.5,5.86,-0.35),0.093,0.033);
  tube(bend,P(2.86,5.8,1.18),0.075,0.028);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

// 在路面自身计算树隙与灯下的光斑，不增加透明平面或纹理。
export function avenueSurface(material) {
  const state = new THREE.Vector4();
  material.customProgramCacheKey = () => 'yw-avenue-63';
  material.onBeforeCompile = shader => {
    shader.uniforms.ywDay = { value: state };
    shader.vertexShader = 'varying vec2 ywRoad;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n ywRoad = position.xz * vec2(6.4,56.0) + vec2(17.5,72.0);');
    shader.fragmentShader = `
      uniform vec4 ywDay;
      varying vec2 ywRoad;
      float leafHash(vec2 p){
        vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float leafNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(leafHash(i),leafHash(i+vec2(1,0)),f.x),
                   mix(leafHash(i+vec2(0,1)),leafHash(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 xy = ywRoad;
      float underTrees = smoothstep(57.,66.,xy.y)*(1.-smoothstep(93.,100.,xy.y));
      vec2 samplePt=xy + vec2(ywDay.x,0.18*ywDay.x);
      samplePt.x += .048 * sin(ywDay.w + xy.y*2.3);
      float canopy = .43*leafNoise(samplePt*.84)+.32*leafNoise(samplePt*3.3)+.25*leafNoise(samplePt*8.7);
      float aa=min(.2,length(fwidth(samplePt))*.35);
      float sunPatch = smoothstep(.53-aa,.63+aa,canopy);
      vec3 tint = mix(vec3(.53,.62,.66),vec3(1.35,1.24,1.05),sunPatch);
      outgoingLight *= mix(vec3(1.),tint,underTrees*ywDay.y);
      float lampZ = mod(xy.y+4.,8.)-4.;
      vec2 lampDist=vec2(3.3-abs(xy.x-17.5),lampZ);
      outgoingLight += vec3(.155,.084,.032)*exp(-dot(lampDist,lampDist)*.15)*underTrees*ywDay.z;
      #include <opaque_fragment>`);
  };
  return state;
}

// 近景用已有实例位置区分楼层和开间，窗内灯光跟着晚自习与熄灯作息。
export function dressFacades(wall, glass) {
  const light = new THREE.Vector3();
  wall.customProgramCacheKey = () => 'yw-masonry-63';
  wall.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 ywWall;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n ywWall = (instanceMatrix * vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 ywWall;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float heightFade = smoothstep(.6,8.5,ywWall.y);
      diffuseColor.rgb *= mix(vec3(.69,.74,.72),vec3(.99,.985,.94), heightFade);
      vec2 tile = vec2(ywWall.x+ywWall.z, ywWall.y)*vec2(3.5,7.);
      vec2 fw = max(fwidth(tile),vec2(.001));
      vec2 mortar = 1.-smoothstep(vec2(.012),.03+fw*.5,abs(fract(tile)-.5));
      float detail = max(mortar.x,mortar.y)*(1.-smoothstep(.12,.55,max(fw.x,fw.y)));
      diffuseColor.rgb *= 1.-.15*detail;`);
  };
  glass.customProgramCacheKey = () => 'yw-classroom-63';
  glass.onBeforeCompile = shader => {
    shader.uniforms.ywHours = { value: light };
    shader.vertexShader = 'varying vec4 ywWindow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 center = instanceMatrix[3].xyz;
      vec3 room = floor(center / vec3(4.8,3.2,4.8));
      float id = fract(sin(dot(room,vec3(13.73,87.19,24.37)))*431.71);
      float sash = length(instanceMatrix[0].xyz)>length(instanceMatrix[2].xyz) ? position.x : position.z;
      ywWindow = vec4(sash+.5,position.y+.5,id,center.y);`);
    shader.fragmentShader = 'uniform vec3 ywHours; varying vec4 ywWindow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float id = ywWindow.z;
      float curtain = (1.-smoothstep(.03,.084,abs(ywWindow.x-.5)-.21)) * step(.68,id);
      float topGlow = smoothstep(.2,.88,ywWindow.y);
      diffuseColor.rgb *= (.66+.28*id+.32*topGlow)*mix(.85,1.05,smoothstep(1.,16.,ywWindow.w));
      diffuseColor.rgb += vec3(.046,.061,.065)*topGlow*ywHours.x;
      diffuseColor.rgb += vec3(.036,.031,.021)*curtain*ywHours.x;
      float lit = smoothstep(.21,.28,id)*ywHours.y;
      float line = smoothstep(.72,.79,ywWindow.y)*(1.-smoothstep(.81,.88,ywWindow.y));
      vec3 lamp = mix(vec3(1.,.46,.14),vec3(1.,.73,.38),id);
      totalEmissiveRadiance = lamp*(.18+.38*topGlow+.30*line)*lit + vec3(.015,.023,.036)*ywHours.z;`);
  };
  return light;
}
