// Small offline sample from OpenBeta. x and y are normalized Web Mercator
// positions within the local elevation map. Date Wall shares the original traces.
const walls = [
  { id:0, name:'Date Wall', x:0.41128, y:0.434866, climbs:routes },
  { id:1, name:'Beach Front Wall', x:0.502302, y:0.437916, climbs:[
    ["Project","5.13d","Unknown","Sport"],
    ["Blast Off","5.11c","Casey Hyer","Sport"],
    ["Boom","5.12a/b","Casey Hyer","Sport"],
    ["Project 2","5.12+","Unknown","Sport"],
  ] },
  { id:2, name:'New World', x:0.271333, y:0.424192, climbs:[
    ["Hang on to your Ego","5.11c","Unknown","Sport"],
    ["No Name","5.12b","Unknown","Sport"],
    ["Murder Face","5.13b","Pawel Szafruga","Sport"],
    ["Beta Potato","5.11a","Bill Boyle","Sport"],
    ["About Face","5.12c","Jon Decker","Sport"],
    ["Cracker Jack","5.10c","Unknown","Sport"],
  ] },
  { id:3, name:'First Practice Wall', x:0.693449, y:0.408943, climbs:[
    ["The Lost Bolt","5.7","Tim Anderson","Sport"],
    ["Slant Crack","5.5","Unknown","Trad"],
    ["One-Eyed Rosie","5.11a","Unknown","Sport"],
    ["Jolly Mon","5.10b","Jim Sherner","Sport"],
    ["Short-Handed Goal","5.11a/b","Unknown","Sport"],
    ["Alyosha","5.11a","Unknown","Sport / top rope"],
    ["Body Brewser","5.8","Howard Anderson","Sport"],
  ] },
];
const allClimbs = [];
for (const w of walls) {
  w.climbs = w.climbs.map(item=>{
    const r = Array.isArray(item) ?
      {id:allClimbs.length+1,name:item[0],grade:item[1],fa:item[2],style:item[3]} :
      {...item,style:'Sport'};
    r.wall = w.id;
    allClimbs.push(r);
    return r;
  });
}

Object.assign(glyphs,{
  home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5.5v-7h-5v7H4a1 1 0 0 1-1-1Z"/>',
  explore:'<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2 6-6 2 2-6Z"/>',
  navigate:'<path d="m3 10 18-7-7 18-3.2-7.8Z"/>',
  profile:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0Z"/>',
  map:'<path d="m2 5 7-2.5 6 3 7-2.5v16l-7 2.5-6-3L2 21Zm7-2.5v16m6-13v16"/>',
  mountain:'<path d="m2 20 7-14 4 7 3-5 6 12Zm4-8 3 1 2-2"/>',
});
const tabs = ['Home','Explore','Navigate','Search','Profile'];
const nav = document.querySelector('nav');
nav.innerHTML = tabs.map((title,i)=>button('tab-'+i,title,icon(title.toLowerCase(),23)+'<span>'+title+'</span>','tab')).join('');
const grades = ['All grades','5.9 & under','5.10','5.11+'];
function inBand(r,band) {
  const g = parseInt(r.grade.slice(2),10);
  return [true,g<=9,g===10,g>=11][band];
}
let filter = 0;
let mapWall = 0;
let query = '';
let tab = 0;
let wall = -1;
let profileList = 'saved';
const climbed = new Set();
const scrollPositions = Array(tabs.length).fill(0);

