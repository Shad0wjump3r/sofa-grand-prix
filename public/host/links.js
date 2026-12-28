// The game's end of the direct links to the phones (see pad/link.js).
const clampSteer = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

// answer(id, m): to the phone over the normal connection; input(m): like one from
// the server; alive(ids): phones heard here in the last half second.
export function createLinks({ answer, input, alive, log }) {
  const links = new Map(); // id -> { pc, channel, early, at }

  function drop(id) {
    links.get(id)?.pc.close();
    links.delete(id);
  }
  async function receive({ id, sdp, ice }) {
    if (sdp) {
      drop(id);
      const pc = new RTCPeerConnection();
      const link = { pc, channel: null, early: [], at: 0 };
      links.set(id, link);
      pc.onicecandidate = (e) => { if (e.candidate) answer(id, { t: 'rtc', ice: e.candidate.toJSON() }); };
      pc.ondatachannel = (e) => {
        link.channel = e.channel;
        e.channel.onopen = () => log(id, 'direct link open');
        e.channel.onclose = () => { if (links.get(id) === link) log(id, 'direct link closed'); };
        e.channel.onmessage = (msg) => {
          let m;
          try { m = JSON.parse(msg.data); } catch { return; }
          if (!m || links.get(id) !== link) return;
          link.at = performance.now();
          input({ t: 'i', id, s: clampSteer(m.s), g: m.g ? 1 : 0, b: m.b ? 1 : 0, d: m.d ? 1 : 0, u: Number(m.u) || 0, n: Number(m.n) || 0 });
        };
      };
      await pc.setRemoteDescription(sdp);
      const list = link.early; link.early = null;
      for (const i of list) await pc.addIceCandidate(i);
      await pc.setLocalDescription();
      answer(id, { t: 'rtc', sdp: pc.localDescription.toJSON() });
    } else if (ice) {
      const link = links.get(id);
      if (link?.early) link.early.push(ice);
      else await link?.pc.addIceCandidate(ice);
    }
  }
  setInterval(() => {
    const now = performance.now(); const heard = [];
    for (const [id, l] of links) {
      if (l.channel?.readyState === 'open' && l.channel.bufferedAmount < 1000) l.channel.send('1');
      if (now - l.at < 500) heard.push(id);
    }
    if (heard.length) alive(heard);
  }, 500);
  return { receive, drop, open: (id) => links.get(id)?.channel?.readyState === 'open' };
}
