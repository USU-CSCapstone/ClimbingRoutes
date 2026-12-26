// Standalone comparison, with no account, network or persisted writes.
// Snapshot of data/openbeta/date-wall.json in left-to-right order.
// Each trace uses the 1500 by 1000 still in mobile/src/ui/home/featured-wall.ts.
const routes = [
  { id: 1, name: 'Trix', grade: '5.5', french: '4b', fa: 'James Fillerup' },
  { id: 2, name: 'The Flirt', grade: '5.8-', french: '5b', fa: 'Lance Dickey' },
  { id: 3, name: 'Twitterpation', grade: '5.8-', french: '5b', fa: 'Eric Ripplinger' },
  { id: 4, name: 'Smitten', grade: '5.9+', french: '5c', fa: 'Lance Dickey',
    points: '348,889 347,869 348,849 351,829 352,809 354,789 354,769 354,749 351,729 347,709 343,689 339,669 335,649 334,629 333,609 339,589 341,569 343,549 348,529 344,509 341,489 338,469 335,449 332,429 329,409 331,389 337,369 341,349 344,329 348,309 355,289 351,269 347,249 347,229 345,215',
    marker: [334,649] },
  { id: 5, name: 'Hooked', grade: '5.10a', french: '6a', fa: 'Lance Dickey',
    points: '517,829 518,809 521,789 523,769 527,749 525,729 517,709 510,689 509,669 512,649 516,629 519,609 523,589 527,569 531,549 534,529 533,509 533,489 534,469 531,449 518,429 503,409 489,389 474,369 481,349 495,329 502,309 504,289 493,269 490,249 486,229 484,200 482,178',
    marker: [496,309] },
  { id: 6, name: 'NCMO', grade: '5.6', french: '4c', fa: 'Eric Ripplinger',
    points: '569,809 579,789 585,769 593,749 602,729 612,709 612,689 637,669 648,649 654,629 663,609 666,589 666,569 670,549 680,529 705,509 739,489 718,469 699,449 672,429 654,409 645,389 641,380',
    marker: [730,488] },
];
const lines = routes.filter(r => r.points);
const rock = '../../../mobile/assets/images/home-wall-plain.jpg';
const main = document.querySelector('main');
const sheet = document.querySelector('dialog');
const issue = document.body.className;
const isBook = issue === 'field-notes';
const isScope = issue === 'contour';
const saved = new Set();
let selected = routes[4];
let mappedOnly = false;
let byGrade = false;
let readingWall = isScope;
let toastTimeout;
let zoom = 1;
let panX = 0;
let panY = 0;
let drag;
let sheetMode;
let beforeWall;

const glyphs = {
  search: '<circle cx="10.3" cy="10.3" r="6.8"/><path d="m15.4 15.4 5.5 5.5"/>',
  right: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  up: '<path d="M5 19 19 5M5 5h14v14"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  routes: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  save: '<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.6L5 21Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  sort: '<path d="M8 5h12M8 12h9M8 19h6M3 4v16M1 17l2 3 2-3"/>',
  cube: '<path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  reset: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/>',
  eye: '<path d="M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  trace: '<path d="m7 17 1-5 6-3 2-3"/><circle cx="6" cy="19" r="2.3"/><circle cx="17" cy="4.4" r="2.3"/>',
};

function icon(key, size = 22) {
  return `<svg aria-hidden="true" class="icon ${key}" viewBox="0 0 24 24" width="${size}" height="${size}"
    fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[key]}</svg>`;
}
const nn = n => String(n).padStart(2,'0');
function button(action, label, body, cls = '', attrs = '') {
  return `<button type="button" data-go="${action}" aria-label="${label}" title="${label}" class="${cls}" ${attrs}>${body}</button>`;
}

function mark() {
  if (isBook) return `<svg viewBox="0 0 54 40" class="logo" aria-hidden="true">
    <circle cx="30" cy="17" r="14" fill="var(--red)"/>
    <path d="M1 34 15 14l5 5L29 8l10 15 4-3 10 14Z" fill="currentColor" stroke="var(--bg)" stroke-width="2"/>
    <path d="m11 29 4-11 3 5m3 3 8-14-2 10 4-1 3 7-6-4Z" fill="var(--bg)"/>
    <path d="M9 37h36" stroke="currentColor" stroke-width="2"/></svg>`;
  if (isScope) return `<svg viewBox="0 0 42 42" class="logo" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
    <path d="m3 30 12-21 6 11L29 5l11 22-10 10H14Z"/><path d="m4 30 12-11 6 10 7-14 7 16M14 36l4-8 4 7 7-10 3 8"/></svg>`;
  return `<svg class="logo" viewBox="0 0 58 38" fill="currentColor" aria-hidden="true">
    <path d="M0 35 22 3h10L10 35Zm17 0L38 3h9L27 35Zm17 0L47 15l10 20H46l-1-5-3 5Z"/></svg>`;
}

