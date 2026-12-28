import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
// Site copy: the models are Draco-compressed (264 MB + 34 MB -> 10.9 MB + 1.8 MB) to fit the host's 25 MB file limit; the decoder is the site's own /draco/.
const draco=new DRACOLoader().setDecoderPath('/draco/');
const gltfLoader=()=>new GLTFLoader().setDRACOLoader(draco);
// Site copy: the page writes this viewer into its frame (iframe srcdoc), so the address has no query and an opaque origin. Options arrive as self.LVGP_QUERY, and messages use self.origin, which is the page's own origin.
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createTrackFlow} from './track-flow.js?v=magenta-head-1';
import {addNightAccents} from './night-effects.js?v=saved-rim-1';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const $=s=>document.querySelector(s),buttons=[...document.querySelectorAll('button')];
const labelArt={};
// The overview action sits beside the persistent camera controls.
$('.bottom').insertBefore($('#track'),$('.zoom'));
const closeupPanel=document.createElement('div');closeupPanel.className='closeup-context';closeupPanel.hidden=true;
const closeupTitle=document.createElement('h2');closeupPanel.append($('#back'),closeupTitle);$('.explorer').append(closeupPanel);
function updateCloseupTitle(id){
 closeupPanel.hidden=!['lounge','stage','sphere'].includes(id);
 closeupTitle.textContent=id==='stage'?'T-MOBILE STAGE':id==='lounge'?'VIEWING LOUNGE':'THE SPHERE';
 if(labelArt[id]){const image=new Image();image.src=labelArt[id];image.alt=closeupTitle.textContent;closeupTitle.replaceChildren(image);}
}
// Site copy: the lettering is saved as images (labels/, rendered from the same title files with zone-title.js). Rendering it here took five extra WebGL scenes before the model could start.
function applyModeledLabels(){
 const urls={};
 for(const id of ['zone','lounge','stage','sphere'])urls[id]=new URL('labels/'+id+'.webp',import.meta.url).href;
 Object.assign(labelArt,urls);updateCloseupTitle(selected);
 const toggle=$('#context');toggle.setAttribute('aria-label','T-ZONE');toggle.lastChild.textContent='';const toggleImage=new Image();toggleImage.src=urls.zone;toggleImage.alt='';toggleImage.className='toggle-lettering';toggle.append(toggleImage);
 const apply=()=>{
  for(const [id,url] of Object.entries(urls)){
   const marker=$('#'+id+'-marker .marker-label');
   if(marker&&marker.querySelector('img')?.src!==url){
    marker.querySelectorAll('img').forEach(img=>img.remove());if(marker.firstChild?.nodeType===3)marker.firstChild.textContent='';const img=new Image();img.src=url;img.alt='';img.className='modeled-label';marker.prepend(img);
   }
  }
 };
 new MutationObserver(apply).observe(document.querySelector('.explorer'),{subtree:true,childList:true});apply();
}
const embedded=new URLSearchParams(self.LVGP_QUERY??location.search).has('embed');
document.documentElement.classList.toggle('embedded',embedded);
let pageVisible=!embedded,embedReady=false,openingStarted=false;
// The model can't be dragged until its opening move has landed, so a visitor scrolling past never catches it.
let locked=true;
function startEmbedded(){if(embedReady&&pageVisible&&!openingStarted){openingStarted=true;go('zone',true);}}
if(embedded)addEventListener('message',event=>{
 if(event.source!==parent||event.origin!==self.origin||event.data?.type!=='lvgp-visibility')return;
 pageVisible=!!event.data.visible;startEmbedded();
});
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),point=(x,y,z)=>new THREE.Vector3(x,z,-y);
const views={
 zone:{title:'SPHERE ZONE',description:'Explore the Sphere, stage, and viewing lounge.',target:point(-6.1,-12.3,.5),offset:point(20,-.2,6.5)},
 sphere:{title:'THE SPHERE',description:'The shell and its structural lattice.',target:point(-6.245,-9.716,1.8),offset:point(5,-8,5)},
 stage:{title:'T-MOBILE STAGE',description:'Stage, screens, and structural details.',target:point(-3.895,-11.98,.19),offset:point(1.45,-1.5,.43)},
 lounge:{title:'VIEWING LOUNGE',description:'Entrance terrace · Lounge · Upper deck',target:point(-3.15,-14.4,.08),offset:point(-.60,.63,.09)},
 track:{title:'FULL CIRCUIT',description:'The T-Zone in its race-day setting.',target:point(-17.76,-24.92,.5),offset:point(20,-.2,6.5)}
};
let selected='zone',motion=null,contextVisible=true,fade=null,renderer,controls,scene,camera;
let flowEnabled=!reduced.matches,flowTime=0,lastFrame=0;
const contextMeshes=[],groundMeshes=[];
let circuitGeometry=null;
// Optional local material study; the established pink treatment remains the default.
const outlineZone=new URLSearchParams(self.LVGP_QUERY??location.search).get('zoneStyle')==='outline';
const zoneFillOpacity=outlineZone?1:.85;
applyModeledLabels();
buttons.forEach(b=>b.disabled=true);
// Fit the circuit at the zone's established angle, with a small viewport margin.
function circuitOffset(aspect){
 const direction=views.zone.offset.clone().normalize();
 const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
 const up=new THREE.Vector3().crossVectors(direction,right);
 const tanV=Math.tan(THREE.MathUtils.degToRad(40)/2),tanH=tanV*aspect;
 let distance=0;
 const fit=p=>{const relative=p.sub(views.track.target),depth=relative.dot(direction);distance=Math.max(distance,depth+Math.abs(relative.dot(right))*1.06/tanH,depth+Math.abs(relative.dot(up))*1.06/tanV);};
 if(circuitGeometry){const p=circuitGeometry.geometry.attributes.position;for(let i=0;i<p.count;i++)fit(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(circuitGeometry.matrixWorld));}
 else for(const x of [-34.94,-.59])for(const y of [0,4])for(const z of [-3.86,53.71])fit(new THREE.Vector3(x,y,z));
 return direction.multiplyScalar(distance);
}
function go(id,opening=false){
 updateCloseupTitle(id);
 document.documentElement.classList.toggle('overview',id==='zone'||id==='track');
 selected=id;const v=views[id];$('#back').hidden=id==='zone';$('#track').hidden=false;$('#track').setAttribute('aria-pressed',String(id==='track'));
 $('#view-title').textContent=v.title;$('#view-description').textContent=v.description;
 if(!reduced.matches) $('.caption').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
 const aspect=$('#stage').clientWidth/$('#stage').clientHeight;
 const offset=id==='track'?circuitOffset(aspect):v.offset.clone().multiplyScalar(id==='zone'?Math.max(embedded?.74:1,(embedded?(innerWidth<=560?1.25:1.35):1.05)/aspect):(innerWidth<=560?(id==='lounge'?2.25:1.5):1)*(embedded&&innerWidth>560&&(id==='stage'||id==='sphere')?.75:1));
 motion={start:performance.now(),from:camera.position.clone(),targetFrom:controls.target.clone(),to:v.target.clone().add(offset),target:v.target.clone(),duration:reduced.matches?0:opening?2400:id==='lounge'?3850:2200};
 if(id==='lounge'&&!reduced.matches){
  motion.kind='lounge';motion.front=offset;motion.rear=point(.62,-.65,.16).multiplyScalar(innerWidth<=560?1.4:1);motion.sightline=point(-3.15,-14.4,.13);
 }
 $('#status').textContent='Drag to explore';
}
function zoom(factor){motion=null;camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update();}

