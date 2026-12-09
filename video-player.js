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
    <video playsinline preload="none" tabindex="-1" aria-label="${label}"></video>
    <img class="vp-poster" src="${escape(poster)}" alt="" loading="lazy" decoding="async">
    ${btn('vp-center','Play video','play')}
    <div class="vp-controls">
      <input class="vp-progress" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek video" disabled>
      <div class="vp-toolbar">
        ${btn('vp-toggle','Play video','play')}
        <span class="vp-time"><span class="vp-current">0:00</span><span class="vp-duration-group"> / <span class="vp-duration">0:00</span></span></span>
        <span class="vp-spacer"></span>
        ${btn('vp-mute','Mute video','volume')}
        <input class="vp-volume" type="range" min="0" max="1" step=".05" value="1" aria-label="Volume">
        ${btn('vp-fullscreen','Full screen','expand')}
      </div>
    </div>
    <p class="vp-status" role="status" hidden></p>
  </div>`;
}

let observer;
const activePlayers = new WeakMap();
let currentlyPlaying = null;
const motionPreference = matchMedia('(prefers-reduced-data: reduce)');
const loadMetadata = player => {
  const video = player.querySelector('video');
  if (video.hasAttribute('src')) return;
  video.preload = 'metadata';
  video.src = player.dataset.source;
  video.load();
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
  const state = {seeking:false, requested:false};
  activePlayers.set(player,state);
  // A poster remains visible through metadata preloading; it is removed only
  // once the visitor actually starts playback.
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
    if (!playing && currentlyPlaying === video) currentlyPlaying = null;
  };
  const syncVolume = () => {
    const silent = video.muted || video.volume === 0;
    setButton(mute,silent?'mute':'volume',silent?'Unmute video':'Mute video');
    volume.value = silent ? '0' : String(video.volume);
  };
  const clearStatus=()=>{ status.hidden=true; status.textContent=''; };
  const showStatus=message=>{status.hidden=false;status.textContent=message};
  function play() {
    clearStatus(); state.requested=true;
    player.classList.add('has-started');
    if (currentlyPlaying && currentlyPlaying !== video) currentlyPlaying.pause();
    currentlyPlaying=video;
    if (!video.hasAttribute('src')) loadMetadata(player);
    if (video.ended) video.currentTime=0;
    const promise=video.play();
    if (promise) promise.catch(()=>{if(video.paused){syncPlay();showStatus('Unable to play. Tap play to try again.')}});
  }
  function togglePlayback(){
    if (video.paused || video.ended) play();
    else video.pause();
  }
  center.addEventListener('click',togglePlayback);
  toggle.addEventListener('click',togglePlayback);
  video.addEventListener('click',togglePlayback);
  video.addEventListener('play',()=>{
    if(currentlyPlaying && currentlyPlaying !== video) currentlyPlaying.pause();
    currentlyPlaying=video;syncPlay();
  });
  video.addEventListener('playing',()=>{player.classList.add('is-ready');clearStatus();syncPlay();});
  video.addEventListener('loadeddata',()=>{if(state.requested)player.classList.add('is-ready');});
  video.addEventListener('pause',syncPlay);
  video.addEventListener('ended',syncPlay);
  for (const event of ['timeupdate','durationchange','loadedmetadata','seeked']) video.addEventListener(event,updateTime);
  video.addEventListener('volumechange',syncVolume);
  video.addEventListener('waiting',()=>{if(state.requested&&!video.paused)showStatus('Loading…');});
  video.addEventListener('canplay',clearStatus);
  video.addEventListener('error',()=>{if(state.requested)showStatus('Video unavailable. Tap play to retry.');if(currentlyPlaying===video)currentlyPlaying=null;video.removeAttribute('src');player.classList.remove('is-ready');syncPlay();});
  seek.addEventListener('input',()=>{
    if(!Number.isFinite(video.duration)||video.duration<=0)return;
    state.seeking=true;
    video.currentTime=Number(seek.value)/1000*video.duration;
    seek.style.setProperty('--played',(Number(seek.value)/10)+'%');
    current.textContent=formatTime(video.currentTime);
  });
  seek.addEventListener('change',()=>{state.seeking=false;updateTime();});
  seek.addEventListener('blur',()=>{state.seeking=false;updateTime();});
  mute.addEventListener('click',()=>{if(video.volume===0){video.volume=1;video.muted=false;}else video.muted=!video.muted;});
  volume.addEventListener('input',()=>{video.volume=Number(volume.value);video.muted=video.volume===0;});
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
  const fullscreenChange=()=>setButton(fullscreen,document.fullscreenElement===player||document.webkitFullscreenElement===player?'collapse':'expand',document.fullscreenElement===player||document.webkitFullscreenElement===player?'Exit full screen':'Full screen');
  player.addEventListener('fullscreenchange',fullscreenChange);
  player.addEventListener('webkitfullscreenchange',fullscreenChange);
  player.addEventListener('keydown',e=>{
    if(e.target.matches('button,input'))return;
    if(e.code==='Space'){e.preventDefault();togglePlayback();}
  });
  syncPlay();syncVolume();updateTime();
  if(observer)observer.observe(player);
}
export function initVideoPlayers(root=document) {
  if(observer) observer.disconnect();
  // Preload metadata only just before a player enters the viewport. For
  // data-saver connections, wait for the user to request playback.
  if('IntersectionObserver' in window && !navigator.connection?.saveData && !motionPreference.matches) {
    observer = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        loadMetadata(entry.target);observer.unobserve(entry.target);
      }
    },{rootMargin:'220px 0px'});
  } else observer=null;
  root.querySelectorAll('.video-player').forEach(setupPlayer);
}
