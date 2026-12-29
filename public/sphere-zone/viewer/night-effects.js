import * as THREE from 'three';
const RIM_CROSSINGS={samples:1952,hidden:[[12,438],[1445,1472]]};
// Shared by the Sphere's shell and its lit rim: how magenta a point is, from its outward direction and height (0 base, 1 crown).
export const shellSwoop=`float shellSwoop(vec3 n,float h){
 float side=smoothstep(-.15,1.,dot(normalize(n.xz+vec2(1e-5)),vec2(.05,.999)));
 return (1.-smoothstep(.02,mix(.18,.78,side*side*side),h))*mix(.6,.92,side);
}\n`;
// Trace the base's actual rounded footprint, without lighting its triangulation.
function addZoneRim(base,zoneMagenta){
 const positions=base.geometry.attributes.position,unique=new Map();let top=-Infinity;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i);top=Math.max(top,positions.getY(i));
  unique.set(`${x.toFixed(5)},${z.toFixed(5)}`,{x,z});
 }
 const points=[...unique.values()].sort((a,b)=>a.x-b.x||a.z-b.z);
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const half=list=>{const result=[];for(const p of list){while(result.length>1&&cross(result.at(-2),result.at(-1),p)<=0)result.pop();result.push(p);}return result;};
 const lower=half(points),upper=half([...points].reverse());lower.pop();upper.pop();
 const hull=[...lower,...upper].map(p=>new THREE.Vector3(p.x,top+.003,p.z));
 // The road and its curbs sit above the rim. Let depth testing hide only the overlapping pixels.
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
  const j=(i+1)%samples.length;
  const a=samples[i],b=samples[j],n=normals[i],m=normals[j];
  // Hull normals point inward. Spread the halo outside the site, not across its surface.
  const corners=[a.clone().addScaledVector(n,.008),a.clone().addScaledVector(n,-.18),b.clone().addScaledVector(m,.008),b.clone().addScaledVector(m,-.18)];
  for(const k of [0,2,1,2,3,1]){vertices.push(...corners[k]);uvs.push(k%2,k<2?0:1);}
 }
 const group=new THREE.Group();group.name='T-ZONE outer edge glow';
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 // Keep the additive rim at its original peak (~1.7 linear), with white only in the core.
 const material=new THREE.ShaderMaterial({uniforms:{uMagenta:{value:zoneMagenta.clone().multiplyScalar(1.7/zoneMagenta.r)},uOpacity:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;uniform vec3 uMagenta;uniform float uOpacity;void main(){float d=vUv.x;float aa=max(fwidth(d),.015);float core=1.-smoothstep(.025,.065+aa,d);float halo=exp(-d*d*7.)*(1.-smoothstep(.75,1.,d));float glow=.42*core+.20*halo;gl_FragColor=vec4(mix(uMagenta,vec3(1.25,.02,.95),smoothstep(.03,.6,d))+vec3(.09*core),glow*uOpacity);}' });
 const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=5;group.add(mesh);
 base.add(group);return group;
}
// The two LED screens beside the stage, switched on: black at the head, lit the lounge's blue-purple from the foot, with a faint halo behind.
// Kept below the bloom threshold so the magenta stage stays the brightest thing in view.
const SCREEN_LEVEL=1;
function lightScreen(screen,scene){
 const toStage=`varying vec3 vStage;void main(){vec4 world=modelMatrix*vec4(position,1.);vec2 d=world.xz-vec2(-3.895,11.98);
  vStage=vec3(dot(d,vec2(.38,-.925)),world.y,dot(d,vec2(.925,.38)));gl_Position=projectionMatrix*viewMatrix*world;}`;
 screen.updateWorldMatrix(true,false);
 const position=screen.geometry.attributes.position,p=new THREE.Vector3(),box=new THREE.Box3();
 for(let i=0;i<position.count;i++){p.fromBufferAttribute(position,i).applyMatrix4(screen.matrixWorld);const x=p.x+3.895,z=p.z-11.98;box.expandByPoint(p.set(x*.38-z*.925,p.y,x*.925+z*.38));}
 const uniforms={uMin:{value:box.min},uMax:{value:box.max},uLevel:{value:SCREEN_LEVEL}};
 screen.material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:toStage,
  fragmentShader:`varying vec3 vStage;uniform vec3 uMin,uMax;uniform float uLevel;
   void main(){
    vec2 uv=(vStage.xy-uMin.xy)/(uMax.xy-uMin.xy);
    float face=step(uMax.z-.002,vStage.z)*step(.5,abs(normalize(cross(dFdx(vStage),dFdy(vStage))).z));
    // Black at the head, with only a little dark blue-purple at the foot, with a fine lit line at the edge (Reid's mock-up).
    vec2 inset=min(uv,1.-uv)*(uMax.xy-uMin.xy);
    float rise=pow(clamp(1.-uv.y,0.,1.),3.2)*mix(.72,1.,smoothstep(0.,.45,min(uv.x,1.-uv.x)));
    vec3 lit=mix(vec3(.002,.002,.008),vec3(.010,.009,.075),smoothstep(0.,.5,rise));
    lit=mix(lit,vec3(.050,.042,.27),smoothstep(.35,1.,rise));
    lit+=vec3(.26,.22,.62)*(1.-smoothstep(.0009,.0024,min(inset.x,inset.y)))*mix(.35,1.,1.-uv.y);
    gl_FragColor=vec4(mix(vec3(.004,.005,.009),lit*uLevel,face),1.);
   }`});
 screen.castShadow=true;
 const pad=.05,width=box.max.x-box.min.x,height=box.max.y-box.min.y;
 const halo=new THREE.Mesh(new THREE.PlaneGeometry(width+pad*2,height+pad*2),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:toStage,
  fragmentShader:`varying vec3 vStage;uniform vec3 uMin,uMax;uniform float uLevel;
   void main(){
    vec2 outside=max(max(uMin.xy-vStage.xy,vStage.xy-uMax.xy),0.);float d=length(outside)/${pad};
    gl_FragColor=vec4(vec3(.09,.075,.42)*mix(0.,.05,clamp((uMax.y-vStage.y)/(uMax.y-uMin.y),0.,1.))*uLevel*step(1e-5,d)*pow(max(1.-d,0.),4.),1.);
   }`}));
 const along=(box.min.x+box.max.x)/2,out=box.max.z-.004;
 halo.position.set(-3.895+.38*along+.925*out,(box.min.y+box.max.y)/2,11.98-.925*along+.38*out);
 halo.rotation.y=Math.atan2(.925,.38);halo.name='LED screen halo';halo.renderOrder=2;scene.add(halo);
}
// Feather the light across its width and filter subpixel strips at a distance.
const glowMaterial=(core,halo,width=.00165,falloff=180)=>new THREE.ShaderMaterial({
 uniforms:{uCore:{value:core},uHalo:{value:halo}},
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`varying float vAcross;
  void main(){
   vec3 center=(modelViewMatrix*vec4(0.,position.y,0.,1.)).xyz;
   vec3 axis=modelViewMatrix[1].xyz;
   vec3 across=normalize(cross(axis,center));
   vAcross=position.x;
   gl_Position=projectionMatrix*vec4(center+across*position.x,1.);
  }`,
 fragmentShader:`varying float vAcross;uniform vec3 uCore,uHalo;
  void main(){
   float width=max(${width},.92*fwidth(vAcross));
   float light=exp(-pow(abs(vAcross)/width,2.))*${width}/width;
   float halo=exp(-abs(vAcross)*${falloff.toFixed(1)});
   gl_FragColor=vec4(uCore*light+uHalo*halo,1.);
  }`,
 side:THREE.DoubleSide,forceSinglePass:true
});
// Lounge plan axes: u runs back from the entrance, w runs left to right as seen from it.
export const LOUNGE_AXIS=[.69025,.72357];
export function addNightAccents(model,scene,zoneMagenta,sphereLevel={value:1}){
 const portalPoints=[new THREE.Vector3(-3.715,0,12.286),new THREE.Vector3(-3.715,.402,12.286),new THREE.Vector3(-3.550,.402,11.885),new THREE.Vector3(-3.550,0,11.885)];
 const accents=[];
 let zoneRim,zoneBase;
 model.traverse(obj=>{
  if(!obj.isMesh)return;
  if(obj.name==='TZONE'){zoneBase=obj;}
  if(obj.name.startsWith('STAGE_SCREEN'))lightScreen(obj,scene);
  if(obj.name.startsWith('TRACK')&&obj.name!=='TRACK'){
   obj.material=obj.material.clone();obj.material.color.set(0x3b343d);obj.material.emissive.copy(zoneMagenta);obj.material.emissiveIntensity=.035;
  }
  if(obj.name==='TMO_STAGE'||/^TMO_STAGE_\d+$/.test(obj.name)){
   obj.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vStageWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStageWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.uniforms.uPortalCorner={value:portalPoints[1]};
    shader.uniforms.uPortalSpan={value:portalPoints[2].clone().sub(portalPoints[1])};
    shader.fragmentShader='uniform vec3 uPortalCorner,uPortalSpan;varying vec3 vStageWorld;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float rear=dot(vStageWorld.xz-vec2(-3.895,11.98),vec2(.925,.38));
     float shelter=(1.-smoothstep(.37,.44,vStageWorld.y))*(1.-smoothstep(-.08,.12,rear));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.43,.56),shelter);
     // Header band: a slightly lighter magenta along the top, so the edge stays crisp against the blue Sphere. Upright faces only, so the roof keeps its own colour.
     float headerUpright=1.-step(.5,abs(normalize(cross(dFdx(vStageWorld),dFdy(vStageWorld))).y));
     float headerFront=headerUpright*smoothstep(.21,.27,rear)*smoothstep(.398,.403,vStageWorld.y);
     float headerRise=clamp((vStageWorld.y-.403)/.057,0.,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.012,.33),headerFront*smoothstep(.3,1.,headerRise));`);
    // Light spilling onto the two wings and fascia follows the three existing strips.
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec3 delta=vStageWorld-uPortalCorner;
     float span=length(uPortalSpan);
     float x=dot(delta,uPortalSpan/span);
     float z=length(delta.xz-uPortalSpan.xz*x/span);
     float dx=abs(x-span*.5)-span*.5;
     float sideDist=length(vec2(dx,max(delta.y,0.)));
     float topDist=length(vec2(max(dx,0.),delta.y));
     float dist=length(vec2(min(sideDist,topDist),z));
     float wash=.26*exp(-dist*22.)+.48*exp(-dist*110.);
     vec3 spill=mix(vec3(.74,.004,.52),vec3(1.,.018,.42),smoothstep(.04,.41,vStageWorld.y));
     totalEmissiveRadiance+=spill*wash;
     totalEmissiveRadiance+=headerFront*(vec3(.10,.002,.065)*headerRise*headerRise+vec3(.9,.008,.5)*.45*pow(1.-headerRise,2.5));`);
   };
  }
  if(obj.name.startsWith('SPHERE_SHELL')){
   // Recover the full sphere from the cropped shell's equator and crown.
   obj.geometry.computeBoundingBox();
   const bounds=obj.geometry.boundingBox,center=bounds.getCenter(new THREE.Vector3());
   const radius=(bounds.max.x-bounds.min.x)*.5;
   center.y=bounds.max.y-radius;
   const halo=new THREE.Mesh(obj.geometry,new THREE.ShaderMaterial({
    uniforms:{uCenter:{value:center},uRadius:{value:radius},uLevel:sphereLevel,uBottom:{value:bounds.min.y-center.y}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.FrontSide,
    vertexShader:`uniform vec3 uCenter;
     varying vec3 vRay,vCenter,vSurface;
     void main(){
      vSurface=position-uCenter;
      vCenter=(modelViewMatrix*vec4(uCenter,1.)).xyz;
      // Give the edge filter room beyond the mesh silhouette.
      vRay=(modelViewMatrix*vec4(position+vSurface*.018,1.)).xyz;
      gl_Position=projectionMatrix*vec4(vRay,1.);
     }`,
    fragmentShader:`uniform float uRadius,uLevel,uBottom;
     varying vec3 vRay,vCenter,vSurface;
     ${shellSwoop}
     void main(){
      // Distance to the projected circle avoids facets in the thin bloom source.
      float d=1.-length(cross(normalize(vRay),vCenter))/uRadius;
      float aa=max(fwidth(d),.0001);
      float coverage=smoothstep(-aa,aa,d);
      float width=max(.0019,aa*.6);
      float core=exp(-pow(abs(d)/width,2.))*min(.0029/width,1.1);
      float glow=.7*exp(-abs(d)*75.)*coverage;
      vec3 ice=mix(vec3(.30,.27,1.6),vec3(1.3,.02,.82),shellSwoop(vSurface,(vSurface.y-uBottom)/(uRadius-uBottom))*.75)*glow+vec3(.50,.40,2.2)*core;
      gl_FragColor=vec4(ice*uLevel*uLevel,1.);
     }`}));
   halo.name='Sphere luminous rim';halo.renderOrder=4;accents.push({parent:obj,object:halo});
   // Soft light around the Sphere in the lounge's light purple, measured from its true outline so it never thickens the edge line.
   // It ends at the ground: from a low angle the full circle would otherwise show beneath the site.
   const aura=new THREE.Mesh(new THREE.SphereGeometry(radius*1.35,96,48),new THREE.ShaderMaterial({
    uniforms:{uRadius:{value:radius},uLevel:sphereLevel,uGround:{value:obj.geometry.boundingBox.min.y-center.y}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    vertexShader:'varying vec3 vRay,vCenter;void main(){vCenter=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;vRay=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(vRay,1.);}',
    fragmentShader:`uniform float uRadius,uLevel,uGround;varying vec3 vRay,vCenter;
     void main(){
      float d=length(cross(normalize(vRay),vCenter))/uRadius-1.;
      float fade=pow(1.-smoothstep(0.,.33,d),1.5);
      float light=(.26*exp(-max(d,0.)*46.)+.13*exp(-max(d,0.)*8.))*fade*smoothstep(-.004,.002,d);
      // Height, from the Sphere's centre, of the point where this line of sight passes closest to it.
      vec3 ray=normalize(vRay);
      float height=dot(ray*dot(vCenter,ray)-vCenter,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      light*=smoothstep(uGround,uGround+.3,height);
      gl_FragColor=vec4(vec3(.30,.235,1.)*light*uLevel*uLevel,1.);
     }`}));
   aura.position.copy(center);aura.name='Sphere outer glow';aura.renderOrder=3;accents.push({parent:obj,object:aura});
  }
 });
 if(zoneBase)zoneRim=addZoneRim(zoneBase,zoneMagenta);
 accents.forEach(({parent,object})=>parent.add(object));


 const portal=new THREE.Group();portal.name='Stage opening';
 const magentaGlow=glowMaterial(new THREE.Vector3(1.85,.09,.77),new THREE.Vector3(.29,.009,.12));
 function addStrip(a,b,material){
  const delta=b.clone().sub(a);
  const strip=new THREE.Mesh(new THREE.PlaneGeometry(.052,delta.length()),material);
  strip.position.copy(a).add(b).multiplyScalar(.5);
  strip.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  portal.add(strip);
 }
 // The two uprights of the opening, then the full width of the header: magenta light under the lettering. The lighter top is paint, not light.
 addStrip(portalPoints[0],portalPoints[1],magentaGlow);addStrip(portalPoints[2],portalPoints[3],magentaGlow);
 const headerPoint=(along,y)=>new THREE.Vector3(-3.895+.38*along+.925*.285,y,11.98-.925*along+.38*.285);
 addStrip(headerPoint(-.8,.403),headerPoint(.796,.403),magentaGlow);

 scene.add(portal);
 for(const t of [-.28,0,.28]){
  const light=new THREE.SpotLight(t===0?0xd6d3df:0xa47cde,.32,1.1,.42,.8,2);
  const x=-3.895+t*.38,z=11.98-t*.925;
  light.position.set(x+.175,.425,z+.072);light.target.position.set(x-.035,.07,z-.014);
  light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0001;light.shadow.normalBias=.001;
  scene.add(light,light.target);
 }
 return {update:(contextVisible,showZoneRim=true)=>{if(zoneRim){zoneRim.visible=showZoneRim&&zoneBase.material.opacity>0;zoneRim.children[0].material.uniforms.uOpacity.value=zoneBase.material.opacity/(zoneBase.userData.zoneFillOpacity??.85);}accents.forEach(({object})=>{if(object.isLineSegments)object.material.opacity=contextVisible?.72:.08;});}};
}