// Distinguish the three broad ground islands from the smaller foreground shapes.
// Split by welded connectivity so the tint follows actual geometry, not a rectangular mask.
function shadeLargeGroundIslands(mesh){
 const geometry=mesh.geometry,positions=geometry.attributes.position,index=geometry.index;
 const parent=Array.from({length:positions.count},(_,i)=>i),welded=new Map();
 const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 const join=(a,b)=>{parent[find(a)]=find(b);};
 for(let i=0;i<positions.count;i++){
  const key=[positions.getX(i),positions.getY(i),positions.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
  if(welded.has(key))join(i,welded.get(key));else welded.set(key,i);
 }
 const count=index?index.count:positions.count,at=i=>index?index.getX(i):i;
 for(let i=0;i<count;i+=3){join(at(i),at(i+1));join(at(i),at(i+2));}
 const bounds=new Map();
 for(let i=0;i<positions.count;i++){
  const id=find(i),b=bounds.get(id)||[Infinity,-Infinity,Infinity,-Infinity],x=positions.getX(i),z=positions.getZ(i);
  b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],z);b[3]=Math.max(b[3],z);bounds.set(id,b);
 }
 const colors=new Float32Array(positions.count*3);
 for(let i=0;i<positions.count;i++){const b=bounds.get(find(i)),shade=(b[1]-b[0])*(b[3]-b[2])>5?.76:1;colors.fill(shade,i*3,i*3+3);}
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));mesh.material.vertexColors=true;
}