function matching(w) {
  return w.climbs.filter(r=>inBand(r,filter));
}
function matches() { return walls.filter(w=>matching(w).length); }
function count(n,unit) { return n+' '+unit+(n===1?'':'s'); }
function spanOf(items) {
  const sorted = items.map(r=>r.grade).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  return sorted[0]===sorted.at(-1) ? sorted[0] : sorted[0]+' to '+sorted.at(-1);
}
function stats(w,items = w.climbs) {
  return count(items.length,'route')+' &nbsp;·&nbsp; '+spanOf(items);
}
function filters() {
  return `<div class="grades" role="group" aria-label="Filter by grade">
    ${grades.map((g,i)=>button('filter-'+i,g,'<span>'+g+'</span>','filter',`aria-pressed="${filter===i}"`)).join('')}
  </div>`;
}
function shortcuts() {
  return button('saved','Saved routes',icon('save',22)+'<i class="counter" hidden></i>','favorite');
}
function strip(title,action) {
  return `<div class="strip"><h2>${title}</h2>${action||''}</div>`;
}
function wallArt(w) {
  if(w.id===0) return `<svg class="still" viewBox="154 68 675 886" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image href="${rock}" width="1500" height="1000"/>
    ${lines.map((r,i)=>`<polyline points="${r.points}" fill="none" stroke="#091612" stroke-width="18"/>
      <polyline points="${r.points}" fill="none" stroke="${['#f9fff1','#bcff64','#fffef2'][i]}" stroke-width="10"/>`).join('')}
  </svg>`;
  return `<span class="topo" style="background-position:${w.x*100}% ${w.y*100}%">${icon('pin',26)}</span>`;
}
function card(w,items=w.climbs) {
  return button('wall-'+w.id,'Open '+w.name,
    `<span class="tile-art">${wallArt(w)}</span><span class="card-copy">
      <strong>${w.name}</strong><small>${stats(w,items)}</small>
    </span>${icon('next',18)}`,'wall-card');
}
function heroWall() {
  return button('wall-0','View Date Wall',
    `<span class="poster-rock">${wallArt(walls[0])}</span>
     <span class="poster-text"><span class="micro">${icon('cube',16)} Wall topo</span>
       <strong>Date Wall</strong><small>6 routes &nbsp;·&nbsp; 5.5 to 5.10a</small>
     </span><span class="go-circle">${icon('up',23)}</span>`,'poster');
}
function landing() {
  return `<div class="landing">
    <section class="hero">
      <header>${brand()}${shortcuts()}</header>
      <div class="headline">
        <div class="micro"><i></i> Featured area &nbsp; / &nbsp; Utah</div>
        <h1>Logan <span>Canyon</span></h1>
        <div class="hero-actions">
          ${button('tab-1','Explore walls','Explore walls'+icon('right',20),'primary')}
          ${button('tab-2','Open map',icon('map',21)+'Map','map-link')}
        </div>
      </div>
    </section>
    <div class="home-body">
      <section>
        ${strip('Featured wall',button('tab-1','See all walls','All walls'+icon('right',17),'text-link'))}
        ${heroWall()}
      </section>
      <section class="home-routes">
        ${strip('Browse by grade')}
        <div class="grade-links">${['5.9 & under','5.10','5.11+'].map((g,i)=>
          button('grade-'+(i+1),g,`<span class="grade-mark">${icon('mountain',25)}</span>
          <span><strong>${g}</strong><small>${count(allClimbs.filter(r=>inBand(r,i+1)).length,'route')}</small></span>${icon('up',17)}`)).join('')}</div>
      </section>
      <section class="suggested">
        ${strip('More in Logan Canyon')}
        <div class="wall-tiles">${walls.slice(1).map(w=>card(w)).join('')}</div>
      </section>
    </div>
  </div>`;
}
function heading(title,extra='') {
  return `<header class="page-head"><div><div class="micro">Logan Canyon &nbsp; / &nbsp; Utah</div><h1>${title}</h1></div>${extra}</header>`;
}
function explore() {
  const list = matches();
  return `<section class="library">
    ${heading('Explore',button('tab-2','Show on map',icon('map',20)+'Map','pill'))}
    ${filters()}
    ${strip(count(list.length,'wall'),`<span class="sub">${count(list.flatMap(matching).length,'route')}</span>`)}
    <div class="browse-grid">${list.map(w=>card(w,matching(w))).join('')}</div>
    <p class="credit">Logan Canyon preview · OpenBeta</p>
  </section>`;
}
function saveRoute(r,labels=false) {
  const set = saved.has(r.id);
  return button('keep-'+r.id,(set?'Unsave ':'Save ')+r.name,
    icon('save',21)+(labels?(set?'Saved':'Save'):''),'keep',`aria-pressed="${set}"`);
}
function entry(r) {
  return `<div class="entry">
    ${button('route-'+r.id,r.name+' '+r.grade,
      `<span class="score">${r.grade}</span><span><strong>${r.name}</strong>
       <small>${walls[r.wall].name} · ${r.style}</small></span>`,'entry-open')}
    ${saveRoute(r)}
  </div>`;
}
function backButton() {
  return button('back','Back to '+tabs[tab],icon('back',24)+'<span>'+tabs[tab]+'</span>','return');
}
function otherWall(w) {
  return `<section class="library">
    <div class="top-line">${backButton()}${button('mapwall-'+w.id,'Show on map',icon('map',20)+'Map','pill')}</div>
    ${heading(w.name)}
    <div class="paper-map" style="background-position:${100*w.x}% ${100*w.y}%">
      <span style="left:${w.x*100}%;top:${w.y*100}%">${icon('pin',34)}</span>
    </div>
    ${strip('Routes',`<span class="sub">${stats(w)}</span>`)}
    ${w.climbs.map(entry).join('')}
    <p class="credit">No wall model available · OpenBeta</p>
  </section>`;
}
function results() {
  if (study.results) return study.results();
  const q = query.trim().toLowerCase().replaceAll('−','-');
  const match = s=>s.toLowerCase().includes(q);
  const crags = walls.filter(w=>match(w.name)||match('Logan Canyon'));
  const list = allClimbs.filter(r=>match(r.name)||match(r.grade)||match(r.style)||crags.includes(walls[r.wall]));
  if (!list.length) return '<p class="blank">No matches in these four walls. Try a route name or grade.</p>';
  return `${crags.length ? strip('Walls')+crags.map(w=>card(w)).join(''):''}
    ${strip(count(list.length,'route'))}${list.map(entry).join('')}`;
}
function searchPage() {
  if (study.search) return study.search();
  return `<section class="library">
    ${heading('Search')}
    <div class="find">${icon('search',23)}<input type="search" placeholder="Wall, route or grade" aria-label="Search walls, routes or grades" autocomplete="off"></div>
    <div id="results">${results()}</div>
  </section>`;
}
function profile() {
  if (study.profile) return study.profile();
  const items = profileList==='saved' ? saved : climbed;
  return `<section class="library log">
    <div class="identity"><span class="avatar">${icon('profile',35)}</span><div><h1>Profile</h1>
    <p>Guest preview</p></div></div>
    <div class="sections">${[['saved','Saved',saved],['climbed','Climbed',climbed]].map(([key,name,values])=>
      button('profile-'+key,name,name+' <b>'+values.size+'</b>','',`aria-pressed="${profileList===key}"`)).join('')}</div>
    ${items.size?[...items].reverse().map(id=>entry(allClimbs[id-1])).join(''):
      `<div class="blank">${icon(profileList==='saved'?'save':'mountain',32)}
        <h2>${profileList==='saved'?'No saved routes yet':'No climbs logged yet'}</h2>
        <p>${profileList==='saved'?'Tap the bookmark on a route to keep it here.':'Open a route and mark it as climbed.'}</p>
        ${button('tab-1','Explore walls','Explore walls'+icon('right',19),'primary')}</div>`}
    <p class="credit">Saved routes and climbs stay here until you reload.</p>
  </section>`;
}

