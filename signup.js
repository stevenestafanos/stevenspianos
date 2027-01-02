(function(){
/* Sign-up form shown inside #signup-dialog */
/* Where sign-ups are sent. Empty means not connected yet. */
const ENDPOINT='https://script.google.com/macros/s/AKfycbwAqdTSexdVb_Zga1-BaSTB0iokN_c09IWq7sHKlYzluFToPLod84L6zppIkm7uQGK-/exec';
const dlg=document.getElementById('signup-dialog');
if(!dlg||!dlg.showModal)return;
const $=id=>document.getElementById('su-'+id);
let data={},at=-1,listOpen=false;
const adult=d=>d.age==='Adult (18+)';
const ages=[...Array(14)].map((_,i)=>String(i+4)).concat('Adult (18+)');
const countries=(()=>{try{const n=new Intl.DisplayNames(['en'],{type:'region'}),out=[];for(let a=65;a<91;a++)for(let b=65;b<91;b++){const c=String.fromCharCode(a,b),x=n.of(c);if(x&&x!==c&&!/Unknown|Pseudo/.test(x)&&!out.includes(x))out.push(x)}return out.sort((p,q)=>p.localeCompare(q))}catch(e){return['Canada','United States']}})();
const Q=[
{q:"Who's taking lessons?",hint:"Your details are only used to arrange your lessons.",req:1,fields:[{k:'first',l:'First name',ac:'given-name'},{k:'last',l:'Last name',ac:'family-name'}]},
{q:"How old is the student?",hint:"Young children are ready when they can read letters, or are just about to.",req:1,fields:[{k:'age',l:'Age',type:'select',o:ages}]},
{q:"Parent or guardian full name",req:1,when:d=>d.age&&!adult(d),fields:[{k:'pfirst',l:'First name'},{k:'plast',l:'Last name'}]},
{q:"Email address",req:1,fields:[{k:'email',l:'Email address',type:'email',ac:'email'}]},
{q:"Phone number",hint:"Include your country code if outside Canada.",req:1,fields:[{k:'phone',l:'Phone number',type:'tel',ac:'tel',p:'+1 613 555 0123'}]},
{q:"Where would you like your lessons?",req:1,radio:'place',o:["At the teacher's home (Kanata)","At the student's home","Online"]},
{q:"What's your address?",req:1,when:d=>d.place==="At the student's home",fields:[{k:'street',l:'Street address',ac:'address-line1'},{k:'street2',l:'Unit or apartment (optional)',ac:'address-line2',opt:1},{k:'city',l:'City',ac:'address-level2'},{k:'postal',l:'Postal code',ac:'postal-code'}]},
{q:"Where are you located?",hint:"City, plus province, state or country. For example: Montreal, QC, Canada",req:1,when:d=>d.place==='Online',fields:[{k:'where',l:'Your location'}]},
{q:"Which day(s) work for you?",req:1,check:'days',o:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']},
{q:"What times work best?",fields:[{k:'times',l:'Times',p:'e.g. weekday evenings',opt:1}]},
{q:"Have you played piano before?",req:1,radio:'exp',o:["No experience (Chopsticks doesn't count... yet)","Some experience","Currently taking lessons elsewhere"]},
{q:"What will you practise on?",req:1,radio:'instrument',o:['Acoustic piano','Digital piano (weighted keys)','Keyboard (unweighted, or not sure)','Nothing yet, planning to get one']},
{q:"What would you love to play?",check:'styles',o:['Classical','Jazz','Pop and contemporary','Not sure yet']},
{q:"Which music app(s) do you use?",hint:"Optional. It's a useful way to share musical ideas, so I can send you music to listen to.",when:adult,check:'apps',other:1,o:['Spotify','Apple Music','YouTube / YouTube Music','Amazon Music','Anghami']},
{q:"How did you hear about me?",radio:'heard',other:1,o:['Poster','Referral','Online search','Door flyer','Social media']},
{q:"Anything else I should know?",fields:[{k:'more',l:'Your note',type:'area',p:'Dreams of Carnegie Hall, a fear of scales, a neighbour who plays too loud: all welcome.',opt:1}]}
];
/* Home visits: the warning stays on unless the postal code is in an area served */
const SERVED=/^(K2[ABCEGHJKLMRSTVW]|K1Z|K4M|K0A(1L0|1T0|2Z0))/;
function area(){
 const box=$('area'),el=$('postal');if(!box||!el)return;
 const pc=el.value.toUpperCase().replace(/[^A-Z0-9]/g,''),ok=SERVED.test(pc);
 box.hidden=ok||pc.length<6;
 const t=ok||pc.length<6?'':'This may be outside my usual home-visit area.';
 const m=$('areamsg');if(m.textContent!==t)m.textContent=t;
}
const areaBox='<div class="su-area" id="su-area"><p role="status"><b id="su-areamsg"></b> You can still send this and I\'ll confirm, or pick another option:</p><button type="button" data-place="Online">Online</button><button type="button" data-place="At the teacher\'s home (Kanata)">At my place in Kanata</button></div>';
const shown=()=>Q.filter(s=>!s.when||s.when(data));
const chev=f=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${f?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg>`;
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function field(f,req){
 const a=`id="su-${f.k}" name="${f.k}" ${f.ac?`autocomplete="${f.ac}"`:''} ${req&&!f.opt?'required':''} aria-describedby="su-err"`;
 const v=esc(data[f.k]);
 let c;
 if(f.type==='select')c=`<select ${a}><option value="">Please select</option>${f.o.map(o=>`<option ${data[f.k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.type==='area')c=`<textarea ${a} rows="4" placeholder="${esc(f.p)}">${v}</textarea>`;
 else c=`<input type="${f.type||'text'}" ${a} value="${v}" placeholder="${esc(f.p||'')}">`;
 return `<label class="su-f" for="su-${f.k}">${f.l}</label>${c}`;
}
function choices(s){
 const multi=!!s.check,k=s.check||s.radio,sel=[].concat(data[k]||[]);
 let h=s.o.concat(s.other?['Other']:[]).map((o,i)=>`<label class="su-opt"><input type="${multi?'checkbox':'radio'}" name="${k}" id="su-${k}${i}" value="${esc(o)}" ${sel.includes(o)?'checked':''} aria-describedby="su-err"><span>${esc(o)}</span></label>`).join('');
 if(s.other)h+=`<div id="su-otherWrap" ${sel.includes('Other')?'':'hidden'}><label class="su-f" for="su-${k}Other">Please tell me which</label><input type="text" id="su-${k}Other" name="${k}Other" value="${esc(data[k+'Other'])}"></div>`;
 return h;
}
function render(focus,dir){
 const b=$('body'),n=$('nav'),list=shown();
 const old=b.offsetHeight;
 const wrap=()=>{const p=document.createElement('div');p.className='su-pane'+(dir?(dir>0?' su-fwd':' su-rev'):'');p.append(...b.childNodes);b.append(p);b.scrollTop=0};
 if(at<0){
  b.innerHTML=`<picture><source media="(prefers-color-scheme: dark)" srcset="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAwIDEwMDAiIHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiPjxyZWN0IHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiIGZpbGw9IiNGRkZGRkYiLz48cGF0aCBkPSJNMzA5LjEwOTYxOTE0MDYyNSA2NDkuNzIxOTIzODI4MTI1UTI4NC42Mjg2NTcyMjY1NjI1IDY0OS43MjE5MjM4MjgxMjUgMjYxLjQyNTI5MDUyNzM0Mzc1IDY0NS42ODI0MDQ3ODUxNTYyUTIzOC4yMjE5MjM4MjgxMjUgNjQxLjY0Mjg4NTc0MjE4NzQgMjE4LjM5ODA3NjE3MTg3NSA2MzQuMTQ0MzI4NjEzMjgxMlExOTguNTc0MjI4NTE1NjI1IDYyNi42NDU3NzE0ODQzNzUgMTgzLjc3MzI2NjYwMTU2MjUgNjE2LjQ4ODY1NzIyNjU2MjVMMjA2LjI3MTU0Mjk2ODc1IDU1My43ODYxMzI4MTI1UTIxOS45NDg2NTcyMjY1NjI1IDU2Mi41MDEzMjMyNDIxODc1IDIzNi43MTEwNjIwMTE3MTg3NSA1NjkuMTk5Mzk5NDE0MDYyNlEyNTMuNDczNDY2Nzk2ODc1MDIgNTc1Ljg5NzQ3NTU4NTkzNzUgMjcyLjAxNDQyODcxMDkzNzUgNTc5LjYzNzQ3NTU4NTkzNzVRMjkwLjU1NTM5MDYyNSA1ODMuMzc3NDc1NTg1OTM3NSAzMDkuMTA5NjE5MTQwNjI1IDU4My4zNzc0NzU1ODU5Mzc1UTMzNy45Njk0MTg5NDUzMTI1IDU4My4zNzc0NzU1ODU5Mzc1IDM0OS41OTQ5OTAyMzQzNzUgNTc1LjUxMDQ2MTQyNTc4MTNRMzYxLjIyMDU2MTUyMzQzNzUgNTY3LjY0MzQ0NzI2NTYyNSAzNjEuMjIwNTYxNTIzNDM3NSA1NTYuMTg3NDk1MTE3MTg3NVEzNjEuMjIwNTYxNTIzNDM3NSA1NDkuNDM5MDM4MDg1OTM3NSAzNTcuNzg1MzcxMDkzNzUgNTQ0LjU2NzIxNDM1NTQ2ODZRMzU0LjM1MDE4MDY2NDA2MjQ2IDUzOS42OTUzOTA2MjUgMzQ2LjE1OTc5OTgwNDY4NzUgNTM1Ljk2MDY4MTE1MjM0MzhRMzM3Ljk2OTQxODk0NTMxMjUgNTMyLjIyNTk3MTY3OTY4NzUgMzI0LjE0Mzg0NzY1NjI1IDUyOS41NDg4NTc0MjE4NzVMMjcyLjkzNDIyODUxNTYyNSA1MTguNTg1OTcxNjc5Njg3NVEyMzAuNTcyMzA0Njg3NDk5OTggNTA5LjUwNTAwOTc2NTYyNSAyMDkuOTcxODIzNzMwNDY4NzQgNDg3LjYyMTY0MzA2NjQwNjI1UTE4OS4zNzEzNDI3NzM0Mzc1IDQ2NS43MzgyNzYzNjcxODc1IDE4OS4zNzEzNDI3NzM0Mzc1IDQzMC44NTYzNTI1MzkwNjI1UTE4OS4zNzEzNDI3NzM0Mzc1IDQwMC4xMzA1ODEwNTQ2ODc0NyAyMDUuODk1MTkwNDI5Njg3NSAzNzcuNDQ2NzMzMzk4NDM3NDZRMjIyLjQxOTAzODA4NTkzNzUgMzU0Ljc2Mjg4NTc0MjE4NzUgMjUxLjk0NjczMzM5ODQzNzUyIDM0Mi4xODA0ODA5NTcwMzEyNVEyODEuNDc0NDI4NzEwOTM3NSAzMjkuNTk4MDc2MTcxODc1IDMyMC40ODU5NzE2Nzk2ODc1IDMyOS41OTgwNzYxNzE4NzVRMzQxLjg4NjkzMzU5Mzc1IDMyOS41OTgwNzYxNzE4NzUgMzYyLjAyODg1NzQyMTg3NSAzMzMuNjM3NTk1MjE0ODQzN1EzODIuMTcwNzgxMjUgMzM3LjY3NzExNDI1NzgxMjUgMzk5LjIzMjcwNTA3ODEyNTA0IDM0NS4yNTUxOTA0Mjk2ODc1UTQxNi4yOTQ2Mjg5MDYyNSAzNTIuODMzMjY2NjAxNTYyNSA0MjguMzMzNjY2OTkyMTg3NSAzNjMuMTQ5NDE4OTQ1MzEyNUw0MDUuODM1MzkwNjI1IDQyMi4yNDcxMzM3ODkwNjI1UTM4OS4wNDExNjIxMDkzNzUgNDA5LjY1Njc1MjkyOTY4NzUgMzY2LjkwMDY4MTE1MjM0Mzc0IDQwMi43OTk2Mzg2NzE4NzVRMzQ0Ljc2MDIwMDE5NTMxMjUgMzk1Ljk0MjUyNDQxNDA2MjUgMzE5LjQ4NDA0Nzg1MTU2MjU0IDM5NS45NDI1MjQ0MTQwNjI1UTMwMy4xNzc1MTQ2NDg0Mzc1IDM5NS45NDI1MjQ0MTQwNjI1IDI5MS43NDgwOTU3MDMxMjUwNSAzOTkuODM2MjcxOTcyNjU2M1EyODAuMzE4Njc2NzU3ODEyNSA0MDMuNzMwMDE5NTMxMjUgMjc0LjQ0NDkyOTE5OTIxODggNDEwLjY5ODQ3NjU2MjVRMjY4LjU3MTE4MTY0MDYyNSA0MTcuNjY2OTMzNTkzNzUgMjY4LjU3MTE4MTY0MDYyNSA0MjYuOTcwNTgxMDU0Njg3NVEyNjguNTcxMTgxNjQwNjI1IDQzNi4zNDg0NTcwMzEyNDk5NSAyNzYuMzIxNTYyNSA0NDIuNzE3ODc1OTc2NTYyNVEyODQuMDcxOTQzMzU5Mzc1IDQ0OS4wODcyOTQ5MjE4NzUgMzA0LjUzNDYyODkwNjI0OTk2IDQ1My4yNDM0NDcyNjU2MjVMMzU1LjU4NTIwOTk2MDkzNzUgNDY0LjIwNjMzMzAwNzgxMjUzUTM5OC4zMDIzMjQyMTg3NDk5NiA0NzMuNDQ2MzMzMDA3ODEyNSA0MTkuMzYxMzYyMzA0Njg3NSA0OTQuNjUxMTQyNTc4MTI1UTQ0MC40MjA0MDAzOTA2MjUgNTE1Ljg1NTk1MjE0ODQzNzUgNDQwLjQyMDQwMDM5MDYyNSA1NDkuNjk4ODM3ODkwNjI1UTQ0MC40MjA0MDAzOTA2MjUgNTc5LjY2NjUzMzIwMzEyNSA0MjQuMTk2MDcxNzc3MzQzNyA2MDIuMzMxODIzNzMwNDY4OFE0MDcuOTcxNzQzMTY0MDYyNSA2MjQuOTk3MTE0MjU3ODEyNSAzNzguNTA1MDA5NzY1NjI1IDYzNy4zNTk1MTkwNDI5Njg3UTM0OS4wMzgyNzYzNjcxODc1IDY0OS43MjE5MjM4MjgxMjUgMzA5LjEwOTYxOTE0MDYyNSA2NDkuNzIxOTIzODI4MTI1WiIgZmlsbD0iIzE0MTEwRiIvPjxwYXRoIGQ9Ik00NzEuNDAwNzYxNzE4NzUgNjQ0Ljc2VjMzNC41Nkg2OTAuNDA0MDQ3ODUxNTYyNVYzOTYuODU5NjM4NjcxODc1SDU0OC41NTk2Mzg2NzE4NzVWNDU2LjA5MDE4MDY2NDA2MjVINjgwLjQ0MzA4NTkzNzVWNTE4LjM4OTgxOTMzNTkzNzVINTQ4LjU1OTYzODY3MTg3NVY1ODIuNDYwMzYxMzI4MTI1SDY5MC40MDQwNDc4NTE1NjI1VjY0NC43NloiIGZpbGw9IiMxNDExMEYiLz48cmVjdCB4PSI3MzQuNTAiIHk9IjU0NC43NiIgd2lkdGg9IjEwMC4wMCIgaGVpZ2h0PSIxMDAuMDAiIGZpbGw9IiNDMjNBMjIiLz48L3N2Zz4="><img class="su-logo" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAwIDEwMDAiIHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiIHhtbG5zOmMycGE9Imh0dHA6Ly9jMnBhLm9yZy9tYW5pZmVzdCI+PHJlY3Qgd2lkdGg9IjEwMDAiIGhlaWdodD0iMTAwMCIgZmlsbD0iIzE0MTEwRiIvPjxwYXRoIGQ9Ik0zMDkuMTA5NjE5MTQwNjI1IDY0OS43MjE5MjM4MjgxMjVRMjg0LjYyODY1NzIyNjU2MjUgNjQ5LjcyMTkyMzgyODEyNSAyNjEuNDI1MjkwNTI3MzQzNzUgNjQ1LjY4MjQwNDc4NTE1NjJRMjM4LjIyMTkyMzgyODEyNSA2NDEuNjQyODg1NzQyMTg3NCAyMTguMzk4MDc2MTcxODc1IDYzNC4xNDQzMjg2MTMyODEyUTE5OC41NzQyMjg1MTU2MjUgNjI2LjY0NTc3MTQ4NDM3NSAxODMuNzczMjY2NjAxNTYyNSA2MTYuNDg4NjU3MjI2NTYyNUwyMDYuMjcxNTQyOTY4NzUgNTUzLjc4NjEzMjgxMjVRMjE5Ljk0ODY1NzIyNjU2MjUgNTYyLjUwMTMyMzI0MjE4NzUgMjM2LjcxMTA2MjAxMTcxODc1IDU2OS4xOTkzOTk0MTQwNjI2UTI1My40NzM0NjY3OTY4NzUwMiA1NzUuODk3NDc1NTg1OTM3NSAyNzIuMDE0NDI4NzEwOTM3NSA1NzkuNjM3NDc1NTg1OTM3NVEyOTAuNTU1MzkwNjI1IDU4My4zNzc0NzU1ODU5Mzc1IDMwOS4xMDk2MTkxNDA2MjUgNTgzLjM3NzQ3NTU4NTkzNzVRMzM3Ljk2OTQxODk0NTMxMjUgNTgzLjM3NzQ3NTU4NTkzNzUgMzQ5LjU5NDk5MDIzNDM3NSA1NzUuNTEwNDYxNDI1NzgxM1EzNjEuMjIwNTYxNTIzNDM3NSA1NjcuNjQzNDQ3MjY1NjI1IDM2MS4yMjA1NjE1MjM0Mzc1IDU1Ni4xODc0OTUxMTcxODc1UTM2MS4yMjA1NjE1MjM0Mzc1IDU0OS40MzkwMzgwODU5Mzc1IDM1Ny43ODUzNzEwOTM3NSA1NDQuNTY3MjE0MzU1NDY4NlEzNTQuMzUwMTgwNjY0MDYyNDYgNTM5LjY5NTM5MDYyNSAzNDYuMTU5Nzk5ODA0Njg3NSA1MzUuOTYwNjgxMTUyMzQzOFEzMzcuOTY5NDE4OTQ1MzEyNSA1MzIuMjI1OTcxNjc5Njg3NSAzMjQuMTQzODQ3NjU2MjUgNTI5LjU0ODg1NzQyMTg3NUwyNzIuOTM0MjI4NTE1NjI1IDUxOC41ODU5NzE2Nzk2ODc1UTIzMC41NzIzMDQ2ODc0OTk5OCA1MDkuNTA1MDA5NzY1NjI1IDIwOS45NzE4MjM3MzA0Njg3NCA0ODcuNjIxNjQzMDY2NDA2MjVRMTg5LjM3MTM0Mjc3MzQzNzUgNDY1LjczODI3NjM2NzE4NzUgMTg5LjM3MTM0Mjc3MzQzNzUgNDMwLjg1NjM1MjUzOTA2MjVRMTg5LjM3MTM0Mjc3MzQzNzUgNDAwLjEzMDU4MTA1NDY4NzQ3IDIwNS44OTUxOTA0Mjk2ODc1IDM3Ny40NDY3MzMzOTg0Mzc0NlEyMjIuNDE5MDM4MDg1OTM3NSAzNTQuNzYyODg1NzQyMTg3NSAyNTEuOTQ2NzMzMzk4NDM3NTIgMzQyLjE4MDQ4MDk1NzAzMTI1UTI4MS40NzQ0Mjg3MTA5Mzc1IDMyOS41OTgwNzYxNzE4NzUgMzIwLjQ4NTk3MTY3OTY4NzUgMzI5LjU5ODA3NjE3MTg3NVEzNDEuODg2OTMzNTkzNzUgMzI5LjU5ODA3NjE3MTg3NSAzNjIuMDI4ODU3NDIxODc1IDMzMy42Mzc1OTUyMTQ4NDM3UTM4Mi4xNzA3ODEyNSAzMzcuNjc3MTE0MjU3ODEyNSAzOTkuMjMyNzA1MDc4MTI1MDQgMzQ1LjI1NTE5MDQyOTY4NzVRNDE2LjI5NDYyODkwNjI1IDM1Mi44MzMyNjY2MDE1NjI1IDQyOC4zMzM2NjY5OTIxODc1IDM2My4xNDk0MTg5NDUzMTI1TDQwNS44MzUzOTA2MjUgNDIyLjI0NzEzMzc4OTA2MjVRMzg5LjA0MTE2MjEwOTM3NSA0MDkuNjU2NzUyOTI5Njg3NSAzNjYuOTAwNjgxMTUyMzQzNzQgNDAyLjc5OTYzODY3MTg3NVEzNDQuNzYwMjAwMTk1MzEyNSAzOTUuOTQyNTI0NDE0MDYyNSAzMTkuNDg0MDQ3ODUxNTYyNTQgMzk1Ljk0MjUyNDQxNDA2MjVRMzAzLjE3NzUxNDY0ODQzNzUgMzk1Ljk0MjUyNDQxNDA2MjUgMjkxLjc0ODA5NTcwMzEyNTA1IDM5OS44MzYyNzE5NzI2NTYzUTI4MC4zMTg2NzY3NTc4MTI1IDQwMy43MzAwMTk1MzEyNSAyNzQuNDQ0OTI5MTk5MjE4OCA0MTAuNjk4NDc2NTYyNVEyNjguNTcxMTgxNjQwNjI1IDQxNy42NjY5MzM1OTM3NSAyNjguNTcxMTgxNjQwNjI1IDQyNi45NzA1ODEwNTQ2ODc1UTI2OC41NzExODE2NDA2MjUgNDM2LjM0ODQ1NzAzMTI0OTk1IDI3Ni4zMjE1NjI1IDQ0Mi43MTc4NzU5NzY1NjI1UTI4NC4wNzE5NDMzNTkzNzUgNDQ5LjA4NzI5NDkyMTg3NSAzMDQuNTM0NjI4OTA2MjQ5OTYgNDUzLjI0MzQ0NzI2NTYyNUwzNTUuNTg1MjA5OTYwOTM3NSA0NjQuMjA2MzMzMDA3ODEyNTNRMzk4LjMwMjMyNDIxODc0OTk2IDQ3My40NDYzMzMwMDc4MTI1IDQxOS4zNjEzNjIzMDQ2ODc1IDQ5NC42NTExNDI1NzgxMjVRNDQwLjQyMDQwMDM5MDYyNSA1MTUuODU1OTUyMTQ4NDM3NSA0NDAuNDIwNDAwMzkwNjI1IDU0OS42OTg4Mzc4OTA2MjVRNDQwLjQyMDQwMDM5MDYyNSA1NzkuNjY2NTMzMjAzMTI1IDQyNC4xOTYwNzE3NzczNDM3IDYwMi4zMzE4MjM3MzA0Njg4UTQwNy45NzE3NDMxNjQwNjI1IDYyNC45OTcxMTQyNTc4MTI1IDM3OC41MDUwMDk3NjU2MjUgNjM3LjM1OTUxOTA0Mjk2ODdRMzQ5LjAzODI3NjM2NzE4NzUgNjQ5LjcyMTkyMzgyODEyNSAzMDkuMTA5NjE5MTQwNjI1IDY0OS43MjE5MjM4MjgxMjVaIiBmaWxsPSIjRkZGRkZGIi8+PHBhdGggZD0iTTQ3MS40MDA3NjE3MTg3NSA2NDQuNzZWMzM0LjU2SDY5MC40MDQwNDc4NTE1NjI1VjM5Ni44NTk2Mzg2NzE4NzVINTQ4LjU1OTYzODY3MTg3NVY0NTYuMDkwMTgwNjY0MDYyNUg2ODAuNDQzMDg1OTM3NVY1MTguMzg5ODE5MzM1OTM3NUg1NDguNTU5NjM4NjcxODc1VjU4Mi40NjAzNjEzMjgxMjVINjkwLjQwNDA0Nzg1MTU2MjVWNjQ0Ljc2WiIgZmlsbD0iI0ZGRkZGRiIvPjxyZWN0IHg9IjczNC41MCIgeT0iNTQ0Ljc2IiB3aWR0aD0iMTAwLjAwIiBoZWlnaHQ9IjEwMC4wMCIgZmlsbD0iI0MyM0EyMiIvPjwvc3ZnPg==" width="84" height="84" alt="SE logo"></picture><h3 tabindex="-1" style="margin-top:22px">WELCOME</h3><p>You've been meaning to do this for years. Fill out this form to begin your piano lessons. I'll be in touch shortly.</p>`;
  n.innerHTML=`<button type="submit" class="su-wide">START ${chev(1)}</button>`;
 }else if(at>=list.length){
  b.innerHTML=`<div class="su-arrive"><div class="su-keys" aria-hidden="true">${[0,1,2,3,4,5,6].map(n=>'<i>'+([0,1,3,4,5].includes(n)?'<b></b>':'')+'</i>').join('')}</div><svg class="su-tick" aria-hidden="true" viewBox="0 0 80 80" width="84" height="84"><circle cx="40" cy="40" r="36" pathLength="1"/><path d="M24 41l11 11 21-23" pathLength="1"/></svg><h3 tabindex="-1">Thank You, ${esc(data.first)}!</h3><p>Got it, I'll be in touch soon. Your piano has waited long enough! Check your inbox (and spam) for my emails.</p><button type="button" class="su-big" id="su-again">Add a Family Member</button></div>`;
  n.innerHTML='';
  $('again').onclick=()=>{const keep={};['pfirst','plast','email','phone','place','street','street2','city','state','postal','country','where'].forEach(k=>data[k]&&(keep[k]=data[k]));data=keep;at=0;render(true,1)};
 }else if(listOpen){
  b.innerHTML=`<h3 tabindex="-1">All Questions</h3><ol class="su-list">${list.map((s,i)=>`<li><button type="button" data-i="${i}" ${i===at?'aria-current="step"':''}>${i+1}. ${s.q}</button></li>`).join('')}</ol>`;
  n.innerHTML=`<button type="button" class="su-solid" id="su-back">Go back</button>`;
  $('back').onclick=()=>{listOpen=false;render(true)};
  b.querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>{at=+x.dataset.i;listOpen=false;render(true)});
 }else{
  const s=list[at],star=s.req?' <span class="su-req" aria-hidden="true">*</span>':'';
  const head=`<h3 tabindex="-1" id="su-qh">${s.q}${star}</h3>${s.hint?`<p class="su-hint" id="su-hint">${s.hint}</p>`:''}`;
  b.innerHTML=`<fieldset aria-labelledby="su-qh" ${s.hint?'aria-describedby="su-hint"':''}>${head}<div class="su-stack">${s.fields?s.fields.map(f=>field(f,s.req)).join(''):choices(s)}</div>${s.fields&&s.fields.some(f=>f.k==='postal')?areaBox:''}${s.radio||s.q.startsWith('How old')?'<p class="su-sr">Clicking or tapping an answer moves to the next question.</p>':''}</fieldset><p class="su-err" id="su-err" role="alert"></p>`;
  n.innerHTML=`<button type="button" id="su-prev" aria-label="Previous question">${chev(0)}</button><button type="button" class="su-solid" id="su-count" aria-label="Question ${at+1} of ${list.length}. Show all questions">${at+1} of ${list.length}</button><button type="submit" ${at===list.length-1?'':'aria-label="Next question"'}>${at===list.length-1?'SUBMIT':chev(1)}</button>`;
  $('prev').onclick=()=>{save();at--;render(true,-1)};
  $('count').onclick=()=>{save();listOpen=true;render(true)};
 }
 wrap();
 area();b.querySelectorAll('[data-place]').forEach(x=>x.onclick=()=>{save();data.place=x.dataset.place;render(true,1)});
 if(old&&dir&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const h=b.offsetHeight;if(h!==old)b.animate([{height:old+'px',minHeight:0},{height:h+'px',minHeight:0}],{duration:320,easing:'ease-out'})}
 $('fill').style.width=(at<0?0:Math.min(at/list.length,1)*100)+'%';
 if(focus){const h=b.querySelector('h3');h&&h.focus({preventScroll:true})}
}
function save(){
 const s=shown()[at];if(!s||listOpen)return;
 if(s.fields)s.fields.forEach(f=>data[f.k]=$(f.k).value.trim());
 else{const k=s.check||s.radio,v=[...dlg.querySelectorAll(`input[name="${k}"]:checked`)].map(x=>x.value);data[k]=s.check?v:(v[0]||'');if(s.other)data[k+'Other']=$(k+'Other').value.trim()}
}
function check(){
 const s=shown()[at],e=$('err');
 dlg.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
 let bad=null,msg='';
 if(s.fields){for(const f of s.fields){const el=$(f.k),v=el.value.trim();let m='';
   if(s.req&&!f.opt&&!v)m=f.l+' is required.';
   else if(f.type==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))m='Please enter an email address like name@example.com.';
   else if(f.type==='tel'&&v&&v.replace(/\D/g,'').length<7)m='Please enter a full phone number.';
   if(m){el.setAttribute('aria-invalid','true');if(!bad){bad=el;msg=m}}}}
 else if(s.req){const els=[...dlg.querySelectorAll(`input[name="${s.check||s.radio}"]`)];if(!els.some(x=>x.checked)){bad=els[0];msg='Please choose an option.'}}
 if(bad){e.textContent=msg;bad.focus();return false}
 return true;
}
$('form').addEventListener('submit',ev=>{ev.preventDefault();if(at<0){at=0;render(true,1);return}if(listOpen||at>=shown().length)return;if(!check())return;save();
 if(at<shown().length-1){at++;render(true,1);return}
 send()});
let sending=false;
const live=/(^|\.)stevenspianos\.ca$/.test(location.hostname);
function send(){
 if(sending)return;
 const done=()=>{sending=false;at=shown().length;render(true,1)};
 const fail=()=>{sending=false;const b=$('form').querySelector('[type=submit]');b.disabled=false;$('err').textContent="That didn't send. Please try again, or email stevenspianos@gmail.com."};
 if(!ENDPOINT){if(live){fail();return}console.info('Preview only: nothing was sent');done();return}
 const out={};shown().forEach(s=>{(s.fields?s.fields.map(f=>f.k):[s.check||s.radio].concat(s.other?[(s.check||s.radio)+'Other']:[])).forEach(k=>out[k]=data[k]||'')});
 out.website=$('website').value;
 sending=true;$('form').querySelector('[type=submit]').disabled=true;
 fetch(ENDPOINT,{method:'POST',body:JSON.stringify(out)}).then(r=>r.json()).then(r=>r&&r.ok?done():fail()).catch(fail);
}
$('form').addEventListener('input',area);$('form').addEventListener('change',area);
/* tap or click moves on; keyboard users press Enter */
let timer,tapped=0;
const go=()=>{clearTimeout(timer);const here=at;timer=setTimeout(()=>{if(at===here&&!listOpen)$('form').requestSubmit()},350)};
$('form').addEventListener('pointerdown',ev=>{tapped=ev.target.id==='su-age'||ev.target.closest('.su-opt')?1:0});
$('form').addEventListener('keydown',ev=>{tapped=0;if(ev.key==='Enter'&&ev.target.tagName==='SELECT'){ev.preventDefault();$('form').requestSubmit()}});
$('form').addEventListener('click',ev=>{const t=ev.target;if(t.type==='radio'&&(tapped||ev.detail>0||ev.pointerType)){if(t.value!=='Other')go()}});
$('form').addEventListener('change',ev=>{if(ev.target.id==='su-age'&&tapped&&ev.target.value)go()});
$('form').addEventListener('change',ev=>{const w=$('otherWrap');if(w&&(ev.target.type==='radio'||ev.target.type==='checkbox'))w.hidden=![...dlg.querySelectorAll('.su-opt input:checked')].some(x=>x.value==='Other')});
const start=s=>{if(s&&s.data){data=s.data;at=s.at}render(false);$('pop').showModal();const h=document.querySelector('#body h1');h&&h.focus({preventScroll:true})};
function openForm(){if(!dlg.open)dlg.showModal();render(false);const h=dlg.querySelector('#su-body h3');h&&h.focus({preventScroll:true})}
document.querySelectorAll('a[data-signup]').forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.addEventListener('click',e=>{
 if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();openForm()})});
dlg.querySelector('.sd-bar button').addEventListener('click',()=>{save();dlg.close()});
dlg.addEventListener('cancel',save);
/* direct link: /#signup opens the form on arrival */
const fromLink=()=>{if(location.hash==='#signup')openForm()};
addEventListener('hashchange',fromLink);
dlg.addEventListener('close',()=>{if(location.hash==='#signup')history.replaceState(null,'',location.pathname+location.search)});
fromLink();
})();
