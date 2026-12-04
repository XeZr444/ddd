(() => {
  const id = name => document.getElementById('yt-' + name);
  const panel = id('panel'), launch = id('launch'), close = id('close');
  const play = id('play'), expand = id('expand'), volume = id('volume'), level = id('level'), status = id('status');
  const videoId = 'iq6WqZ_FMOM', key = 'arm-youtube-v1';
  let player, ready = false, failed = false, loading = false, timer;
  let state = {time:0, volume:35, open:true, playing:true};
  function bounded(raw, max) {
    const value = Number(raw);
    return Number.isFinite(value) ? Math.max(0,Math.min(max,value)) : 0;
  }
  try {Object.assign(state,JSON.parse(sessionStorage.getItem(key) || '{}'));} catch {}
  const incoming = new URLSearchParams(location.hash.slice(1));
  if (incoming.has('yt')) {
    state.time = bounded(incoming.get('yt'),86400);
    state.volume = bounded(incoming.get('vol') ?? 35,100);
    state.open = true;
    state.playing = incoming.get('play') === '1';
    try {history.replaceState(null,'',location.href.split('#')[0]);} catch {}
  }
  volume.value = bounded(state.volume,100);
  level.textContent = volume.value + '%';
  const playing = () => ready && !failed && [1,3].includes(player.getPlayerState());
  function save() {
    if (ready && !failed) {
      state.time = bounded(player.getCurrentTime(),86400);
      if (panel.hidden) state.playing = false;
    }
    state.open = !panel.hidden;
    state.volume = Number(volume.value);
    try {sessionStorage.setItem(key,JSON.stringify(state));} catch {}
  }
  window.youtubeDestination = href => {
    save();
    if (!state.open || failed) return href;
    return href.split('#')[0] + '#' + new URLSearchParams({yt:state.time,vol:state.volume,play:state.playing?'1':'0'});
  };
  function fail(message) {
    clearTimeout(timer);
    failed = true;
    status.textContent = message;
    play.disabled = true;
    volume.disabled = true;
  }
  function show(open) {
    panel.hidden = !open;
    launch.hidden = open;
    launch.setAttribute('aria-expanded',String(open));
  }
  function load() {
    if (loading) return;
    loading = true;
    if (!['http:', 'https:'].includes(location.protocol)) {
      id('video').hidden = true;
      fail('ให้เปิดเว็บผ่าน HTTP หรือ HTTPS เพื่อเล่น YouTube ในหน้านี้ ไม่ใช่เปิดไฟล์ HTML ตรง ๆ');
      return;
    }
    status.textContent = 'กำลังโหลดเครื่องเล่น…';
    window.onYouTubeIframeAPIReady = () => {
      if (failed) return;
      player = new YT.Player('yt-player',{
        videoId,
        width:'100%',height:'100%',
        playerVars:{origin:location.origin,playsinline:1,controls:1,fs:1,loop:1,playlist:videoId},
        events:{
          onReady(event) {
            clearTimeout(timer);
            if (failed) return;
            ready = true;
            event.target.getIframe().title = 'เครื่องเล่นวิดีโอ YouTube';
            event.target.setVolume(Number(volume.value));
            const cue = {videoId,startSeconds:bounded(state.time,86400)};
            if (state.playing && !panel.hidden) event.target.loadVideoById(cue);
            else event.target.cueVideoById(cue);
            play.disabled = false;
            expand.disabled = false;
            volume.disabled = false;
            status.textContent = '';
          },
          onStateChange(event) {
            if (failed) return;
            if (event.data === 1 && panel.hidden) {player.pauseVideo();return;}
            if (event.data === 1) status.textContent = '';
            if (event.data === 1) {state.playing = true;status.textContent = '';}
            if (event.data === 2) state.playing = false;
            play.textContent = [1,3].includes(event.data) ? 'พักเพลง' : 'เล่น';
            save();
          },
          onAutoplayBlocked() {status.textContent = 'แตะหน้าเว็บครั้งแรกเพื่อเปิดเสียง';play.textContent = 'เล่น';},
          onError(event) {
            fail([101,150].includes(event.data)
              ? 'เจ้าของวิดีโอไม่อนุญาตให้เล่นแบบฝังในเว็บ'
              : 'เล่นวิดีโอไม่ได้ในขณะนี้ (YouTube ' + event.data + ')');
          }
        }
      });
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => fail('เชื่อมต่อ YouTube ไม่ได้ ลองรีเฟรชหรือตรวจการเชื่อมต่อ');
    timer = setTimeout(() => fail('โหลดเครื่องเล่นไม่สำเร็จ ลองรีเฟรชหน้าเว็บ'),15000);
    document.head.append(script);
  }
  function size(big) {
    panel.classList.toggle('yt-expanded',big);
    expand.setAttribute('aria-pressed',String(big));
    expand.textContent = big ? 'ย่อวิดีโอ' : 'ขยาย';
  }
  launch.addEventListener('click',() => {show(true);load();close.focus();});
  close.addEventListener('click',() => {
    state.playing = false;
    if (ready && !failed) player.pauseVideo();
    show(false);
    size(false);
    save();
    launch.focus();
  });
  play.addEventListener('click',() => {
    if (!ready || failed) return;
    state.playing = !playing();
    if (!state.playing) player.pauseVideo();
    else {status.textContent = '';player.playVideo();}
    save();
  });
  expand.addEventListener('click',() => size(!panel.classList.contains('yt-expanded')));
  panel.addEventListener('keydown',event => {
    if (event.key === 'Escape' && panel.classList.contains('yt-expanded')) size(false);
  });
  volume.addEventListener('input',() => {
    level.textContent = volume.value + '%';
    if (ready && !failed) player.setVolume(Number(volume.value));
    save();
  });
  // Browsers that block audible autoplay can start from an ordinary page gesture.
  function retryFromGesture(event) {
    if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
    if (event.target.closest?.('.yt-widget')) return;
    if (ready && !failed && !panel.hidden && state.playing && !playing()) player.playVideo();
  }
  document.addEventListener('pointerup',retryFromGesture);
  document.addEventListener('keydown',retryFromGesture);
  window.addEventListener('pagehide',save);
  if (state.open) {show(true);load();}
})();
