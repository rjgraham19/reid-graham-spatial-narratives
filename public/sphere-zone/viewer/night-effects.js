import * as THREE from 'three';
const RIM_CROSSINGS={samples:1952,hidden:[[12,438],[1445,1472]]};
// Trace the base's actual rounded footprint, without lighting its triangulation.
function addZoneRim(base,model){
 const positions=base.geometry.attributes.position,unique=new Map();let top=-Infinity;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i);top=Math.max(top,positions.getY(i));
  unique.set(`${x.toFixed(5)},${z.toFixed(5)}`,{x,z});
 }
 const points=[...unique.values()].sort((a,b)=>a.x-b.x||a.z-b.z);
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const half=list=>{const result=[];for(const p of list){while(result.length>1&&cross(result.at(-2),result.at(-1),p)<=0)result.pop();result.push(p);}return result;};
 const lower=half(points),upper=half([...points].reverse());lower.pop();upper.pop();
 const hull=[...lower,...upper].map(p=>new THREE.Vector3(p.x,top+.006,p.z));
 // Cut out crossings in plan, including translucent bridges that do not write depth.
 model.updateMatrixWorld(true);
 const blockers=[],ray=new THREE.Raycaster(),probeMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 model.traverse(obj=>{if(obj.isMesh&&/^(TRACK|WALKWAY)/.test(obj.name)){
  const proxy=new THREE.Mesh(obj.geometry,probeMaterial);proxy.matrixWorld.copy(obj.matrixWorld);blockers.push(proxy);
 }});
 const covered=p=>{const world=base.localToWorld(p.clone());world.y=100;ray.set(world,new THREE.Vector3(0,-1,0));return ray.intersectObjects(blockers,false).length>0;};
 const samples=[];
 for(let i=0;i<hull.length;i++){
  const a=hull[i],b=hull[(i+1)%hull.length],count=Math.max(1,Math.ceil(a.distanceTo(b)/.025));
  for(let j=0;j<count;j++)samples.push(a.clone().lerp(b,j/count));
 }
 const vertices=[],uvs=[],width=1;
 const normals=samples.map((p,i)=>{const tangent=samples[(i+1)%samples.length].clone().sub(samples[(i+samples.length-1)%samples.length]).normalize();return new THREE.Vector3(-tangent.z,0,tangent.x).multiplyScalar(width);});
 // Saved result of the crossing test for the current model (it froze the page for half a second). A changed base recomputes it.
 const saved=samples.length===RIM_CROSSINGS.samples;
 const hidden=samples.map((p,i)=>saved?RIM_CROSSINGS.hidden.some(([from,to])=>i>=from&&i<=to):covered(p));
 for(let i=0;i<samples.length;i++){
  const j=(i+1)%samples.length;if(hidden[i]||hidden[j])continue;
  const a=samples[i],b=samples[j],n=normals[i],m=normals[j];
  // Hull normals point inward. Spread the halo outside the site, not across its surface.
  const corners=[a.clone().addScaledVector(n,.008),a.clone().addScaledVector(n,-.18),b.clone().addScaledVector(m,.008),b.clone().addScaledVector(m,-.18)];
  for(const k of [0,2,1,2,3,1]){vertices.push(...corners[k]);uvs.push(k%2,k<2?0:1);}
 }
 probeMaterial.dispose();
 const group=new THREE.Group();group.name='T-ZONE outer edge glow';
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 const material=new THREE.ShaderMaterial({uniforms:{uOpacity:{value:1}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;uniform float uOpacity;void main(){float d=vUv.x;float aa=max(fwidth(d),.015);float core=1.-smoothstep(.025,.065+aa,d);float halo=exp(-d*d*7.)*(1.-smoothstep(.75,1.,d));float glow=.42*core+.20*halo;gl_FragColor=vec4(1.7,.09,.65,glow*uOpacity);}' });
 const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=5;group.add(mesh);
 base.add(group);return group;
}
export function addNightAccents(model,scene){
 const accents=[];
 let zoneRim,zoneBase;
 model.traverse(obj=>{
  if(!obj.isMesh)return;
  if(obj.name==='TZONE'){zoneBase=obj;}
  if(obj.name.startsWith('TRACK')&&obj.name!=='TRACK'){
   obj.material=obj.material.clone();obj.material.color.set(0x3b343d);obj.material.emissive.set(0x9a315e);obj.material.emissiveIntensity=.035;
  }
  if(obj.name==='TMO_STAGE'||/^TMO_STAGE_\d+$/.test(obj.name)){
   obj.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vStageWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStageWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vStageWorld;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float rear=dot(vStageWorld.xz-vec2(-3.895,11.98),vec2(.925,.38));
     float shelter=(1.-smoothstep(.37,.44,vStageWorld.y))*(1.-smoothstep(-.08,.12,rear));
     diffuseColor.rgb*=mix(1.,.22,shelter);`);
   };
  }
  if(obj.name.startsWith('SPHERE_SHELL')){
   const halo=new THREE.Mesh(obj.geometry,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.FrontSide,
    vertexShader:`varying vec3 vNormal;varying vec3 vView;void main(){vec3 p=position+normal*.003;vec4 mv=modelViewMatrix*vec4(p,1.);vNormal=normalize(normalMatrix*normal);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vNormal;varying vec3 vView;void main(){float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),6.);gl_FragColor=vec4(1.5,1.85,2.,rim*.65);}`}));
   halo.name='Sphere luminous rim';halo.renderOrder=4;accents.push({parent:obj,object:halo});
  }
 });
 if(zoneBase)zoneRim=addZoneRim(zoneBase,model);
 accents.forEach(({parent,object})=>parent.add(object));
 // Three recessed strips trace only the stage opening, not screens or roof edges.
 const portalPoints=[new THREE.Vector3(-3.715,.02,12.286),new THREE.Vector3(-3.715,.402,12.286),new THREE.Vector3(-3.550,.402,11.885),new THREE.Vector3(-3.550,.02,11.885)];
 const portalMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,.18,1.1),toneMapped:false});
 const portal=new THREE.Group();portal.name='Inner proscenium light';
 for(let i=1;i<portalPoints.length;i++){
  const a=portalPoints[i-1],b=portalPoints[i],delta=b.clone().sub(a);
  const strip=new THREE.Mesh(new THREE.CylinderGeometry(.0012,.0012,delta.length(),8),portalMaterial);
  strip.position.copy(a).add(b).multiplyScalar(.5);strip.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());portal.add(strip);
 }
 scene.add(portal);
 const spots=[];
 for(const t of [-.28,0,.28]){
  const light=new THREE.SpotLight(t===0?0xe2c6dd:0xd85aa6,.32,1.1,.42,.8,2);
  const x=-3.895+t*.38,z=11.98-t*.925;
  light.position.set(x+.175,.425,z+.072);light.target.position.set(x-.035,.07,z-.014);
  light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0001;light.shadow.normalBias=.001;
  scene.add(light,light.target);spots.push(light);
 }
 return {update:(contextVisible,showZoneRim=true)=>{if(zoneRim){zoneRim.visible=showZoneRim&&zoneBase.material.opacity>0;zoneRim.children[0].material.uniforms.uOpacity.value=zoneBase.material.opacity/(zoneBase.userData.zoneFillOpacity??.85);}portal.visible=contextVisible;spots.forEach(light=>light.intensity=contextVisible?.32:0);accents.forEach(({object})=>{if(object.isLineSegments)object.material.opacity=contextVisible?.72:.08;});}};
}
