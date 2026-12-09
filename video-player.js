// Self-contained, accessible video controls. No video or UI library required.
const icons = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14M15 5v14" stroke-width="3.2"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15 9a4 4 0 0 1 0 6m2.5-8a7 7 0 0 1 0 10"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="m16 9 5 6m0-6-5 6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  collapse: '<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>'
};
const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function btn(cls, label, icon) {
  return `<button type="button" class="${cls}" aria-label="${label}" title="${label}">${svg(icon)}</button>`;
}
const formatTime = value => {
  const total = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  const seconds = String(total % 60).padStart(2, '0');
  return `${Math.floor(total / 60)}:${seconds}`;
};
export function videoMarkup({source, poster, title}) {
  const label = escape(title.replace(/\.(mp4|mov)$/i,''));
  return `<div class="video-player" data-source="${escape(source)}" role="group" aria-label="Video: ${label}">
    <video muted playsinline webkit-playsinline preload="none" tabindex="-1" aria-label="${label}"></video>
    <img draggable="false" class="vp-poster" src="${escape(poster)}" alt="" loading="lazy" decoding="async">
    ${btn('vp-center','Play video','play')}
    <div class="vp-controls">
      <input class="vp-progress" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek video" disabled>
      <div class="vp-toolbar">
        ${btn('vp-toggle','Play video','play')}
        <span class="vp-time"><span class="vp-current">0:00</span><span class="vp-duration-group"> / <span class="vp-duration">0:00</span></span></span>
        <span class="vp-spacer"></span>
        ${btn('vp-mute','Unmute video','mute')}
        <input class="vp-volume" type="range" min="0" max="1" step=".05" value="0" aria-label="Volume">
        ${btn('vp-fullscreen','Full screen','expand')}
      </div>
    </div>
    <p class="vp-status" role="status" hidden></p>
  </div>`;
}