function brand() {
  return `<div class="brand">${mark()}<span>Climbing Routes</span></div>`;
}

function utilities() {
  return `<div class="utilities">
    ${button('search','Search routes',icon('search')+'<span>Search</span>','nav-btn')}
    ${button('saved','Saved routes',icon('save')+'<span>Saved</span><i class="counter" hidden></i>','nav-btn')}
  </div>`;
}

function saveButton(r, words = false) {
  return button('save-'+r.id, 'Save '+r.name, icon('save') + (words ? '<span>Save</span>' : ''), 'save-btn');
}

function row(r) {
  const traced = r.points ? 'On wall' : 'No line';
  return `<div class="route-row" data-row="${r.id}">
    ${button('pick-'+r.id, r.name+' '+r.grade+', '+traced,
      `<span class="index mono">${nn(r.id)}</span>
       <span class="route-name">${r.name}</span>
       <span class="trace-state ${r.points?'traced':''}">${r.points?icon('trace',17):''}${traced}</span>
       <span class="grade">${r.grade}</span>`,'route-choice')}
    ${saveButton(r)}
  </div>`;
}
const gradeOrder = [1,6,2,3,4,5];
function routeList() {
  const items = [...(mappedOnly ? lines : routes)];
  if (byGrade) items.sort((a,b) => gradeOrder.indexOf(a.id)-gradeOrder.indexOf(b.id));
  return items.map(row).join('');
}

function exposure() {
  return `<div class="story">
    <div class="silhouette" aria-hidden="true"></div>
    <header>${brand()}${utilities()}</header>
    <section class="cover">
      <div class="kicker mono"><b></b> Logan Canyon <span>/</span> Utah</div>
      <h1><span>Date</span> <span>Wall</span></h1>
      <div class="specs"><span>6 sport routes</span><span>5.5 to 5.10a</span></div>
      ${button('open','Explore wall','Explore wall'+icon('up',24),'primary')}
    </section>
    <section class="lineup" aria-label="Routes with lines">
      <div class="line-heading"><strong class="mono">On the wall</strong>
        ${button('list','All routes','All 6 routes'+icon('right',19),'all-btn')}</div>
      ${lines.map(r => button('pick-'+r.id,'View '+r.name+' '+r.grade,
        `<svg viewBox="${r.marker[0]-125} ${r.marker[1]-125} 250 250" class="thumb" aria-hidden="true">
          <image width="1500" height="1000" href="${rock}"/>
          <polyline fill="none" stroke="var(--accent)" stroke-width="10" points="${r.points}"/></svg>
         <span>${r.name}<b>${r.grade}</b></span>${icon('up',20)}`,'shortcut')).join('')}
    </section>
  </div>`;
}

function fieldNotes() {
  return `<div class="folio">
    <header>${brand()}${utilities()}</header>
    <div class="spread">
      <section class="plate">
        ${button('area','Back to Logan Canyon',icon('back',18)+' Logan Canyon, Utah','crumb mono')}
        <h1>Date Wall</h1>
        <figure>
          <img src="assets/field-notes.webp" alt="Illustrated canyon with pine trees below sunlit cliffs">
          ${button('open','View wall topo',icon('cube',18)+'Wall topo','on-plate')}
          <figcaption class="mono"><span>Logan Canyon</span><span>41.7428° N &nbsp;111.7827° W</span></figcaption>
        </figure>
        <div class="book-summary">
          <div>6 sport routes <span>5.5 to 5.10a</span></div>
          ${button('open','View wall topo','Wall topo'+icon('up',19),'primary')}
        </div>
      </section>
      <section class="catalog">
        <div class="catalog-title"><h2>Route index</h2>
          ${button('sort','Sort by grade',icon('sort',18)+'<span>By grade</span>','sort-btn')}</div>
        <div class="rows">${routeList()}</div>
        <div class="foot mono">Date Wall <span>Route data from OpenBeta</span></div>
      </section>
    </div>
  </div>`;
}

