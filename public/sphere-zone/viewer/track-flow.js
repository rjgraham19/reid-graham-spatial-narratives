import * as THREE from 'three';
// World-space samples avoid UV seams and overlapping ribbons at corners.
export function createTrackFlow(points,zoneMagenta){
 const path=points.map(([x,y,z])=>new THREE.Vector3(x,z,-y));path.push(path[0].clone());
 const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));
 const total=lengths.at(-1),count=96,samples=Array.from({length:count},()=>new THREE.Vector4());
 const positions=new Float32Array(count*3),weights=new Float32Array(count),heads=new Float32Array(count);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('weight',new THREE.BufferAttribute(weights,1));geometry.setAttribute('head',new THREE.BufferAttribute(heads,1));
 const visible={value:1};
 // The scene's magenta with no white mixed in: brighter than the buildings, but the same hue.
 const raceColor={value:zoneMagenta.clone().multiplyScalar(.62/zoneMagenta.r)};
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{uRaceColor:raceColor,uVisible:visible,uPixels:{value:900}},
  vertexShader:`attribute float weight;attribute float head;varying float vHead;varying float vWeight;uniform float uPixels;void main(){vHead=head;vWeight=weight;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(180.,uPixels*.24/-mv.z);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying float vHead;varying float vWeight;uniform vec3 uRaceColor;uniform float uVisible;void main(){float r=length(gl_PointCoord-.5)*2.;float glow=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(uRaceColor*mix(.85,1.2,vHead),glow*vWeight*.19*uVisible);}`});
 const mesh=new THREE.Points(geometry,material);mesh.frustumCulled=false;mesh.name='Soft racing light';mesh.renderOrder=1;
 const at=(distance)=>{const s=((distance%total)+total)%total;let lo=0,hi=lengths.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(lengths[mid]>s)hi=mid;else lo=mid;}return path[lo].clone().lerp(path[hi],(s-lengths[lo])/(lengths[hi]-lengths[lo]));};
 return {mesh,attachRoad:road=>{
  road.material=road.material.clone();road.material.color.set(0x16171a);road.material.roughness=.95;road.material.metalness=0;road.material.envMapIntensity=.08;
  road.material.onBeforeCompile=shader=>{
   shader.uniforms.uRaceColor=raceColor;shader.uniforms.uRaceSamples={value:samples};shader.uniforms.uRaceVisible=visible;
   shader.vertexShader='varying vec3 vRaceWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRaceWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec3 vRaceWorld;uniform vec3 uRaceColor;uniform vec4 uRaceSamples[96];uniform float uRaceVisible;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec3 wash=vec3(0.);for(int i=0;i<96;i++){vec2 delta=vRaceWorld.xz-uRaceSamples[i].xy;wash+=uRaceColor*mix(.85,1.2,uRaceSamples[i].w)*exp(-dot(delta,delta)/.012)*uRaceSamples[i].z;}
    totalEmissiveRadiance+=uRaceColor*.013+wash*.95*uRaceVisible;`);
  };
 },attachArrows:arrows=>{
  arrows.material=arrows.material.clone();arrows.material.color.set(0xa49dcb);arrows.material.emissive.set(0x000000);arrows.material.roughness=.9;arrows.material.metalness=0;arrows.material.envMapIntensity=.1;
  arrows.material.onBeforeCompile=shader=>{
   shader.uniforms.uRaceSamples={value:samples};shader.uniforms.uRaceVisible=visible;
   shader.vertexShader='varying vec3 vArrowWorld;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvArrowWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec3 vArrowWorld;uniform vec4 uRaceSamples[96];uniform float uRaceVisible;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float hit=0.;for(int i=0;i<96;i++){vec2 d=vArrowWorld.xz-uRaceSamples[i].xy;hit=max(hit,exp(-dot(d,d)/.12)*uRaceSamples[i].z);}
    totalEmissiveRadiance+=vec3(1.08,1.0,1.42)*hit*uRaceVisible;`);
  };
 },update:(seconds,opacity)=>{
  visible.value=opacity;material.uniforms.uPixels.value=innerHeight*Math.min(devicePixelRatio,2)*1.37;
  for(let i=0;i<count;i++){
   const tail=i%32,phase=Math.floor(i/32)*total/3,p=at(-seconds*16+phase+tail*.16);
   const weight=Math.exp(-tail/10)*Math.sin(Math.min(1,(tail+1)/6)*Math.PI*.5);
   const head=Math.exp(-tail*tail/28);heads[i]=head;samples[i].set(p.x,p.z,weight,head);positions.set([p.x,p.y+.012,p.z],i*3);weights[i]=weight;
  }
  geometry.attributes.position.needsUpdate=true;geometry.attributes.weight.needsUpdate=true;geometry.attributes.head.needsUpdate=true;
 }};
}

