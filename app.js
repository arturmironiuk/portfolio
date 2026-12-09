import {caseStudies} from './project-data.js';
import {videoSources} from './video-sources.js';
const projects=[
 {id:'walk15',title:'Walk15',type:'Branding | Illustration | Ads | UX/UI | Animation',cover:'1a021.png',crop:[116.27,116.11,-8.71,-6.38],groups:['Illustration','Motion & video','Branding','Social media']},
 {id:'skinija',title:'Skinija',type:'Campaigns | Social media | Animation',cover:'458f0.png',groups:['Motion & video','Social media']},
 {id:'heart-warmers',title:'Heart Warmers',type:'Illustration',cover:'6b50c.png',crop:[156.11,181.35,-26.4,-38.13],groups:['Illustration']},
 {id:'flower-town',title:'Flower Town',type:'Posters',cover:'96dc0.png',crop:[100,251.14,0,-79.64],groups:['Illustration']},
 {id:'brandbook-peeks',title:'Brandbook peeks',type:'',cover:'72551.png',groups:['Branding']},
 {id:'social-media-style',title:'Social media style',type:'',cover:'cb5cd.png',groups:['Social media']},
 {id:'logofolio',title:'Logofolio',type:'',cover:'cd1b2.png',groups:['Branding']},
 {id:'breadtopia',title:'Breadtopia',type:'Illustration',cover:'08125.png',crop:[113.07,112.99,-6.6,-6.49],groups:['Illustration']},
 {id:'rovaltra',title:'Rovaltra',type:'Video editing',cover:'4e7f0.png',groups:['Motion & video']},
 {id:'fish-packaging',title:'Fish packaging',type:'Packaging',cover:'6bc8c.png',crop:[172.02,213.25,-32.41,-19.66],groups:['Branding']},
 {id:'lauksva',title:'Lauksva',type:'Reels',cover:'1b76d.png',groups:['Motion & video','Social media']},
 {id:'viriesg',title:'VIRIesg',type:'Motion graphics video',cover:'d8306.png',crop:[143.2,123.94,-21.54,-11.88],groups:['Motion & video']},
 {id:'outside-the-box',title:"Can't think outside of the box?",type:'Posters',cover:'27d3d.png',crop:[104.98,100.31,-4.99,-.05],groups:[]}
];
const byId=Object.fromEntries(projects.map(p=>[p.id,p]));
const filters=['All','Illustration','Motion & video','Branding','Social media'];
const filterOrders={'Illustration':['walk15','heart-warmers','flower-town','breadtopia'],'Motion & video':['walk15','skinija','rovaltra','lauksva','viriesg'],'Branding':['walk15','brandbook-peeks','logofolio','fish-packaging'],'Social media':['walk15','skinija','social-media-style','lauksva']};
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cropStyle=c=>c?'--iw:'+c[0]+'%;--ih:'+c[1]+'%;--ix:'+c[2]+'%;--iy:'+c[3]+'%':'';
const asset=file=>'assets/'+file;
const main=document.getElementById('main');
const card=(p,showType=true)=>`<a class="card" href="?project=${encodeURIComponent(p.id)}"><div class="cover ${p.crop?'crop':''}" style="${cropStyle(p.crop)}"><img src="${asset(p.cover)}" alt="${escapeHTML(p.title)}" loading="lazy" decoding="async"></div><div class="meta"><h3 class="card-title">${escapeHTML(p.title)}</h3>${showType&&p.type?`<span class="category">${escapeHTML(p.type)}</span>`:''}</div></a>`;
const section=(heading,items,large=false,filtered=false)=>`<section class="work-section"><h2>${escapeHTML(heading)}</h2><div class="grid ${large?'large':''} ${filtered?'filtered':''}">${items.map(p=>card(p)).join('')}</div></section>`;
function footer(project=false){return `<footer class="contact ${project?'project-footer':''}" id="contact"><div class="contact-title"><h2>Let’s create something</h2></div><div class="contact-details"><a href="tel:+37060765775">+370 607 65775</a><a href="mailto:arturmironiuk27@gmail.com">arturmironiuk27@gmail.com</a></div><div class="bottom"><span>© 2026 Artur Mironiuk</span><a href="#top">Back to top ↑</a></div></footer>`;}
function home(){main.innerHTML=`<section class="hero"><div class="hero-title-wrap"><h1>Artur Mironiuk</h1></div><div class="hero-row"><p class="intro">Illustration, brand identity, social media and animation.</p><a class="button" href="#contact">Contact me →</a></div></section><section class="work" id="work"><div class="filters" role="group" aria-label="Filter projects">${filters.map(f=>`<button class="filter" type="button" data-filter="${escapeHTML(f)}" aria-pressed="false">${escapeHTML(f)}</button>`).join('')}</div><div id="work-results" style="display:contents"></div></section><section class="about" id="about"><div class="portrait-wrap"><div class="portrait"><img src="assets/c744e.png" alt="Artur Mironiuk outdoors" loading="lazy"></div></div><div class="about-content"><h2>Who am I?</h2><div class="tags"><span class="tag">Embracing averageness</span><span class="tag">Empath</span><span class="tag">Professional tone</span><span class="tag">Silly</span></div><div class="bio"><p>Hi! I'm a motion graphic designer, or, as I like to call it, an empathy designer! I love creating work that makes you feel something, and hopefully something positive.</p><p>I have 7 years of experience in this field and especially enjoy creating original illustrations, but I can handle almost anything you need (except complex 3D visuals).</p><p>I always encourage everyone to leave overthinking behind and stay open to unexpected design outcomes. I'm also a team player who always looks for a compromise.</p></div></div></section>${footer()}`;
const buttons=[...document.querySelectorAll('.filter')],results=document.querySelector('#work-results');
function update(filter){if(!filters.includes(filter))filter='All';buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));results.innerHTML=filter==='All'?section('Selected work',projects.slice(0,4),true)+section('Collections',projects.slice(4,7))+section('More work',projects.slice(7)):section(filter,filterOrders[filter].map(id=>byId[id]),true,true);}
const input=new URLSearchParams(location.search).get('filter')||'All';update(input);buttons.forEach(b=>b.addEventListener('click',()=>{update(b.dataset.filter);const url=new URL(location.href);if(b.dataset.filter==='All')url.searchParams.delete('filter');else url.searchParams.set('filter',b.dataset.filter);history.replaceState(null,'',url);}));
}
const mobileLayout=matchMedia('(max-width: 700px)');
const percent=(n,w)=>100*n/w;
const imageTag=(a,p)=>`<img src="${asset(a.file)}" alt="${escapeHTML(a.alt==='Project artwork'?p.title+' artwork':a.alt)}" loading="lazy" decoding="async">`;
function gallery(p,d){
  const u=n=>percent(n,d.width)+'cqw';
  return d.blocks.map(b=>{
    const gap='margin-top:'+u(b.gap);
    if(b.heading) return `<h2 class="gallery-heading" style="${gap};--heading-size:${u(b.font)};--heading-height:${u(b.h)}">${escapeHTML(b.heading)}</h2>`;
    return `<div class="fig-row" style="${gap};aspect-ratio:${d.width}/${b.h}">${b.media.map(a=>{
      const style=`left:${percent(a.x,d.width)}%;top:${percent(a.y,b.h)}%;width:${percent(a.w,d.width)}%;height:${percent(a.h,b.h)}%;border-radius:${a.radius||4}px;${cropStyle(a.crop)}`;
      const source=a.video&&videoSources[a.video];
      const contents=source?`<video controls playsinline preload="none" poster="${asset(a.file)}" aria-label="${escapeHTML(a.video)}"><source src="${escapeHTML(source)}" type="video/mp4"></video>`:imageTag(a,p)+(a.video?`<span class="video-still" title="Original video file not included in the Figma export">Video still</span>`:'');
      return `<div class="gallery-media fig-media ${a.crop?'crop':''}" style="${style}">${contents}</div>`;
    }).join('')}</div>`;
  }).join('')+`<div aria-hidden="true" style="height:${u(d.bottom)}"></div>`;
}
function project(p){
 document.title=p.title+' — Artur Mironiuk';
 const d=caseStudies[p.id][mobileLayout.matches?'mobile':'desktop'];
 const related=d.related.map(id=>byId[id]).filter(Boolean);
 const paragraphs=d.paras.flatMap(t=>t.split(/\n\s*\n/)).filter(Boolean);
 main.innerHTML=`<article><header class="project-hero"><a class="back" href="index.html#work" aria-label="Back to work">←</a><h1 style="--project-size:${d.titleSize}px">${escapeHTML(d.titleText)}</h1>${paragraphs.length?`<div class="project-info">${paragraphs.map(t=>`<p>${escapeHTML(t)}</p>`).join('')}</div>`:''}</header><div class="gallery"><div class="fig-gallery">${gallery(p,d)}</div></div></article><section class="related"><h2>More projects</h2><div class="grid">${related.map(q=>card(q)).join('')}</div><a class="button" href="index.html#work">← Back to main page</a></section>${footer(true)}`;
}
const active=byId[new URLSearchParams(location.search).get('project')];if(active){project(active);mobileLayout.addEventListener('change',()=>project(active));}else home();
const menu=document.querySelector('.menu-toggle'), nav=document.querySelector('#navigation');
function closeMenu(){menu.setAttribute('aria-expanded','false');nav.classList.remove('open')}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)});
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
if(location.hash){requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());}