function routeGraphics(r) {
  const [sx,sy] = r.points.split(' ')[0].split(',');
  return `<g class="trace" data-line="${r.id}">
    <polyline class="hit" data-go="pick-${r.id}" points="${r.points}"/>
    <polyline class="under" points="${r.points}"/>
    <polyline class="line" points="${r.points}"/>
    <circle class="foot-dot" cx="${sx}" cy="${sy}" r="11"/>
  </g>`;
}

function viewer() {
  return `<section class="viewer" aria-label="Date Wall route diagram">
    <div class="scene">
      <svg viewBox="0 0 1500 1000" class="rock" role="img" aria-label="Date Wall model still with the three traced sport routes">
        <image href="${rock}" width="1500" height="1000"/>
        ${lines.map(routeGraphics).join('')}
      </svg>
      ${lines.map(r => {
        const [x,y] = r.points.split(' ').at(-1).split(',').map(Number);
        return button('pick-'+r.id,'Show '+r.name+' '+r.grade,`<span>${r.grade}</span>`,'marker',
          `data-line="${r.id}" style="left:${x/15}%;top:${y/10}%"`);
      }).join('')}
    </div>
    <div class="view-tools">
      ${button('in','Zoom in',icon('plus'))}
      ${button('out','Zoom out',icon('minus'))}
      ${button('reset','Fit wall',icon('reset'))}
    </div>
    <div class="view-label mono">${icon('cube',18)} Model still</div>
  </section>`;
}

function reader() {
  return `<div class="reader">
    <header>${brand()}
      <span class="coordinates mono">41.7428° N &nbsp; 111.7827° W</span>
      ${utilities()}
    </header>
    <aside>
      <div class="reader-title">
        ${button('back',isScope?'Logan Canyon':'Back',icon('back',24)+'<span>'+(isScope?'Logan Canyon':'Back')+'</span>','back-btn')}
        <div><div class="mono">Logan Canyon, UT</div><h1>Date Wall</h1></div>
        ${button('lines','Hide route lines',icon('eye',24),'eyes','aria-pressed="true"')}
      </div>
      <div class="side-index">
        <div class="tabs">
          ${button('all','All routes','All routes <b>6</b>')}
          ${button('traced','Routes on wall','On wall <b>3</b>')}
        </div>
        <div class="rows">${routeList()}</div>
        <div class="source mono">Route data from OpenBeta</div>
      </div>
    </aside>
    <div class="canvas">${viewer()}
      <section class="selection" aria-label="Selected route"></section>
    </div>
  </div>`;
}

function fit() {
  const frame = document.querySelector('.viewer');
  if (!frame) return;
  const scene = frame.querySelector('.scene');
  const scale = Math.min(frame.clientWidth/656,frame.clientHeight/956) * zoom;
  const w = scale*1500, h = scale*1000;
  const cx = frame.clientWidth/2, cy = frame.clientHeight/2;
  // Leave enough room between the two highest labels on short phone screens.
  const gap = Math.max(0,80-137*scale);
  const lift = zoom===1 ? Math.max(0,59-(cy-342*scale)) : 0;
  scene.querySelector('[data-line="4"].marker').style.setProperty('--gap',gap+'px');
  panX = Math.max(-Math.max(0,w*.60-cx),Math.min(Math.max(0,w*.30-cx),panX));
  panY = Math.max(-Math.max(0,h*.48-cy),Math.min(Math.max(0,h*.52-cy),panY));
  Object.assign(scene.style,{width:w+'px',height:h+'px',left:cx-506*scale+panX+'px',top:cy-520*scale+lift+panY+'px'});
  frame.classList.toggle('zoomed',zoom>1);
  frame.querySelector('[data-go="out"]').disabled = zoom <= 1;
  frame.querySelector('[data-go="in"]').disabled = zoom >= 2.5;
}
const resize = new ResizeObserver(fit);
function updateChoice() {
  const r = selected;
  main.querySelectorAll('[data-row],[data-line]').forEach(el=>{
    const active = +(el.dataset.row || el.dataset.line) === r.id;
    el.classList.toggle('chosen',active);
    const b = el.matches('button') ? el : el.querySelector('button');
    if (b) b.setAttribute('aria-pressed',String(active));
  });
  main.querySelector('[data-go="all"]').setAttribute('aria-pressed',String(!mappedOnly));
  main.querySelector('[data-go="traced"]').setAttribute('aria-pressed',String(mappedOnly));
  main.querySelector('.selection').innerHTML = `
    <div aria-live="polite" class="choice-copy">
      <div class="mono">Route ${nn(r.id)} <span>·</span> Sport ${r.points?'':'<span>·</span> No line'}</div>
      <div class="choice-main"><h2>${r.name}</h2><strong>${r.grade}</strong></div>
    </div>
    <div class="choice-actions">
      ${button('list','All routes',icon('routes',18)+'All 6 routes','show-list')}
      ${saveButton(r)}
      ${button('detail','Route details','Route details'+icon('right',20),'primary')}
    </div>`;
  syncSaved();
  fit();
}

