/* Google address suggestions for the home-visit address step. Does nothing until maps-key.js has a key. */
(function(){
const key=window.MAPS_KEY, body=document.getElementById('su-body');
if(!key||!body)return;
const note=document.querySelector('footer details p');
if(note)note.insertAdjacentHTML('beforeend',' If you ask for home lessons, what you type in the street box is sent to Google Maps to suggest addresses. Using those suggestions means you agree to the <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> and <a href="https://policies.google.com/privacy">Google&rsquo;s privacy policy</a>.');
let lib,token;
const load=()=>lib||(lib=new Promise((ok,no)=>{
 window.suMaps=()=>google.maps.importLibrary('places').then(ok,no);
 const s=document.createElement('script');
 s.src='https://maps.googleapis.com/maps/api/js?loading=async&callback=suMaps&key='+encodeURIComponent(key);
 s.onerror=no;document.head.append(s)}));
function attach(input){
 input.dataset.sg='1';input.autocomplete='off';
 const box=document.createElement('div');box.className='su-sg';box.hidden=true;
 box.innerHTML='<ul id="su-sg" role="listbox" aria-label="Address suggestions"></ul><p translate="no">Google Maps</p>';
 input.after(box);
 const list=box.firstChild;
 let items=[],on=-1,wait,run=0,picking=false;
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','su-sg');input.setAttribute('aria-expanded','false');
 const close=()=>{run++;clearTimeout(wait);box.hidden=true;items=[];on=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')};
 const mark=i=>{on=i;[...list.children].forEach((li,n)=>li.setAttribute('aria-selected',n===i));input.setAttribute('aria-activedescendant','su-sg'+i);list.children[i].scrollIntoView({block:'nearest'})};
 async function pick(p){
  close();picking=true;
  try{
   const place=p.toPlace();await place.fetchFields({fields:['addressComponents']});token=null;
   const get=(t,k)=>{const c=(place.addressComponents||[]).find(c=>c.types.includes(t));return c?c[k||'longText']:''};
   const street=(get('street_number')+' '+get('route')).trim();
   if(!input.isConnected||!street)return;
   const put=(id,v)=>{const el=document.getElementById('su-'+id);if(el&&(v||id==='postal')){el.value=v;el.removeAttribute('aria-invalid');el.dispatchEvent(new Event('change',{bubbles:true}))}};
   put('street',street);put('city',get('locality')||get('sublocality')||get('postal_town'));
   put('state',get('administrative_area_level_1'));put('postal',get('postal_code'));
   const code=get('country','shortText');
   if(code)put('country',new Intl.DisplayNames(['en'],{type:'region'}).of(code));
  }catch(e){console.warn('Address lookup failed',e)}finally{picking=false}
 }
 input.addEventListener('input',()=>{
  if(picking)return;
  clearTimeout(wait);const q=input.value.trim(),mine=++run;
  if(q.length<3){close();return}
  wait=setTimeout(async()=>{
   try{
    const P=await load();token=token||new P.AutocompleteSessionToken();
    const r=await P.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,sessionToken:token,includedRegionCodes:['ca'],locationRestriction:{south:44.96,west:-76.36,north:45.54,east:-75.24}});
    if(mine!==run||!input.isConnected||document.activeElement!==input)return;
    items=r.suggestions.map(s=>s.placePrediction).filter(Boolean);on=-1;
    list.textContent='';
    items.forEach((p,i)=>{const li=document.createElement('li');li.id='su-sg'+i;li.setAttribute('role','option');li.setAttribute('aria-selected','false');li.textContent=p.text.toString();
     li.addEventListener('mousedown',e=>e.preventDefault());li.addEventListener('click',()=>pick(p));list.append(li)});
    box.hidden=!items.length;input.setAttribute('aria-expanded',String(!!items.length));
   }catch(e){console.warn('Address suggestions unavailable',e);close()}
  },300);
 });
 input.addEventListener('keydown',e=>{
  if(box.hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();mark((on+(e.key==='ArrowDown'?1:on<0?0:-1)+items.length)%items.length)}
  else if(e.key==='Enter'&&on>=0){e.preventDefault();pick(items[on])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
 });
 input.addEventListener('blur',close);
}
new MutationObserver(()=>{const i=document.getElementById('su-street');if(i&&!i.dataset.sg)attach(i)}).observe(body,{childList:true,subtree:true});
})();
