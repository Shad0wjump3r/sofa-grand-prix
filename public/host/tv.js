// Sends the picture and sound of the game to pages that show it on a TV.
// The game draws 480 lines, so 720 lose nothing, and encoding stays quick.
const SIZE = { width: { max: 1280 }, height: { max: 720 } };
const BITRATE = 14_000; // kbit/s at most
// Browsers begin with a blurry, slow picture and improve it over many seconds.
// On a home network they can begin high.
const beginHigh = (sdp) => sdp.replace(/^(a=fmtp:\d+ .*(?:profile-level-id|packetization-mode).*)$/gm, `$1;x-google-start-bitrate=8000;x-google-max-bitrate=${BITRATE}`);

export function createTv({ send, sound, changed }) {
  const tvs = new Map(); // id -> { pc, sound }
  let picture = null; // MediaStreamTrack while someone watches
  let asking = false;

  const say = (id, m) => send({ t: 'totv', id, m });
  // Only one of them should be heard, or the PC and the TV echo.
  const speakers = () => sound.speakers(![...tvs.values()].some((tv) => tv.sound));

  function preferHardware(pc) {
    const all = RTCRtpSender.getCapabilities('video')?.codecs ?? [];
    const h264 = all.filter((c) => c.mimeType === 'video/H264'); // every TV decodes it in hardware
    const line = pc.getTransceivers().find((t) => t.sender.track?.kind === 'video');
    if (h264.length) line.setCodecPreferences([...h264, ...all.filter((c) => !h264.includes(c))]);
    return line.sender;
  }

  async function call(id) {
    const tv = tvs.get(id);
    if (!tv || tv.pc || !picture) return;
    const pc = tv.pc = new RTCPeerConnection();
    pc.onicecandidate = (e) => { if (e.candidate) say(id, { t: 'rtc', ice: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') say(id, { t: 'again' }); };
    const stream = new MediaStream([picture]);
    pc.addTrack(picture, stream);
    for (const track of sound.stream().getAudioTracks()) pc.addTrack(track, stream);
    const sender = preferHardware(pc);
    await pc.setLocalDescription();
    say(id, { t: 'rtc', sdp: pc.localDescription.toJSON() });
    const p = sender.getParameters();
    p.degradationPreference = 'maintain-framerate';
    for (const e of p.encodings) { e.maxBitrate = BITRATE * 1000; e.maxFramerate = 60; }
    await sender.setParameters(p);
  }

  function drop(id) {
    tvs.get(id)?.pc?.close();
    tvs.delete(id);
    speakers();
    if (!tvs.size) { picture?.stop(); picture = null; }
    changed(tvs.size);
  }

  return {
    get count() { return tvs.size; },
    async receive(m) {
      if (m.t === 'tv') {
        if (!m.on) return drop(m.id);
        tvs.get(m.id)?.pc?.close();
        tvs.set(m.id, { pc: null, sound: false });
        changed(tvs.size);
        return call(m.id);
      }
      const tv = tvs.get(m.id);
      const { t, sdp, ice, on } = m.m;
      if (!tv) return;
      if (t === 'sound') { tv.sound = !!on; speakers(); }
      if (t !== 'rtc' || !tv.pc) return;
      if (sdp) await tv.pc.setRemoteDescription({ type: sdp.type, sdp: beginHigh(sdp.sdp) });
      if (ice) await tv.pc.addIceCandidate(ice);
    },
    // Called by the desktop app, because only a user action may start a recording.
    async capture() {
      if (!picture && !asking) {
        asking = true;
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, ...SIZE }, audio: false });
          [picture] = stream.getVideoTracks();
          picture.contentHint = 'motion';
          picture.onended = () => { picture = null; };
        } finally { asking = false; }
      }
      if (!tvs.size) { picture?.stop(); picture = null; return; }
      await Promise.all([...tvs.keys()].map(call));
    },
  };
}