let preloadObserver, visibilityObserver;
const activePlayers = new Map();
const reducedData = matchMedia('(prefers-reduced-data: reduce)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const MAX_AUTOPLAY = 4;
const allowAutoplay = () => !navigator.connection?.saveData && !reducedData.matches && !reducedMotion.matches;
const isFullscreen = player => document.fullscreenElement === player || document.webkitFullscreenElement === player || player.querySelector('video').webkitDisplayingFullscreen;
function silenceOthers(video) {
  for (const other of activePlayers.values()) if (other.video !== video && !other.video.muted) other.video.muted = true;
}
function pausePreview(state) {
  state.video.autoplay = false;
  state.video.pause();
}
function reconcilePlayback() {
  const candidates = [];
  const fullscreenActive = [...activePlayers.keys()].some(isFullscreen);
  for (const [player,state] of activePlayers) {
    if (document.hidden || (fullscreenActive && !isFullscreen(player)) || (!state.visible && !isFullscreen(player))) {
      pausePreview(state);
      state.video.muted = true;
      state.manual = false;
      state.blocked = false;
      continue;
    }
    if (isFullscreen(player) || state.manual) continue;
    if (allowAutoplay() && !state.userPaused && state.visible) candidates.push(state);
    else pausePreview(state);
  }
  // Prefer existing playback, then the most visible clips. Limit decoding
  // work to four automatic previews even on long, dense project galleries.
  candidates.sort((a,b) => Number(a.video.paused)-Number(b.video.paused) || b.ratio-a.ratio);
  const automatic = new Set(candidates.slice(0,MAX_AUTOPLAY));
  for (const state of candidates) {
    if (automatic.has(state)) {
      if (state.video.paused && !state.pending && !state.blocked) state.play(false);
    } else pausePreview(state);
  }
}
document.addEventListener('visibilitychange',reconcilePlayback);
window.addEventListener('pageshow',reconcilePlayback);
for (const query of [reducedData,reducedMotion]) {
  if(query.addEventListener) query.addEventListener('change',reconcilePlayback);
  else query.addListener?.(reconcilePlayback);
}
navigator.connection?.addEventListener?.('change',reconcilePlayback);

const loadMetadata = player => {
  const video = player.querySelector('video');
  if (video.hasAttribute('src')) return;
  video.preload = 'metadata';
  video.src = player.dataset.source;
};
function setButton(button, icon, label) {
  button.innerHTML = svg(icon);
  button.setAttribute('aria-label', label);
  button.title = label;
}
function setupPlayer(player) {
  if (activePlayers.has(player)) return;
  const video = player.querySelector('video');
  const center = player.querySelector('.vp-center');
  const toggle = player.querySelector('.vp-toggle');
  const seek = player.querySelector('.vp-progress');
  const current = player.querySelector('.vp-current');
  const duration = player.querySelector('.vp-duration');
  const mute = player.querySelector('.vp-mute');
  const volume = player.querySelector('.vp-volume');
  const fullscreen = player.querySelector('.vp-fullscreen');
  const status = player.querySelector('.vp-status');
  const state = {video, seeking:false, requested:false, visible:false, ratio:0, manual:false, userPaused:false, blocked:false, pending:false};
  video.defaultMuted = true; video.muted = true; video.playsInline = true;
  activePlayers.set(player,state);
  // A poster remains visible through metadata preloading; it is removed only
  // once playback actually starts.
  const updateTime = () => {
    const length = video.duration;
    const valid = Number.isFinite(length) && length > 0;
    seek.disabled = !valid;
    current.textContent = formatTime(video.currentTime);
    duration.textContent = formatTime(length);
    if (!state.seeking) seek.value = valid ? Math.round(video.currentTime / length * 1000) : 0;
    seek.style.setProperty('--played', (Number(seek.value)/10)+'%');
    seek.setAttribute('aria-valuetext',`${formatTime(video.currentTime)} of ${formatTime(length)}`);
  };
  const syncPlay = () => {
    const playing = !video.paused && !video.ended;
    player.classList.toggle('is-playing', playing);
    if (state.requested) player.classList.add('has-started');
    for (const button of [center,toggle]) setButton(button,playing?'pause':'play',playing?'Pause video':'Play video');
  };
  const syncVolume = () => {
    const silent = video.muted || video.volume === 0;
    setButton(mute,silent?'mute':'volume',silent?'Unmute video':'Mute video');
    volume.value = silent ? '0' : String(video.volume);
  };
  const clearStatus=()=>{ status.hidden=true; status.textContent=''; };
  const showStatus=message=>{status.hidden=false;status.textContent=message};
  function play(manual = true) {
    clearStatus(); state.requested=true;
    if (manual) {
      state.manual = true; state.userPaused = false; state.blocked = false;
      video.autoplay = false;
      player.classList.remove('is-autoplaying');
      player.classList.add('is-interacting');
    } else {
      player.classList.remove('is-interacting');
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      // Use WebKit's native inline muted autoplay as well as play().
      video.autoplay = true;
      video.setAttribute('poster',player.querySelector('.vp-poster').src);
      player.classList.add('is-autoplaying');
    }
    video.loop = !manual;
    player.classList.add('has-started');
    if (!video.hasAttribute('src')) loadMetadata(player);
    video.preload='auto';
    if (video.ended) video.currentTime=0;
    state.pending = true;
    const promise=video.play();
    if (promise) promise.catch(error=>{
      if(video.paused){
        syncPlay();
        if (manual && state.manual) showStatus('Unable to play. Tap play to try again.');
        else if (state.visible && !state.userPaused && !document.hidden && error.name !== 'AbortError') {
          state.blocked = true;
          // Keep the native autoplay path available in case WebKit starts
          // when buffering completes; the poster and play control remain.
          player.classList.remove('is-autoplaying');
        }
      }
    }).finally(()=>{state.pending=false;});
    else state.pending=false;
  }
  state.play=play;
  function togglePlayback(){
    if (video.paused || video.ended) play();
    else {
      state.userPaused=true; state.manual=false; state.blocked=false; pausePreview(state);
      reconcilePlayback();
    }
  }
  center.addEventListener('click',togglePlayback);
  toggle.addEventListener('click',togglePlayback);
  video.addEventListener('click',togglePlayback);
  video.addEventListener('play',()=>{
    if (!state.manual && (state.userPaused || !state.visible || document.hidden || !allowAutoplay())) {pausePreview(state);return;}
    state.blocked=false;
    if(!video.muted && video.volume>0) silenceOthers(video);
    syncPlay();
  });
  video.addEventListener('playing',()=>{player.classList.add('is-ready');clearStatus();syncPlay();});
  // Keep the poster visible until video frames are actually playing, so
  // network buffering never shows a blank or half-loaded frame.
  video.addEventListener('loadeddata',()=>{});
  video.addEventListener('pause',syncPlay);
  video.addEventListener('ended',()=>{state.userPaused=true;state.manual=false;syncPlay();reconcilePlayback();});
  for (const event of ['timeupdate','durationchange','loadedmetadata','seeked']) video.addEventListener(event,updateTime);
  video.addEventListener('volumechange',()=>{if(!video.muted && video.volume>0) silenceOthers(video);syncVolume();});
  video.addEventListener('waiting',()=>{if(state.manual&&!video.paused)showStatus('Loading…');});
  video.addEventListener('canplay',()=>{clearStatus();if(state.visible&&!state.manual&&!state.blocked&&!state.userPaused&&video.paused&&!state.pending)reconcilePlayback();});
  video.addEventListener('error',()=>{if(state.manual)showStatus('Video unavailable. Tap play to retry.');state.blocked=true;video.removeAttribute('src');player.classList.remove('is-ready');syncPlay();});
  seek.addEventListener('input',()=>{
    if(!Number.isFinite(video.duration)||video.duration<=0)return;
    state.seeking=true;
    video.currentTime=Number(seek.value)/1000*video.duration;
    seek.style.setProperty('--played',(Number(seek.value)/10)+'%');
    current.textContent=formatTime(video.currentTime);
  });
  seek.addEventListener('change',()=>{state.seeking=false;updateTime();});
  seek.addEventListener('blur',()=>{state.seeking=false;updateTime();});
  mute.addEventListener('click',()=>{if(video.volume===0){video.volume=1;video.muted=false;}else video.muted=!video.muted;if(!video.muted){video.autoplay=false;silenceOthers(video);state.manual=true;}});
  volume.addEventListener('input',()=>{video.volume=Number(volume.value);video.muted=video.volume===0;if(!video.muted){video.autoplay=false;silenceOthers(video);state.manual=true;}});
  const fullSupported = Boolean(player.requestFullscreen || player.webkitRequestFullscreen || video.webkitEnterFullscreen);
  fullscreen.hidden = !fullSupported;
  fullscreen.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement){await document.exitFullscreen();return;}
      if(document.webkitFullscreenElement){document.webkitExitFullscreen();return;}
      if(player.requestFullscreen){await player.requestFullscreen();return;}
      if(player.webkitRequestFullscreen){player.webkitRequestFullscreen();return;}
      // iOS uses the native full-screen media interface.
      if(video.webkitEnterFullscreen){if(video.readyState===0){play();video.addEventListener('loadedmetadata',()=>{try{video.webkitEnterFullscreen();}catch{}},{once:true});}else video.webkitEnterFullscreen();}
    } catch { if(video.webkitEnterFullscreen){try{video.webkitEnterFullscreen();}catch{}} }
  });
  const fullscreenChange=()=>{setButton(fullscreen,isFullscreen(player)?'collapse':'expand',isFullscreen(player)?'Exit full screen':'Full screen');reconcilePlayback();};
  player.addEventListener('fullscreenchange',fullscreenChange);
  player.addEventListener('webkitfullscreenchange',fullscreenChange);
  player.addEventListener('keydown',e=>{
    if(e.target.matches('button,input'))return;
    if(e.code==='Space'){e.preventDefault();togglePlayback();}
  });
  syncPlay();syncVolume();updateTime();
  if(preloadObserver)preloadObserver.observe(player);
  if(visibilityObserver)visibilityObserver.observe(player);
}
export function initVideoPlayers(root=document) {
  preloadObserver?.disconnect();
  visibilityObserver?.disconnect();
  for (const state of activePlayers.values()) pausePreview(state);
  activePlayers.clear();
  if ('IntersectionObserver' in window) {
    preloadObserver = new IntersectionObserver(entries=>{
      for(const entry of entries) {
        if (!entry.isIntersecting) continue;
        // Preload only visible clips. Nearby posters remain cheap until the
        // user scrolls to the video, avoiding many simultaneous MP4 requests.
        if (!navigator.connection?.saveData && !reducedData.matches && !reducedMotion.matches) loadMetadata(entry.target);
        preloadObserver.unobserve(entry.target);
      }
    },{rootMargin:'0px'});
    visibilityObserver = new IntersectionObserver(entries=>{
      for(const entry of entries) {
        const state = activePlayers.get(entry.target);
        if (!state) continue;
        state.ratio = entry.intersectionRatio;
        // A little hysteresis prevents repeated play/pause at the viewport edge.
        state.visible = entry.isIntersecting && state.ratio >= (state.visible ? .15 : .30);
      }
      reconcilePlayback();
    },{threshold:[0,.15,.30,.50,.75,1]});
  }
  root.querySelectorAll('.video-player').forEach(setupPlayer);
}