function drawMain() {
  resize.disconnect();
  main.innerHTML = readingWall ? reader() : isBook ? fieldNotes() : exposure();
  if (readingWall) {
    zoom = 1;
    panX = panY = 0;
    updateChoice();
    resize.observe(main.querySelector('.viewer'));
  } else if (isBook) refreshTable();
  syncSaved();
}

function choose(r) {
  const trigger = document.activeElement;
  const wasFiltered = mappedOnly;
  const fromSheet = sheet.open;
  if (fromSheet) sheet.close();
  selected = r;
  if (!r.points) mappedOnly = false;
  if (!readingWall) {
    beforeWall = {y:window.scrollY,action:trigger?.dataset.go};
    readingWall = true;
    drawMain();
    window.scrollTo(0,0);
    main.querySelector('.back-btn').focus({preventScroll:true});
  } else {
    zoom = 1;
    panX = panY = 0;
    if (mappedOnly !== wasFiltered) refreshTable();
    showLines(true);
    updateChoice();
  }
  if (!r.points) openSheet('detail');
  else if (fromSheet && readingWall && trigger?.closest('dialog')) {
    main.querySelector('.marker.chosen').focus({preventScroll:true});
  }
}

function refreshTable() {
  main.querySelector('.rows').innerHTML = routeList();
  const sort = main.querySelector('.sort-btn');
  if (sort) {
    const label = byGrade ? 'Left to right' : 'By grade';
    sort.querySelector('span').textContent = label;
    sort.title = 'Sort '+label.toLowerCase();
    sort.setAttribute('aria-label',sort.title);
  }
  syncSaved();
}

function syncSaved() {
  document.querySelectorAll('.save-btn').forEach(b=>{
    const r = routes[Number(b.dataset.go.slice(5))-1];
    const active = saved.has(r.id);
    b.setAttribute('aria-pressed', String(active));
    b.title = active ? 'Unsave '+r.name : 'Save '+r.name;
    b.setAttribute('aria-label',b.title);
    if (b.querySelector('span')) b.querySelector('span').textContent = active ? 'Saved' : 'Save';
  });
  document.querySelectorAll('.counter').forEach(c=>{
    c.textContent = saved.size;
    c.hidden = !saved.size;
  });
}

function toast(message) {
  const el = document.getElementById('status');
  clearTimeout(toastTimeout);
  el.textContent = message;
  toastTimeout = setTimeout(()=>el.textContent='',2100);
}

function filterList(query = '') {
  const search = query.trim().toLowerCase().replaceAll('−','-');
  const result = routes.filter(r=>(sheetMode !== 'saved'||saved.has(r.id)) &&
    [r.name,r.grade,r.french,'Date Wall','Logan Canyon','Utah'].some(t=>t.toLowerCase().includes(search)));
  sheet.querySelector('.matches').innerHTML = result.map(row).join('') ||
    (sheetMode === 'saved' ?
      '<p class="empty">No saved routes yet. Use the bookmark on a route to keep it here during this preview.</p>' :
      '<p class="empty">No matches at Date Wall. Try another name or grade.</p>');
  syncSaved();
}

function detail() {
  const r = selected;
  return `<div class="detail">
    <div class="fact"><b>${r.grade} <span>YDS</span></b><b>${r.french} <span>French</span></b></div>
    <dl><dt>Wall</dt><dd>Date Wall</dd><dt>Climbing style</dt><dd>Sport</dd>
      <dt>First ascent</dt><dd>${r.fa}</dd></dl>
    <p>${r.points ? 'This route has a traced line on the wall.' : 'No line has been traced for this route. The wall shows the three routes with lines.'}</p>
    <div class="pair">${saveButton(r,true)}
    ${button('close','Return to wall','View wall'+icon('right',20),'primary')}</div>
    <small>Route data from OpenBeta</small>
  </div>`;
}

