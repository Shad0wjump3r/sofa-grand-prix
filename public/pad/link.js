// A second, direct way to the game for steering. The normal connection delivers
// everything in order, so one lost packet holds up all that follow; here a lost
// one is skipped. Works beside the normal connection, never instead of it.
const RETRY = 8000;

export function createLink({ say, heard }) {
  let pc = null; let channel = null; let early = null; let timer = 0;

  function stop() {
    clearTimeout(timer);
    pc?.close();
    pc = channel = early = null;
  }
  async function start() {
    stop();
    if (!window.RTCPeerConnection) return;
    const mine = pc = new RTCPeerConnection();
    early = [];
    const c = mine.createDataChannel('input', { ordered: false, maxRetransmits: 0 });
    const again = () => { if (pc === mine) { channel = null; clearTimeout(timer); timer = setTimeout(start, RETRY); } };
    c.onopen = () => { if (pc === mine) { channel = c; clearTimeout(timer); } };
    c.onclose = again;
    c.onmessage = heard;
    mine.onicecandidate = (e) => { if (e.candidate) say({ t: 'rtc', ice: e.candidate.toJSON() }); };
    mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') again(); };
    again(); // unless it opens in time
    await mine.setLocalDescription();
    say({ t: 'rtc', sdp: mine.localDescription.toJSON() });
  }
  return {
    start: () => start().catch(() => {}),
    stop,
    async receive({ sdp, ice }) {
      const mine = pc;
      if (!mine) return;
      try {
        if (sdp) {
          await mine.setRemoteDescription(sdp);
          const list = early ?? []; early = null;
          for (const i of list) await mine.addIceCandidate(i);
        } else if (early) early.push(ice);
        else if (ice) await mine.addIceCandidate(ice);
      } catch { /* the normal connection carries on */ }
    },
    // Old input is worthless, so nothing may pile up.
    send(m) { if (channel?.readyState === 'open' && channel.bufferedAmount < 1000) channel.send(JSON.stringify(m)); },
    get open() { return channel?.readyState === 'open'; },
  };
}
