// Explicit navigation; hidden destinations remain mounted to preserve forms and installs.
export function bindPanelNavigation(root,win){
 const buttons=[...root.querySelectorAll('[data-panel-route]')],views=[...root.querySelectorAll('[data-panel-view]')],routes=new Set(views.map(v=>v.dataset.panelView));
 function route(){
  const hash=win.location.hash.slice(1);const target=root.getElementById(hash),owner=target?.closest('[data-panel-view]'),name=routes.has(hash)?hash:owner?.dataset.panelView||'dictionary';
  for(const v of views)v.hidden=v.dataset.panelView!==name;
  for(const b of buttons)b.setAttribute('aria-current',b.dataset.panelRoute===name?'page':'false');
  if(target&&owner&&target!==owner){for(let e=target;e&&e!==owner;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;target.scrollIntoView({block:'start'})}else win.scrollTo(0,0);
 }
 for(const b of buttons)b.addEventListener('click',()=>{const hash='#'+b.dataset.panelRoute;if(win.location.hash===hash)route();else win.location.hash=hash});
 win.addEventListener('hashchange',route);route();
}