function openSheet(mode) {
  sheetMode = mode;
  const title = {search:'Search routes',saved:'Saved routes',list:'All routes',detail:selected.name,area:'Logan Canyon'}[mode];
  const content = document.createElement('div');
  content.className = 'sheet-inner';
  content.innerHTML = `<div class="sheet-title">
    <div><div class="mono">${mode === 'area' ? 'Utah' : 'Date Wall &nbsp; / &nbsp; Utah'}</div><h2 id="sheet-title">${title}</h2></div>
    ${button('close','Close',icon('close',24),'close-btn')}</div>
    ${mode==='list' ? '<div class="list-tools">'+utilities()+'</div>' : ''}
    ${mode==='search'?'<input type="search" autocomplete="off" aria-label="Search routes by name or grade" placeholder="Search by name or grade">':''}
    ${mode==='detail'?detail():mode==='area'?
      button('close','Open Date Wall','<b>Date Wall</b><span>6 sport routes</span>'+icon('right'),'area-link')
      :'<div class="matches"></div>'}
    ${mode==='saved'?'<small>Bookmarks last until you reload this design.</small>':''}`;
  sheet.replaceChildren(content);
  if (content.querySelector('.matches')) filterList();
  syncSaved();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  const search = sheet.querySelector('input');
  if (search) {
    search.focus();
    search.oninput = () => filterList(search.value);
  } else sheet.querySelector('.close-btn').focus();
}
function showLines(on) {
  const eyes = main.querySelector('.eyes');
  eyes.setAttribute('aria-pressed', String(on));
  eyes.title = on ? 'Hide route lines' : 'Show route lines';
  eyes.setAttribute('aria-label',eyes.title);
  main.querySelector('.viewer').classList.toggle('hidden-lines',!on);
}

// A surrounding navigation study can own page transitions and reuse the wall controls.
let handlePageAction;
function act(action) {
  if (handlePageAction?.(action)) return;
  const [key,value] = action.split('-');
  const route = routes[Number(value)-1];
  switch (key) {
    case 'open':
    case 'pick':
      choose(route || (selected.points ? selected : routes[4]));
      break;
    case 'back':
      if (isScope) return openSheet('area');
      readingWall = mappedOnly = false;
      drawMain();
      window.scrollTo(0,beforeWall.y);
      main.querySelector(`[data-go="${beforeWall.action}"]`)?.focus({preventScroll:true});
      break;
    case 'close':
      sheet.close();
      break;
    case 'save': {
      const unSave = saved.has(route.id);
      if (unSave) saved.delete(route.id);
      else saved.add(route.id);
      syncSaved();
      if (sheet.open && sheetMode==='saved') {
        filterList();
        sheet.querySelector('.close-btn').focus();
      } else if (!sheet.open) toast(route.name+(unSave?' removed':' saved for this preview'));
      break;
    }
    case 'sort':
      byGrade = !byGrade;
      refreshTable();
      break;
    case 'all':
    case 'traced':
      mappedOnly = key==='traced';
      if (mappedOnly && !selected.points) selected = lines[0];
      if (mappedOnly) showLines(true);
      refreshTable();
      updateChoice();
      break;
    case 'lines':
      showLines(main.querySelector('.viewer').classList.contains('hidden-lines'));
      break;
    case 'in':
    case 'out':
    case 'reset':
      zoom = key==='reset' ? 1 : Math.min(2.5,Math.max(1,zoom+(key === 'in' ? .5 : -.5)));
      if (zoom === 1) panX = panY = 0;
      fit();
      break;
    default:
      openSheet(key);
  }
}

document.addEventListener('click',e=>{
  if (e.target===sheet) {
    const rect = sheet.getBoundingClientRect();
    if (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) sheet.close();
    return;
  }
  const control = e.target.closest('[data-go]');
  if (control && !control.closest('.zoomed .hit')) act(control.dataset.go);
});
document.addEventListener('keydown',e=>{
  if (sheet.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
  if (e.key === '/') { e.preventDefault(); act('search'); }
  if (readingWall && e.key==='Escape' && !isScope) act('back');
  if (readingWall && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    const dir = e.key==='ArrowRight' ? 1 : -1;
    choose(lines[(lines.indexOf(selected)+dir+lines.length)%lines.length]);
  }
});
main.addEventListener('pointerdown',e=>{
  if (e.target.closest('button') || !e.target.closest('.zoomed')) return;
  const view = e.target.closest('.viewer');
  view.setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,x:e.clientX-panX,y:e.clientY-panY};
});
main.addEventListener('pointermove',e=>{
  if (drag?.id !== e.pointerId) return;
  panX = e.clientX-drag.x;
  panY = e.clientY-drag.y;
  fit();
});
main.addEventListener('lostpointercapture',()=>drag=null);
if (issue !== 'journey') drawMain();
