// Finds the addresses phones can use to reach this PC, most likely one first.

const VIRTUAL = /vethernet|wsl|hyper-v|docker|virtualbox|vmware|host-only|loopback|bluetooth/i;
const VPN = /vpn|tailscale|zerotier|wireguard|nordlynx|hamachi|\btun|\btap/i;

function rank(name, address) {
  let score = 0;
  if (address.startsWith('192.168.')) score += 0;
  else if (address.startsWith('10.')) score += 1;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) score += 2;
  else score += 3;
  // Virtual adapters commonly use 192.168.56.x or 172.x, so the name decides first.
  if (VIRTUAL.test(name)) score += 10;
  if (VPN.test(name)) score += 10;
  return score;
}

export function lanAddresses(interfaces) {
  const found = [];
  for (const [name, list] of Object.entries(interfaces)) {
    for (const { family, address, internal } of list ?? []) {
      if (internal || family !== 'IPv4' || address.startsWith('169.254.')) continue;
      found.push({ address, score: rank(name, address) });
    }
  }
  return found.sort((a, b) => a.score - b.score).map((f) => f.address);
}
