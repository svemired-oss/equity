(() => {
  'use strict';
const q=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const nav=q('nav'),menu=q('.menu'),cv=q('dialog');
function menuState(on){menu.setAttribute('aria-expanded',String(on));nav.classList.toggle('open',on)}
menu.addEventListener('click',()=>menuState(!nav.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))menuState(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menuState(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menuState(false)});
all('[data-cv]').forEach(b=>b.addEventListener('click',()=>{cv.showModal();cv.scrollTop=0}));
q('.close').onclick=()=>cv.close();
cv.addEventListener('click',e=>{if(e.target===cv)cv.close()});
q('#print').onclick=()=>window.print();
all('[data-limit]').forEach(b=>b.addEventListener('click',()=>{
 all('[data-limit]').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
 const delta=Number(b.dataset.limit)-18.26, ok=delta>=0;
 q('#decision').classList.toggle('ok',ok);
 q('#decision').textContent=ok?'Both targets met':'Renegotiate';
 q('#reason').textContent=ok?'Payback comes in '+delta.toFixed(2)+' months under the revised limit.':'Payback exceeds the customer’s limit by '+Math.abs(delta).toFixed(2)+' months.';
}));
function active(){
  const point = Math.max(150, innerHeight * .32);
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  all('nav a').forEach(a=>{
    const box=q(a.hash).getBoundingClientRect();
    const current=end ? a.hash==='#finance' : box.top<=point && box.bottom>point;
    if(current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('resize', active);
q('.tracker').addEventListener('toggle',active);
window.addEventListener('scroll',active,{passive:true});active();
})();
