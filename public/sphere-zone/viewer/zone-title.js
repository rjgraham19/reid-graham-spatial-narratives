import * as THREE from 'three';
export async function createSpatialZoneTitle(){
 const response=await fetch('sphere-zone-title.json');if(!response.ok)throw new Error('Title geometry unavailable');
 const data=await response.json();let geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setIndex(data.indices);
 geometry=geometry.toNonIndexed();geometry.computeVertexNormals();geometry.center();geometry.computeBoundingBox();
 const width=geometry.boundingBox.max.x-geometry.boundingBox.min.x;
 geometry.scale(1/width,1/width,3/width);
 const normals=geometry.attributes.normal,colors=[];
 for(let i=0;i<normals.count;i++){const face=Math.abs(normals.getZ(i))>.8;colors.push(...(face?[.93,.78,.87]:[.32,.07,.2]));}
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Rhino Sphere Zone spatial title';mesh.visible=false;
 return mesh;
}
// Render the supplied Rhino lettering once; reuse it in the accessible HTML controls.
// This preserves the modeled outlines and extrusion without a second animation loop.
export async function createZoneTitle(file='sphere-zone-title.json'){
 const response=await fetch(new URL(file,import.meta.url));if(!response.ok)throw new Error('Title geometry unavailable');
 const data=await response.json();
 let geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setIndex(data.indices);
 geometry=geometry.toNonIndexed();geometry.computeVertexNormals();geometry.center();geometry.computeBoundingBox();
 geometry.scale(1,1,3);
 const size=geometry.boundingBox.getSize(new THREE.Vector3()),width=size.x*1.06,height=size.y*1.6;
 const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial({color:0xf4dce9,roughness:.48,metalness:.15,side:THREE.DoubleSide});
 scene.add(new THREE.Mesh(geometry,material));scene.add(new THREE.AmbientLight(0xffffff,1.3));
 const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(-60,70,100);scene.add(key);
 const fill=new THREE.DirectionalLight(0xe54c9d,.65);fill.position.set(80,-20,30);scene.add(fill);
 const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,1000);camera.position.set(0,0,300);camera.lookAt(0,0,0);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(1400,Math.round(1400*height/width));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.render(scene,camera);
 const url=renderer.domElement.toDataURL('image/png');geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();
 return url;
}


