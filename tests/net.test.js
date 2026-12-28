import test from 'node:test';
import assert from 'node:assert/strict';
import { lanAddresses } from '../server/net.js';
const v4 = (address, internal = false) => [{ family: 'IPv4', address, internal }];

test('the real network comes before virtual adapters', () => {
  assert.deepEqual(lanAddresses({
    'vEthernet (WSL)': v4('172.28.0.1'),
    'VirtualBox Host-Only Network': v4('192.168.56.1'),
    'NordLynx VPN': v4('10.5.0.2'),
    'Loopback Pseudo-Interface 1': v4('127.0.0.1', true),
    'Bluetooth': v4('169.254.3.4'),
    'WLAN': v4('192.168.178.20'),
  }), ['192.168.178.20', '192.168.56.1', '10.5.0.2', '172.28.0.1']);
});

test('no network gives an empty list', () => {
  assert.deepEqual(lanAddresses({ lo: v4('127.0.0.1', true) }), []);
});