// The map is a bounded relief view of public terrain data, with no directions or GPS.
const position = {x:.4824,y:.43,zoom:1};
let mapDrag;
let scale;
const visibleMap = () => main.querySelector('.map-stage');
function resetMap() { Object.assign(position,{x:.4824,y:.43,zoom:1}); }
function selectedCard() {
  const w=walls[mapWall];
  return (study.mapCard || card)(w,matching(w));
}

function mapPage() {
  if (!matching(walls[mapWall]).length) mapWall=matches()[0].id;
  return `<section class="map-page" aria-label="Logan Canyon map">
    <div class="map-stage">
      <div class="map-plane">
        <div class="map-label">Logan Canyon</div>
        ${matches().map(w=>button('pin-'+w.id,'Select '+w.name,
          `<span>${matching(w).length}</span><b>${w.name}</b>`,
          'map-pin',`style="left:${100*w.x}%;top:${100*w.y}%" aria-pressed="${w.id===mapWall}"`)).join('')}
      </div>
    </div>
    <div class="map-head">
      <div class="top-line"><h1>${icon('pin',22)} Logan Canyon</h1>
        ${button('tab-1','View list',icon('routes',20)+'List','list')}</div>
      ${filters()}
    </div>
    <div class="map-tools">
      ${button('closer','Zoom in',icon('plus'))}
      ${button('farther','Zoom out',icon('minus'))}
      ${button('recenter','Fit all walls',icon('reset'))}
    </div>
    <div class="map-tray">
      <div class="attribution">Terrain courtesy of the U.S. Geological Survey · OpenBeta</div>
      <div class="map-result">
        ${button('west','Previous wall',icon('prev',19))}
        <div aria-live="polite">${selectedCard()}</div>
        ${button('east','Next wall',icon('next',19))}
      </div>
    </div>
  </section>`;
}
function placeMap() {
  const stage = visibleMap();
  if (!stage || !stage.clientWidth) return;
  const W=stage.clientWidth,H=stage.clientHeight;
  // Reserve a full hit area for each outer pin on portrait phones.
  scale=Math.max(W*1.16,Math.min(1780,(W-66)/.425),620)*position.zoom;
  const cx=W/2, cy=H*.43;
  position.x = Math.min(1-cx/scale,Math.max(cx/scale,position.x));
  position.y = H>scale ? cy/scale : Math.min(1-(H-cy)/scale,Math.max(cy/scale,position.y));
  const x=cx-position.x*scale,y=cy-position.y*scale;
  Object.assign(stage.firstElementChild.style,{width:scale+'px',height:scale+'px',transform:`translate(${x}px,${y}px)`});
  for (const pin of stage.querySelectorAll('.map-pin')) {
    const label=pin.querySelector('b');
    if (!label.offsetWidth) continue;
    const edge=label.offsetWidth/2+10;
    const center=x+pin.offsetLeft+28;
    label.style.translate=(Math.min(W-edge,Math.max(edge,center))-center)+'px 0';
  }
  main.querySelector('[data-go="closer"]').disabled=position.zoom>=3;
  main.querySelector('[data-go="farther"]').disabled=position.zoom<=1;
}
const mapSize = new ResizeObserver(placeMap);
function selectPin(id,center) {
  const w=walls[id];
  mapWall = id;
  if (center) Object.assign(position,{x:w.x,y:w.y});
  main.querySelectorAll('.map-pin').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.go==='pin-'+id)));
  main.querySelector('.map-result div').innerHTML=selectedCard();
  placeMap();
}
main.addEventListener('pointerdown',e=>{
  const stage=e.target.closest('.map-stage');
  if (!stage || e.target.closest('button')) return;
  stage.setPointerCapture(e.pointerId);
  mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:position.x,startY:position.y};
});
main.addEventListener('pointermove',e=>{
  if (!mapDrag||e.pointerId!==mapDrag.id) return;
  position.x=mapDrag.startX+(mapDrag.x-e.clientX)/scale;
  position.y=mapDrag.startY+(mapDrag.y-e.clientY)/scale;
  placeMap();
});
main.addEventListener('lostpointercapture',()=>mapDrag=null);

