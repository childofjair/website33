
let photos=window.galleryPhotos;
const source=item=>"gallery/"+item.file+"?v="+item.version;
const grid=document.querySelector('#grid'),dialog=document.querySelector('dialog'),photo=document.querySelector('#photo');
let collection=[],position=0;
// Fetch the next row just before it comes into view. Keep distant rows off the network.
const nearby=new IntersectionObserver(entries=>{
 for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const img=entry.target;
   img.src=img.dataset.preview;
   nearby.unobserve(img);
 }
},{rootMargin:'240px 0px'});
function show(i){
 position=(i+collection.length)%collection.length;
 const item=collection[position];
 // Use a full-frame WebP for large uploads. Only the Original link requests the huge file.
 photo.onerror=item.large?()=>{photo.onerror=null;photo.src=source(item)}:null;
 photo.src=item.large?'gallery/'+item.large:source(item);
 const full=document.querySelector('#full');
 full.href=source(item);
 full.hidden=!item.large;
 photo.alt=item.album+' photograph '+(position+1);
 document.querySelector('#number').textContent=(position+1)+' / '+collection.length;
 const credit=document.querySelector('#original');
 credit.hidden=!item.post;
 if(item.post)credit.href='https://www.instagram.com/p/'+item.post+'/';
 if(!dialog.open)dialog.showModal();
}
function refresh(){
 dialog.close();
 const key=location.hash.slice(1);
 const filter=['street','skate','next-tag','robotics'].includes(key)?key:'all';
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+filter));
 collection=photos.filter(x=>filter==='all'||x.album===filter);
 nearby.disconnect();
 grid.replaceChildren();
 if (!collection.length) grid.textContent='No photos in this collection yet.';
 collection.forEach((item,i)=>{
   const button=document.createElement('button'),img=new Image();
   img.decoding='async';
   img.dataset.preview=item.thumb?'gallery/'+item.thumb:source(item);
   img.onerror=()=>{img.onerror=null;img.src=item.large?'gallery/'+item.large:source(item)};
   if(i<(innerWidth<=670?2:3)){
     img.fetchPriority='high';
     img.src=img.dataset.preview;
   }else nearby.observe(img);
   img.alt=item.album+' photograph '+(i+1);
   button.append(img);button.onclick=()=>show(i);grid.append(button);
 });
}
document.querySelector('#prev').onclick=()=>show(position-1);
document.querySelector('#next').onclick=()=>show(position+1);
document.querySelector('#exit').onclick=()=>dialog.close();
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')show(position-1);if(e.key==='ArrowRight')show(position+1)};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
window.addEventListener('hashchange',refresh);
refresh();

if (['file:'].includes(location.protocol) || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
  let loading=false;
  setInterval(()=>{
    if(document.hidden || dialog.open || loading)return;
    loading=true;
    const script=document.createElement('script');
    script.src='gallery/photos.js?refresh='+Date.now();
    script.onload=script.onerror=()=>{
      script.remove();
      loading=false;
      if(JSON.stringify(photos)!==JSON.stringify(window.galleryPhotos)){
        photos=window.galleryPhotos;
        refresh();
      }
    };
    document.head.append(script);
  },2000);
}
