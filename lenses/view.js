// Replacing models: keep the filename, export as GLB with embedded textures.
// A web server loads the GLBs directly. Double-click previews use the adjacent JS copies.
const {T, OrbitControls, RoomEnvironment, GLTFLoader}=window.R100Library;
const host=document.querySelector('#viewer'), statusEl=document.querySelector('#status');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.001,5);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
host.append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enablePan=false;
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.035).texture;
scene.environmentIntensity=.62;
function light(x,y,z,power,color){
 const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
}
light(-3,5,4,2,0xfff8ef);light(3,-1,2,1,0xd9e8ff);light(2,4,-4,3,0xe2ecff);
const loader=new GLTFLoader(), cache=new Map();
window.lensFiles={};
async function load(name){
 if(location.protocol!=='file:')return loader.loadAsync('lenses/'+name+'.glb');
 await new Promise((ok,fail)=>{
 const tag=document.createElement('script');tag.src='lenses/'+name+'.js';tag.onload=ok;tag.onerror=fail;document.head.append(tag);
 });
 const bytes=Uint8Array.from(atob(lensFiles[name]),c=>c.charCodeAt(0));
 delete lensFiles[name];
 return loader.parseAsync(bytes.buffer,'');
}
let current,selected,radius;
function draw(){renderer.render(scene,camera)}
controls.addEventListener('change',draw);
function reset(){
 if(!current)return;
 const stand=selected==='tripod';
 controls.enablePan=stand;
 controls.target.set(0,0,0);
 const direction=stand?new T.Vector3(-.24,.21,1).normalize():new T.Vector3(-.52,.85,1).normalize();
 const distance=stand?1.42*Math.max(1,.82/camera.aspect):radius*1.16/Math.sin(camera.fov*Math.PI/360)*Math.max(1,1/camera.aspect);
 camera.position.copy(direction).multiplyScalar(distance);
 controls.minDistance=stand ? .095 : radius*1.2;controls.maxDistance=Math.min(4,distance*2.5);
 controls.target.set(0,stand ? -.052 : 0,0);camera.position.add(controls.target);controls.update();draw()
}
new ResizeObserver(()=>{
 const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();reset()
}).observe(host);
async function show(name){
 selected=name;
 document.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.model===name));
 document.querySelectorAll('article').forEach(a=>a.hidden=a.id!==name);
 if(current)scene.remove(current);
 current=null;draw();statusEl.textContent='Loading model…';
 try{
 if(!cache.has(name))cache.set(name,load(name));
 const result=await cache.get(name);if(name!==selected)return;
 current=result.scene;
 const bounds=new T.Box3().setFromObject(current);
 current.position.sub(bounds.getCenter(new T.Vector3()));
 radius=bounds.getBoundingSphere(new T.Sphere()).radius;
 current.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=8});
 scene.add(current);statusEl.textContent='';renderer.domElement.setAttribute('aria-label',document.getElementById(name).querySelector('h2').innerText);reset()
 }catch(e){cache.delete(name);if(selected===name)statusEl.textContent='Unable to load this model.';console.error(e)}
}
document.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{if(location.hash.slice(1)===b.dataset.model)reset();else location.hash=b.dataset.model});
document.querySelector('#reset').onclick=reset;
// Link directly to any item using lense.html#tripod or a lens filename without .glb.
function fromHash(){
 const key=location.hash.slice(1);
 show([...document.querySelectorAll('[data-model]')].some(b=>b.dataset.model===key)?key:'canon-50');
}
window.addEventListener('hashchange',fromHash);
fromHash();