function routeInfo(r) {
  sheetMode='detail';
  const w=walls[r.wall];
  const done=climbed.has(r.id);
  sheet.innerHTML=`<div class="sheet-inner"><div class="sheet-title">
    <div><div class="mono">${w.name} / Utah</div><h2 id="sheet-title">${r.name}</h2></div>
    ${button('close','Close',icon('close'),'close-btn')}</div>
    <div class="detail"><div class="fact"><b>${r.grade} <span>YDS</span></b><b>${r.style}</b></div>
      <dl><dt>First ascent</dt><dd>${r.fa}</dd></dl>
      <p>${r.points?'This climb has a line on the wall.':'No line is available for this climb.'}</p>
      <div class="pair">${saveRoute(r,true)}
        ${button('log-'+r.id,done?'Remove climbed mark':'Mark climbed',icon(done?'check':'mountain')+(done?'Climbed':'Mark climbed'),'log-btn',`aria-pressed="${done}"`)}
      </div>
      ${button(wall===w.id?'close':'wallroute-'+r.id,r.points?'See line':'View wall',
        (r.points?'See line':'View wall')+icon('right',20),'primary')}
      <small>Route data from OpenBeta</small>
    </div></div>`;
  sheet.dataset.route=r.id;
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('close',()=>{if(!sheet.open) delete sheet.dataset.route;});
function repaint() {
  mapSize.disconnect();
  resize.disconnect();
  readingWall=wall===0;
  document.body.dataset.view=readingWall?'rock':wall>0?'list':tabs[tab].toLowerCase();
  document.title=(wall>=0 ? walls[wall].name : tabs[tab])+' · Climbing Routes';
  nav.querySelectorAll('button').forEach((button,i)=>{
    if (tab===i) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if (readingWall) {
    mappedOnly=false;
    drawMain();
    main.querySelector('.back-btn span').textContent = tabs[tab];
    main.querySelector('.back-btn').setAttribute('aria-label','Back to '+tabs[tab]);
  } else {
    main.innerHTML=wall>0?otherWall(walls[wall]):[landing,explore,mapPage,searchPage,profile][tab]();
    if (visibleMap()) {
      placeMap();
      mapSize.observe(visibleMap());
    }
    const input=main.querySelector('input');
    if (input) {
      input.value=query;
      input.oninput=()=>{
        query=input.value;
        main.querySelector('#results').innerHTML=results();
      };
    }
    syncSaved();
  }
}
function go(next, nextWall=-1, replace=false) {
  if (sheet.open) sheet.close();
  if (wall<0) scrollPositions[tab]=window.scrollY;
  if (next===tab && nextWall<0 && wall<0) scrollPositions[next]=0;
  if (nextWall<0 && next===2 && wall>=0 && next===tab) resetMap();
  const state={tab:next,wall:nextWall};
  const hash='#'+tabs[next].toLowerCase()+(nextWall<0?'':'/wall-'+nextWall);
  if (location.hash!==hash) history[replace?'replaceState':'pushState'](state,'',hash);
  tab=next;
  wall=nextWall;
  repaint();
  window.scrollTo(0,wall<0?scrollPositions[tab]:0);
  if (wall>=0) main.querySelector('.back-btn,.return')?.focus({preventScroll:true});
  if (wall<0 && tab===3 && (!study.search || matchMedia('(pointer:fine)').matches)) {
    main.querySelector('input')?.focus({preventScroll:true});
  }
}
function openWall(id,route) {
  mapWall=id;
  if (id===0) selected = route ? routes[route.id-1] : routes[4];
  go(tab,id);
}
function redrawRow(r) {
  if (wall<0 && tab===4) main.innerHTML=profile();
  else {
    main.querySelectorAll('[data-go="keep-'+r.id+'"]').forEach(b=>b.outerHTML=saveRoute(r));
    if (readingWall) syncSaved();
  }
  if (sheet.open && sheet.dataset.route) routeInfo(r);
}
function addOrRemove(set,id) {
  if (set.has(id)) set.delete(id);
  else set.add(id);
}

handlePageAction = action => {
  if (study.action?.(action)) return true;
  const [cmd,raw]=action.split('-');
  const id=Number(raw);
  const r=allClimbs[id-1];
  switch (cmd) {
    case 'tab': go(id); break;
    case 'back': history.back(); break;
    case 'wall': openWall(id); break;
    case 'wallroute': openWall(r.wall,r); break;
    case 'route':
      if (r.points) openWall(r.wall,r);
      else routeInfo(r);
      break;
    case 'detail': routeInfo(allClimbs[selected.id-1]); break;
    case 'search': go(3); break;
    case 'saved': profileList='saved'; go(4); break;
    case 'profile': profileList=raw; repaint(); break;
    case 'keep':
    case 'log': {
      const set=cmd==='log'?climbed:saved;
      addOrRemove(set,id);
      redrawRow(r);
      if (sheet.open) sheet.querySelector(cmd==='log'?'.log-btn':'.keep')?.focus({preventScroll:true});
      else toast(set.has(id)?r.name+' saved':r.name+' removed');
      break;
    }
    case 'grade': filter=id; scrollPositions[1]=0; go(1); break;
    case 'filter':
      filter=id;
      if (!matching(walls[mapWall]).length) mapWall=matches()[0].id;
      if (tab===2) resetMap();
      repaint();
      main.querySelector('[data-go="'+action+'"]').focus({preventScroll:true});
      break;
    case 'mapwall':
      mapWall=id;
      if (!matching(walls[id]).length) filter=0;
      Object.assign(position,{x:walls[id].x,y:walls[id].y});
      go(2);
      break;
    case 'pin': selectPin(id,false); break;
    case 'west':
    case 'east': {
      const list=matches().sort((a,b)=>a.x-b.x);
      const i=list.findIndex(w=>w.id===mapWall);
      selectPin(list[(i+(cmd==='east'?1:-1)+list.length)%list.length].id,true);
      break;
    }
    case 'closer':
    case 'farther':
      position.zoom=Math.min(3,Math.max(1,position.zoom+(cmd==='closer'?0.5:-0.5)));
      placeMap();
      break;
    case 'recenter': resetMap(); placeMap(); break;
    default:return false;
  }
  return true;
};

history.scrollRestoration='manual';
window.addEventListener('popstate',e=>{
  if (!e.state || !Number.isInteger(e.state.tab)) return;
  if (sheet.open) sheet.close();
  if (wall<0) scrollPositions[tab]=window.scrollY;
  tab=e.state.tab;
  wall=e.state.wall;
  repaint();
  window.scrollTo(0,wall<0?scrollPositions[tab]:0);
});
document.addEventListener('keydown',e=>{
  if (!sheet.open && wall>0 && e.key==='Escape') history.back();
});
// The third preview shares the tab history, route data and wall viewer.
const study=window.guidebook?.() || {};
const path=(location.hash.slice(1) || study.start || 'home').split('/');
const initialTab=Math.max(0,tabs.findIndex(t=>t.toLowerCase()===path[0]));
const initialWall=Number(path[1]?.split('-')[1]);
history.replaceState({tab:initialTab,wall:-1},'','#'+tabs[initialTab].toLowerCase());
go(initialTab);
if (walls[initialWall]) openWall(initialWall);