// Everything the opening view needs downloads together, not one file after another.
// Gets the reflections' own materials ready in the background, so making them doesn't hold up scrolling on the page.
// Three has no public way to do this; without it the reflections still work, they just take the page's time.
async function prepareReflections(pmrem,room){
 const small=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}),tone=renderer.toneMapping;
 try{
  pmrem._setSize(256);pmrem._allocateTargets().dispose();
  const parts=new THREE.Group();for(const m of [pmrem._ggxMaterial,pmrem._blurMaterial])if(m)parts.add(new THREE.Mesh(new THREE.BufferGeometry(),m));
  renderer.setRenderTarget(small);renderer.toneMapping=THREE.NoToneMapping;
  const ready=[renderer.compileAsync(room,new THREE.PerspectiveCamera(90,1,.1,100)),renderer.compileAsync(parts,new THREE.OrthographicCamera())];
  renderer.setRenderTarget(null);renderer.toneMapping=tone;
  await Promise.all(ready);
 }catch(error){console.warn('Reflections were not prepared ahead:',error);}
 finally{renderer.setRenderTarget(null);renderer.toneMapping=tone;small.dispose();}
}
const getJson=async file=>(await fetch(file)).json();
const baseModel=gltfLoader().loadAsync('lvgp.glb?v=draco-1'),headerFile=getJson('stage-header.json'),trackFile=getJson('track-path.json');
for(const file of [baseModel,headerFile,trackFile])file.catch(()=>{}); // reported where each is awaited
try{
 renderer=new THREE.WebGLRenderer({canvas:$('canvas'),antialias:true});renderer.debug.checkShaderErrors=false;renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2));renderer.setClearColor(0);renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=.68;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,.003,500);camera.position.copy(views.track.target).add(circuitOffset($('#stage').clientWidth/$('#stage').clientHeight));
 controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(views.track.target);controls.enableDamping=true;controls.dampingFactor=.08;controls.enableZoom=false;controls.enablePan=false;controls.enabled=false;controls.minDistance=.25;controls.maxDistance=200;controls.maxPolarAngle=Math.PI*.5;controls.addEventListener('start',()=>{motion=null;$('#status').textContent='Free orbit';});renderer.domElement.style.touchAction='pan-y';
 scene.add(new THREE.AmbientLight(0xffffff,Math.PI*.28));
 if(embedded){controls.touches.ONE=null;controls.touches.TWO=THREE.TOUCH.DOLLY_ROTATE;}
 const key=new THREE.DirectionalLight(0xffffff,Math.PI*.6);key.position.set(-8,18,-8);scene.add(key);scene.add(key.target);key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.bias=-.0001;key.shadow.normalBias=0;key.shadow.radius=1;
 const fill=new THREE.DirectionalLight(0xe5edff,Math.PI*.14);fill.position.set(8,6,20);scene.add(fill);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();await prepareReflections(pmrem,room);scene.environment=pmrem.fromScene(room,.04).texture;scene.environmentIntensity=.3;room.dispose();pmrem.dispose();
 const gltf=await baseModel;scene.add(gltf.scene);gltf.scene.updateMatrixWorld(true);circuitGeometry=gltf.scene.getObjectByName('TRACK');
 gltf.scene.traverse(obj=>{
  if(!obj.isMesh)return;
  obj.material.roughness=.72;obj.receiveShadow=true;obj.castShadow=!obj.name.startsWith("SPHERE")&&!obj.name.startsWith("TZONE")&&!obj.name.startsWith("GROUND")&&!obj.name.startsWith("TINTEDGLASS");
  if(obj.name.startsWith('SPHERE_SHELL')){
   obj.material=new THREE.MeshLambertMaterial({color:0x398da7,emissive:0x398da7,emissiveIntensity:.5,transparent:true,opacity:.86,depthWrite:false,side:THREE.FrontSide});obj.renderOrder=3;
  
  }else if(obj.name.startsWith('TINTEDGLASS')){
   obj.material=new THREE.MeshPhysicalMaterial({color:0xcd007f,metalness:0,roughness:.16,clearcoat:.55,clearcoatRoughness:.16,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,envMapIntensity:.10,emissive:0x8c0053,emissiveIntensity:.04});obj.renderOrder=2;
  }else if(obj.name.startsWith('RAILING_GLASS')){
   obj.material=new THREE.MeshPhysicalMaterial({color:0xe9cfdf,metalness:0,roughness:.08,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:.18});obj.castShadow=false;obj.renderOrder=2;
  }else if(obj.name.startsWith('MAGENTABUILDS')){
   obj.material=new THREE.MeshLambertMaterial({color:0xcd007f,side:THREE.DoubleSide,toneMapped:false});obj.material.shadowSide=THREE.BackSide;

  }else if(obj.name.startsWith('HELMET_')||obj.name.startsWith('CLUB_ACCENTS')){
   obj.material=new THREE.MeshLambertMaterial({color:0xcd007f,side:THREE.DoubleSide,toneMapped:false});
  }else if(obj.name.startsWith('SPHERE_BRACING')){obj.material.color.set(0xb4d9e2);obj.material.roughness=.55;}
  if(['TZONE','GROUND','TENTS','WALKWAY'].some(n=>obj.name===n||obj.name.startsWith(n+'_'))){
   const color=obj.name.startsWith('GROUND')?0xaf4079:obj.name.startsWith('TZONE')?0xaf4079:obj.name.startsWith('TENTS')?0xb84080:0xb94b88;
   obj.material=new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide,toneMapped:false,transparent:true,opacity:.85,depthWrite:false});
   // Bleachers were added on the TENTS source layer; keep their stacked faces opaque.
   if(obj.name.startsWith('TENTS')){obj.material.transparent=false;obj.material.opacity=1;obj.material.depthWrite=true;obj.castShadow=true;}
  }
  if(obj.name==='TMO_STAGE'||/^TMO_STAGE_\d+$/.test(obj.name)){
   obj.material=new THREE.MeshLambertMaterial({color:0xcd007f,side:THREE.DoubleSide,toneMapped:false});obj.material.shadowSide=THREE.BackSide;
  }
  if(obj.name==='TZONE'){
   obj.material=obj.material.clone();
   // Draw the translucent base before other transparent context and retain its depth.
   // A single pass prevents its nearly coplanar top/bottom faces from double blending.
   obj.renderOrder=-30;obj.material.depthWrite=true;obj.material.forceSinglePass=true;
   obj.material.polygonOffset=true;obj.material.polygonOffsetFactor=1;obj.material.polygonOffsetUnits=1;
   obj.material.opacity=zoneFillOpacity;obj.userData.zoneFillOpacity=zoneFillOpacity;
   if(outlineZone){obj.material.color.set(0x28272d);obj.material.transparent=false;}
   groundMeshes.push(obj);
  }
  else if(['GROUND','TENTS','WALKWAY'].some(n=>obj.name===n||obj.name.startsWith(n+'_'))){obj.material=obj.material.clone();obj.userData.originalColor=obj.material.color.clone();if(outlineZone){obj.material.color.set(0x1c1b20);obj.material.transparent=false;obj.material.opacity=1;obj.material.depthWrite=true;obj.material.shadowSide=THREE.BackSide;obj.castShadow=true;obj.receiveShadow=true;if(obj.name==='GROUND')shadeLargeGroundIslands(obj);}contextMeshes.push(obj);}
 });

 // Supplemental lettering from the updated model, without replacing the approved scene.
 const headerData=await headerFile;
 let headerGeometry=new THREE.BufferGeometry();
 headerGeometry.setAttribute('position',new THREE.Float32BufferAttribute(headerData.positions,3));
 headerGeometry.setIndex(headerData.indices);
 headerGeometry=headerGeometry.toNonIndexed();headerGeometry.computeVertexNormals();
 // Separate white sign faces from the extrusion returns, including letter counters.
 const headerNormals=headerGeometry.getAttribute('normal'),headerColors=new Float32Array(headerNormals.count*3);
 const fasciaNormal=new THREE.Vector3(.925,0,.38).normalize();
 for(let i=0;i<headerNormals.count;i++){
  const alignment=Math.abs(headerNormals.getX(i)*fasciaNormal.x+headerNormals.getZ(i)*fasciaNormal.z);
  const shade=alignment>.85?.78:.24;
  headerColors.set([shade,shade,shade],i*3);
 }
 headerGeometry.setAttribute('color',new THREE.BufferAttribute(headerColors,3));
 const headerMaterial=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
 // Keep even sunlit white below the scene's bloom threshold.
 headerMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(.9));\n#include <opaque_fragment>');};
 const stageHeader=new THREE.Mesh(headerGeometry,headerMaterial);
 stageHeader.position.set(.925*.003,0,.38*.003); // Clear the existing fascia surface to prevent coplanar flicker.
 stageHeader.name='Concert stage white header';stageHeader.receiveShadow=true;scene.add(stageHeader);
 const flow=createTrackFlow(await trackFile);scene.add(flow.mesh);
 gltf.scene.traverse(obj=>{if(obj.isMesh&&(obj.name==='TRACK'||/^TRACK_\d+$/.test(obj.name)))flow.attachRoad(obj);if(obj.isMesh&&obj.name.startsWith('YELLOWTRACKMARKS'))flow.attachArrows(obj);});
 const night=addNightAccents(gltf.scene,scene);
 // Preserve the original physical-material exposure without grading brand pinks.
 gltf.scene.traverse(obj=>{
  if(!obj.isMesh||!obj.material.isMeshStandardMaterial||obj.name.startsWith('TRACK')||obj.name.startsWith('TINTEDGLASS')||obj.name.startsWith('YELLOWTRACKMARKS'))return;
  obj.material.onBeforeCompile=shader=>{
   shader.uniforms.toneMappingExposure={value:.68};
   shader.fragmentShader=THREE.ShaderChunk.tonemapping_pars_fragment+'\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=ACESFilmicToneMapping(gl_FragColor.rgb);');
  };
 });
 const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});target.samples=4;
 const composer=new EffectComposer(renderer,target);composer.addPass(new RenderPass(scene,camera));
 composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1),.4,.6,1.05));composer.addPass(new OutputPass());
 // The detailed lounge is most of the download but only a few pixels wide in the opening view. The simpler lounge in
 // the base model stands in until it has arrived; then the two swap in one frame, never during a camera move.
 async function loadDetailedLounge(){
 const [detailedLounge,stairParts]=await Promise.all([gltfLoader().loadAsync('lounge-detailed.glb?v=draco-1'),getJson('stair-railings.json')]);
 const detail=new THREE.Group();detail.name='Detailed lounge';
 detailedLounge.scene.traverse(obj=>{
  if(!obj.isMesh)return;
  const layer=obj.userData.rhinoLayer||obj.name.replace('LOUNGE::','');
  obj.userData.rhinoLayer=layer;obj.castShadow=true;obj.receiveShadow=true;
  if(layer==='4.Railings::GlassRailings'){
   obj.material=new THREE.MeshPhysicalMaterial({color:0xe3cedb,metalness:0,roughness:.10,ior:1.5,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.22,depthWrite:false,side:THREE.FrontSide,envMapIntensity:.65});obj.castShadow=false;obj.renderOrder=2;
  }else if(layer==='5. Wall Glass::Glass'||layer==='7. Doors::DoorGlass'){
   obj.material=new THREE.MeshPhysicalMaterial({color:0xcd007f,metalness:0,roughness:.16,clearcoat:.55,clearcoatRoughness:.16,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,envMapIntensity:.10,emissive:0x8c0053,emissiveIntensity:.04});obj.castShadow=false;obj.renderOrder=2;
  }else{
   obj.material=new THREE.MeshLambertMaterial({color:0xcd007f,side:THREE.DoubleSide,toneMapped:false});obj.material.shadowSide=THREE.BackSide;
  }
 });
 const oldLounge=[];
 gltf.scene.traverse(obj=>{if(obj.isMesh&&['MAGENTABUILDS','CLUB_ACCENTS','HELMET_','TINTEDGLASS','RAILING_GLASS'].some(prefix=>obj.name.startsWith(prefix)))oldLounge.push(obj);});
 detail.add(detailedLounge.scene);
 // Stair infills share a Rhino layer with their frames; restore separate materials.
 const oldStairs=[];
 detailedLounge.scene.traverse(obj=>{if(obj.isMesh&&obj.userData.rhinoLayer==='10. Front Stairs::StairRailings')oldStairs.push(obj);});
 oldStairs.forEach(obj=>{obj.removeFromParent();obj.geometry.dispose();obj.material.dispose();});
 const railingGlass=new THREE.MeshPhysicalMaterial({color:0xe3cedb,roughness:.10,ior:1.5,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.22,depthWrite:false,side:THREE.FrontSide,envMapIntensity:.65});
 const railingFrame=new THREE.MeshLambertMaterial({color:0xcd007f,side:THREE.DoubleSide,toneMapped:false});
 stairParts.forEach(part=>{
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.positions,3));geometry.setIndex(part.indices);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,part.glass?railingGlass:railingFrame);mesh.name='STAIR_'+(part.glass?'GLASS_':'FRAME_')+part.id;
  mesh.castShadow=!part.glass;mesh.receiveShadow=true;mesh.renderOrder=part.glass?2:0;detail.add(mesh);
 });
 // Hand the geometry to the graphics card a piece per frame, off to the side, so the page never stalls on it.
 renderer.setRenderTarget(target);await renderer.compileAsync(detail,camera,scene);renderer.setRenderTarget(null);
 const nextFrame=()=>new Promise(resolve=>setTimeout(resolve,16));
 const meshes=[];detail.updateMatrixWorld(true);detail.traverse(obj=>{if(obj.isMesh)meshes.push(obj);});
 const bench=new THREE.Scene(),speck=new THREE.WebGLRenderTarget(1,1),plain=new THREE.MeshBasicMaterial();
 for(const mesh of meshes){
  const proxy=new THREE.Mesh(mesh.geometry,plain);proxy.frustumCulled=false;bench.add(proxy);
  const shadows=renderer.shadowMap.needsUpdate;renderer.setRenderTarget(speck);renderer.render(bench,camera);renderer.setRenderTarget(null);renderer.shadowMap.needsUpdate=shadows;
  bench.remove(proxy);await nextFrame();
 }
 speck.dispose();plain.dispose();
 while(motion)await nextFrame();
 oldLounge.forEach(obj=>{obj.removeFromParent();obj.geometry.dispose();obj.material.dispose();});
 scene.add(detail);renderer.shadowMap.needsUpdate=true;if(!pageVisible)rehearse();
 }
 reduced.addEventListener('change',()=>{flowEnabled=!reduced.matches;});
 const resize=()=>{const r=$('#stage').getBoundingClientRect();renderer.setSize(r.width,r.height,false);composer.setSize(r.width,r.height);const previousAspect=camera.aspect;camera.aspect=r.width/r.height;camera.updateProjectionMatrix();if(!$('#track').disabled&&Math.abs(previousAspect-camera.aspect)>.08)go(selected);};new ResizeObserver(resize).observe($('#stage'));resize();


 const markers=[
  {id:'zone',label:'T-ZONE',point:point(-6.18,-12.24,.04),wide:true},
  {id:'sphere',label:'THE SPHERE',point:point(-6.245,-9.716,3.7)},
  {id:'stage',label:'T-MOBILE STAGE',point:point(-3.8,-12.1,.5)},
  {id:'lounge',label:'VIEWING LOUNGE',point:point(-3.15,-14.4,.21)}
 ].map(m=>{
  const button=m.id==='lounge'?$('#lounge-marker'):$('#lounge-marker').cloneNode(true);
  button.id=m.id+'-marker';button.hidden=true;button.disabled=false;button.setAttribute('aria-label',m.label);
  button.querySelector('.marker-label').firstChild.textContent=m.label+' ';
  button.onclick=()=>go(m.id);if(m.id!=='lounge')$('#stage').append(button);return {...m,button};
 });
 $('#back').onclick=()=>go('zone');$('#track').onclick=()=>go('track');
 $('#context').onclick=()=>{
  contextVisible=!contextVisible;$('#context').setAttribute('aria-checked',String(contextVisible));
  fade={start:performance.now(),from:groundMeshes[0]?.material.opacity??1,to:contextVisible?zoneFillOpacity:0,colors:contextMeshes.map(o=>o.material.color.clone())};
  groundMeshes.forEach(o=>{o.visible=true;o.material.transparent=true;o.material.depthWrite=true;});
 };
 $('#in').onclick=()=>zoom(.8);$('#out').onclick=()=>zoom(1.25);$('#reset').onclick=()=>go(selected);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#error').hidden=false;buttons.forEach(b=>b.disabled=true);$('#error button').disabled=false;});
 const muted=new THREE.Color(outlineZone?0x1c1b20:0x28272d);
 const shadowEye=new THREE.Vector3(),shadowTarget=new THREE.Vector3();
 const tick=now=>{
  requestAnimationFrame(tick);
  const delta=lastFrame?Math.min((now-lastFrame)/1000,.05):0;lastFrame=now;
  if(embedded&&!pageVisible)return;
  if(flowEnabled&&!document.hidden)flowTime+=delta;
  flow.update(flowTime,reduced.matches&&!flowEnabled?0:selected==='lounge'?.35:1);
  night.update(contextVisible,['zone','track'].includes(selected));
  if(motion){
   const elapsed=Math.max(0,now-motion.start),ease=t=>t*t*(3-2*t);
   const t=motion.duration===0||reduced.matches?1:Math.min(1,elapsed/motion.duration);
   if(motion.kind==='lounge'&&!reduced.matches){
    if(elapsed<2050){const progress=Math.min(1,elapsed/1600),e=ease(progress),rearPosition=motion.target.clone().add(motion.rear);camera.position.lerpVectors(motion.from,rearPosition,e);camera.position.y=THREE.MathUtils.lerp(motion.from.y,rearPosition.y,1-Math.pow(1-progress,3));controls.target.lerpVectors(motion.targetFrom,motion.sightline,e);}
    else{const a=ease(Math.max(0,Math.min(1,(elapsed-2050)/1800)));const rear=motion.rear,front=motion.front;
     const theta0=Math.atan2(rear.x,rear.z),theta1=Math.atan2(front.x,front.z);let delta=theta1-theta0;if(delta>Math.PI)delta-=2*Math.PI;if(delta< -Math.PI)delta+=2*Math.PI;
     const theta=theta0+delta*a,r=THREE.MathUtils.lerp(Math.hypot(rear.x,rear.z),Math.hypot(front.x,front.z),a);
     camera.position.copy(motion.target).add(new THREE.Vector3(Math.sin(theta)*r,THREE.MathUtils.lerp(rear.y,front.y,a),Math.cos(theta)*r));controls.target.lerpVectors(motion.sightline,motion.target,a);
    }
   }else{const e=ease(t);camera.position.lerpVectors(motion.from,motion.to,e);controls.target.lerpVectors(motion.targetFrom,motion.target,e);}
   if(t===1)motion=null;
  }
  if(locked&&openingStarted&&!motion){locked=false;controls.enabled=true;document.documentElement.classList.add('unlocked');}
  if(fade){const t=reduced.matches?1:Math.min(1,(now-fade.start)/550);groundMeshes.forEach(o=>{o.material.opacity=THREE.MathUtils.lerp(fade.from,fade.to,t);if(t===1){o.visible=contextVisible;o.material.transparent=!(outlineZone&&contextVisible);o.material.depthWrite=true;}});contextMeshes.forEach((o,i)=>o.material.color.lerpColors(fade.colors[i],contextVisible&&!outlineZone?o.userData.originalColor:muted,t));if(t===1)fade=null;}
  controls.update();camera.near=Math.max(.001,camera.position.distanceTo(controls.target)/150);camera.updateProjectionMatrix();


  const azimuth=Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z)-Math.PI/6;
  const span=THREE.MathUtils.clamp(camera.position.distanceTo(controls.target)*.65,.6,22);
  key.target.position.copy(controls.target);
  key.position.copy(controls.target).add(new THREE.Vector3(span*2*Math.sin(azimuth),span*1.6,span*2*Math.cos(azimuth)));
  fill.position.copy(controls.target).add(new THREE.Vector3(-span*2*Math.sin(azimuth),span,-span*2*Math.cos(azimuth)));fill.target.position.copy(controls.target);fill.target.updateMatrixWorld();
  Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.01,far:span*8});key.shadow.camera.updateProjectionMatrix();
  // Shadows only change with the view or the T-Zone fade; redrawing them on every still frame was most of the work.
  if(fade||shadowEye.distanceToSquared(camera.position)>1e-10||shadowTarget.distanceToSquared(controls.target)>1e-10){renderer.shadowMap.needsUpdate=true;shadowEye.copy(camera.position);shadowTarget.copy(controls.target);}
  composer.render();
  const r=$('#stage').getBoundingClientRect(),wide=selected==='track';
  markers.forEach(m=>{
   const v=m.point.clone().project(camera);
   m.button.hidden=(m.wide? !!motion||selected!=='track' : !!motion||wide||selected!=='zone')||Math.abs(v.x)>.9||Math.abs(v.y)>.85||v.z>1||v.z< -1;
   if(m.wide){
    const anchorY=(-v.y*.5+.5)*r.height;
    const sphereTop=point(-6.245,-9.716,3.7).project(camera);
    const sphereY=(-sphereTop.y*.5+.5)*r.height;
    // Keep the connector attached to the ground while clearing the Sphere and its label.
    const length=Math.max(32,Math.min(64,anchorY-80));
    m.button.querySelector('.stem').style.height=length+'px';
   }
   m.button.style.left=((v.x*.5+.5)*r.width)+'px';m.button.style.top=((-v.y*.5+.5)*r.height)+'px';
  });
 };
 // Draws the opening move's last view once, unseen, so nothing is prepared for the first time while it plays.
 function rehearse(){
  const eye=camera.position.clone(),aim=controls.target;
  camera.position.copy(views.zone.target).add(views.zone.offset);camera.lookAt(views.zone.target);camera.updateMatrixWorld();
  night.update(contextVisible,true);renderer.shadowMap.needsUpdate=true;composer.render();
  camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
 }
 // Shaders and shadows are prepared before the model is announced, not during its opening move.
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.setRenderTarget(target);await renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);rehearse();
 buttons.forEach(b=>b.disabled=false);$('#loading').hidden=true;
 requestAnimationFrame(tick);
 loadDetailedLounge().catch(error=>console.warn('Keeping the simpler lounge:',error));
 if(embedded){embedReady=true;parent.postMessage({type:'lvgp-ready'},self.origin);startEmbedded();}else{openingStarted=true;go('zone',true);}
}catch(error){console.error(error);$('#loading').hidden=true;$('#error').hidden=false;$('#error button').disabled=false;}
























