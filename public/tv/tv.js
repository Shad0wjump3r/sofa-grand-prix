// Shows the game on a TV. Written in plain, older JavaScript, because TV browsers are.
(function () {
  var video = document.getElementById('video');
  var note = document.getElementById('note');
  var go = document.getElementById('go');
  var ws = null; var pc = null; var loud = false; var early = [];

  function say(text) { note.textContent = text; }
  function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  function hangUp() { if (pc) pc.close(); pc = null; early = []; }

  function answer(sdp) {
    hangUp();
    var call = pc = new RTCPeerConnection();
    call.ontrack = function (e) {
      // Show every picture at once instead of collecting some first
      if ('jitterBufferTarget' in e.receiver) e.receiver.jitterBufferTarget = 0;
      if ('playoutDelayHint' in e.receiver) e.receiver.playoutDelayHint = 0;
      if (video.srcObject !== e.streams[0]) video.srcObject = e.streams[0];
      var p = video.play();
      if (p) p.catch(function () { video.muted = true; loud = false; go.hidden = false; video.play(); });
    };
    call.onicecandidate = function (e) { if (e.candidate) send({ t: 'rtc', ice: e.candidate }); };
    call.setRemoteDescription(sdp)
      .then(function () { var list = early; early = null; list.forEach(function (c) { call.addIceCandidate(c); }); return call.createAnswer(); })
      .then(function (a) { return call.setLocalDescription(a); })
      .then(function () { send({ t: 'rtc', sdp: call.localDescription }); send({ t: 'sound', on: loud }); })
      .catch(function (err) { say('This browser cannot show the game: ' + err.message); });
  }

  function connect() {
    ws = new WebSocket('ws://' + location.host + '/ws/tv');
    ws.onmessage = function (e) {
      var m = JSON.parse(e.data);
      if (m.t === 'host') { if (!m.on) { hangUp(); say('Waiting for the game on the PC…'); } }
      else if (m.t === 'full') say('Four TVs are watching already.');
      else if (m.t === 'again') ws.close();
      else if (m.t === 'rtc' && m.sdp) answer(m.sdp);
      else if (m.t === 'rtc' && m.ice && pc) { if (early) early.push(m.ice); else pc.addIceCandidate(m.ice); }
    };
    ws.onclose = function () { hangUp(); say('Connecting to the game…'); setTimeout(connect, 1500); };
  }

  video.addEventListener('playing', function () { say(''); if (!loud) { go.hidden = false; go.focus(); } });
  // Browsers allow sound and full screen only after a key press or tap.
  function start() {
    if (go.hidden) return;
    go.hidden = true; loud = true; video.muted = false;
    send({ t: 'sound', on: true });
    var root = document.documentElement; var full = root.requestFullscreen || root.webkitRequestFullscreen;
    if (full) { var p = full.call(root); if (p) p.catch(function () {}); }
  }
  document.addEventListener('click', start);
  document.addEventListener('keydown', function (e) { if (e.keyCode === 13 || e.keyCode === 32) { e.preventDefault(); start(); } });

  if (window.RTCPeerConnection && window.WebSocket) connect();
  else say('This TV’s browser cannot show the game. On the PC press Windows + K to send the picture to the TV instead.');
}());
