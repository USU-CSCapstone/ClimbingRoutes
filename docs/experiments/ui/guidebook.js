// Loaded by guidebook.html only. The same bookmarks follow a route across all five tabs.
window.guidebook = function () {
  Object.assign(glyphs,{
    camera:'<path d="M3 6.5h4L9 4h6l2 2.5h4a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
    pencil:'<path d="m4 15 12-12a1.4 1.4 0 0 1 2 0l3 3a1.4 1.4 0 0 1 0 2L9 20l-6 1Zm10-10 5 5M4 15l5 5"/>',
  });
  const examples={saved:[8,6,5],climbed:[19,6,4]};
  const categories=['All','Areas','Walls','Routes'];
  let category=0;
  let displayName='Guest climber';
  let photoFor;
  const photos={};
  const picker=document.querySelector('#photo');

  // Keep the original files on the device. Each object URL lasts only for this page.
  picker.onchange=async()=>{
    const file=picker.files[0];
    if (!file) return;
    const slot=photoFor;
    picker.value='';
    const url=URL.createObjectURL(file);
    const preview=new Image();
    preview.src=url;
    try {
      await preview.decode();
    } catch {
      URL.revokeObjectURL(url);
      toast('Choose a JPEG, PNG or WebP photo.');
      return;
    }
    if (photos[slot]) URL.revokeObjectURL(photos[slot]);
    photos[slot]=url;
    document.body.style.setProperty('--'+slot+'-photo','url('+url+')');
    document.body.classList.add(slot+'-photo');
    if (slot==='area' && tab===3 && wall<0) updateResults();
    if (sheet.open && sheetMode==='edit') sheet.querySelector('.cover-reset').hidden=false;
    toast(slot==='area' ? 'Photo updated on Home and Search' : 'Cover updated');
  };

  function mapCard(w,items) {
    const hasLines=w.id===0;
    return button('wall-'+w.id,'Open '+w.name+', '+count(items.length,'route')+', '+spanOf(items),
      `<span class="map-picture">${wallArt(w)}</span>
       <span class="map-copy">
         <span class="micro">${hasLines?icon('cube',16)+'Wall topo':icon('pin',16)+'Logan Canyon'}</span>
         <strong>${w.name}${icon('up',19)}</strong>
         <small>${stats(w,items)}</small>
       </span>`,'map-card');
  }

  function canyon() {
    return `<div class="canyon">
      ${button('area','Explore all walls in Logan Canyon',
        `<span class="canyon-info"><span class="micro">${icon('pin',16)} Utah</span>
          <strong>Logan Canyon</strong><small>${count(walls.length,'wall')} &nbsp;·&nbsp; ${count(allClimbs.length,'route')}</small>
        </span><span class="go-circle">${icon('up',23)}</span>`,'area-photo')}
      ${button(photos.area?'restore-area':'photo-area',photos.area?'Restore original canyon photo':'Try a photo on Search and Home',
        icon(photos.area?'reset':'camera',21),'camera-btn')}
    </div>`;
  }

  function search() {
    return `<section class="library lookup">
      <header><h1>Search</h1>${button('tab-2','Open map',icon('map',20)+'Map','pill')}</header>
      <div class="find">${icon('search',22)}
        <input type="search" placeholder="Area, wall, route or grade" aria-label="Search for an area, wall, route or grade" autocomplete="off">
      </div>
      <div id="results">${browse()}</div>
    </section>`;
  }

  function group(i,items,render,limit) {
    if (!items.length || (category && category!==i)) return '';
    const more=!category && items.length>limit;
    const link=more?button('show-'+i,'See all '+items.length+' '+categories[i].toLowerCase(),
      'All '+items.length+icon('right',17),'text-link'):`<span class="sub">${items.length}</span>`;
    return `<section>${strip(categories[i],link)}${(more?items.slice(0,limit):items).map(render).join('')}</section>`;
  }

  function browse() {
    const q=query.toLowerCase().trim().replaceAll('−','-');
    const test=text=>text.toLowerCase().includes(q);
    const area=test('Logan Canyon') || test('Utah');
    const crags=walls.filter(w=>area || test(w.name));
    const climbs=allClimbs.filter(r=>crags.includes(walls[r.wall]) || [r.name,r.grade,r.style].some(test));
    const showArea=area && (category===0 || category===1);
    const chips=categories.map((title,i)=>button('show-'+i,title,'<span>'+title+'</span>','filter',
      `aria-pressed="${category===i}"`)).join('');
    const body=(showArea?canyon():'')+group(2,crags,w=>card(w),2)+group(3,climbs,entry,4);
    return `<div class="grades kinds" aria-label="Result type" role="group">${chips}</div>
      <div class="hits">${body || `<div class="blank">
        ${icon('search',32)}<h2>No matches in Logan Canyon</h2>
        <p>Try a wall name or a grade like 5.10.</p>
        ${button('clear','Clear search','Clear search','primary')}</div>`}
      </div>
      <p class="credit">Logan Canyon sample · OpenBeta</p>`;
  }

  function updateResults() {
    main.querySelector('#results').innerHTML=browse();
  }

  function routeArt(r) {
    if (!r.points) return wallArt(walls[r.wall]);
    const [x,y]=r.marker;
    return `<svg class="still" viewBox="${x-206} ${y-170} 412 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href="${rock}" width="1500" height="1000"/>
      <polyline points="${r.points}" fill="none" stroke="#10211c" stroke-width="20"/>
      <polyline points="${r.points}" fill="none" stroke="var(--lime)" stroke-width="10"/>
    </svg>`;
  }
  function logRow(r) {
    return `<div class="log-row">
      ${button('route-'+r.id,r.name+' '+r.grade+' at '+walls[r.wall].name,
        `<span class="tile-art">${routeArt(r)}</span>
        <span class="log-copy"><strong>${r.name}</strong><small>${walls[r.wall].name}</small>
        <span class="meta"><b>${r.grade}</b>${r.style}</span></span>`,'log-open')}
      ${profileList==='saved'?saveRoute(r):button('info-'+r.id,'Climb details for '+r.name,icon('check',21),'done')}
    </div>`;
  }

  function profilePage() {
    const done=[...climbed].map(id=>allClimbs[id-1]);
    const top=done.length?spanOf(done).split(' to ').at(-1):'–';
    const total=new Set(done.map(r=>r.wall)).size;
    const list=profileList==='saved'?saved:climbed;
    const safeName=document.createElement('span');
    safeName.textContent=displayName;
    return `<section class="logbook">
      <div class="log-cover">
        <header><div class="guest">
          <span class="avatar">${icon('mountain',30)}</span>
          <span><strong>${safeName.innerHTML}</strong><small>Temporary profile</small></span>
        </div>
        ${button('edit','Edit temporary profile',icon('pencil',20),'edit')}</header>
        <h1>My logbook</h1>
      </div>
      <section class="log-body">
        <div class="log-stats">
          <span><b>${done.length}</b>Routes climbed</span>
          <span><b>${total}</b>${total===1?'Wall':'Walls'}</span>
          <span><b>${top}</b>Top grade</span>
        </div>
        <div class="log-tabs">
          ${[['saved','Saved',saved,'save'],['climbed','Climbed',climbed,'mountain']].map(([key,label,set,glyph])=>
            button('profile-'+key,label,icon(glyph,18)+label+' <b>'+set.size+'</b>','',`aria-pressed="${profileList===key}"`)).join('')}
        </div>
        ${list.size?[...list].reverse().map(id=>logRow(allClimbs[id-1])).join(''):`<div class="blank">
          <h2>${profileList==='saved'?'No saved routes yet':'No climbs logged yet'}</h2>
          <p>${profileList==='saved'?'Tap the bookmark beside a route.':'Open a route and mark it as climbed.'}</p>
          ${button('tab-3','Search routes','Search routes'+icon('right',18),'primary')}
        </div>`}
        <div class="log-note">
          <p>Changes last until you reload.</p>
          ${button('examples','Load sample logbook','Load sample logbook','text-link')}
        </div>
      </section>
    </section>`;
  }

  function editProfile() {
    sheetMode='edit';
    sheet.innerHTML=`<div class="sheet-inner editor">
      <div class="sheet-title"><h2 id="sheet-title">Edit profile</h2>${button('close','Close',icon('close'),'close-btn')}</div>
      <form><label for="guest">Display name</label>
        <input id="guest" name="guest" autocomplete="off" maxlength="26">
        <div class="cover-preview">${button('photo-cover','Choose cover photo',icon('camera',20)+'Change cover','pill')}</div>
        ${button('restore-cover','Restore cover photo','Restore cover','text-link cover-reset',photos.cover?'':'hidden')}
        <p class="credit">Your name, photos and climbs stay in this preview until you reload.</p>
        <button class="primary" type="submit">Done ${icon('check',20)}</button>
      </form></div>`;
    const name=sheet.querySelector('input');
    name.value=displayName;
    sheet.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      displayName=name.value.trim() || 'Guest climber';
      sheet.close();
      repaint();
      main.querySelector('.edit').focus({preventScroll:true});
    };
    sheet.showModal();
  }

  function action(value) {
    const [cmd,key]=value.split('-');
    switch (cmd) {
      case 'area': filter=0; scrollPositions[1]=0; go(1); break;
      case 'show':
      case 'clear':
        if (cmd==='clear') main.querySelector('input').value=query='';
        category=Number(key)||0;
        updateResults();
        window.scrollTo(0,0);
        main.querySelector(cmd==='clear'?'input':'.kinds [aria-pressed="true"]').focus({preventScroll:true});
        break;
      case 'edit': editProfile(); break;
      case 'photo':
        photoFor=key;
        picker.click();
        break;
      case 'restore':
        URL.revokeObjectURL(photos[key]);
        delete photos[key];
        document.body.style.removeProperty('--'+key+'-photo');
        document.body.classList.remove(key+'-photo');
        if (key==='area') updateResults();
        else sheet.querySelector('.cover-reset').hidden=true;
        break;
      case 'info': routeInfo(allClimbs[Number(key)-1]); break;
      case 'examples':
        examples.saved.forEach(id=>saved.add(id));
        examples.climbed.forEach(id=>climbed.add(id));
        repaint();
        window.scrollTo(0,0);
        toast('Sample climbs added');
        break;
      default: return false;
    }
    return true;
  }
  return {start:'navigate',mapCard,search,results:browse,profile:profilePage,action};
};
