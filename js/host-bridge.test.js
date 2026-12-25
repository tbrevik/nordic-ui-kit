import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRIDGE_CHANNEL,
  BRIDGE_VERSION,
  createHostBridgeController,
  initEmbeddedAppBridge,
  readInitialHostContext,
} from './host-bridge.js';

function createMockWindow({ topIsSelf = true, search = '' } = {}) {
  const listeners = new Map();
  const posted = [];
  const dataset = {};
  const win = {
    location: { search },
    document: { documentElement: { dataset } },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) fn(event);
    },
    postMessage(data, origin) {
      posted.push({ data, origin });
    },
    _posted: posted,
    _listeners: listeners,
  };
  win.self = win;
  win.top = topIsSelf ? win : { isTop: true };
  win.parent = topIsSelf ? win : null;
  return win;
}

test('readInitialHostContext parses valid theme, mode, lang, and embedded params', () => {
  const ctx = readInitialHostContext('?theme=dark&mode=kid&lang=nb&embedded=1');
  assert.deepEqual(ctx, {
    embedded: true,
    theme: 'dark',
    mode: 'kid',
    lang: 'nb',
  });

  const invalid = readInitialHostContext('?theme=neon&mode=alien');
  assert.deepEqual(invalid, {
    embedded: false,
    theme: undefined,
    mode: undefined,
    lang: undefined,
  });
});

test('initEmbeddedAppBridge is completely inert when running standalone', () => {
  const win = createMockWindow({ topIsSelf: true, search: '' });
  const bridge = initEmbeddedAppBridge({ window: win });
  assert.equal(bridge.isEmbedded, false);
  assert.equal(win._listeners.size, 0);
  assert.equal(win.document.documentElement.dataset.embedded, undefined);
  bridge.notifyActivity();
  bridge.destroy();
});

test('embedded client and host controller exchange activity, context, and before-close securely', () => {
  const hostWin = createMockWindow({ topIsSelf: true });
  const appWin = createMockWindow({ topIsSelf: false, search: '?embedded=1&theme=dark&lang=nb' });
  appWin.parent = hostWin;
  appWin.top = hostWin;

  const iframe = { contentWindow: appWin };
  let hostActivityCount = 0;
  let hostReadyCount = 0;
  const receivedContexts = [];
  const receivedCloses = [];

  const host = createHostBridgeController({
    window: hostWin,
    getIframe: () => iframe,
    expectedOrigin: 'https://app.example.com',
    onActivity: () => { hostActivityCount += 1; },
    onReady: () => { hostReadyCount += 1; },
  });

  // Wire mock postMessage delivery between host and embedded app
  hostWin.postMessage = (data) => {
    hostWin.dispatch('message', {
      origin: 'https://app.example.com',
      source: appWin,
      data,
    });
  };
  appWin.postMessage = (data) => {
    appWin.dispatch('message', {
      origin: 'https://host.example.com',
      source: hostWin,
      data,
    });
  };

  const client = initEmbeddedAppBridge({
    window: appWin,
    allowedHostOrigins: ['https://host.example.com'],
    activityThrottleMs: 5000,
    onContextChange: (ctx) => receivedContexts.push(ctx),
    onBeforeClose: (reason) => receivedCloses.push(reason),
  });

  assert.equal(client.isEmbedded, true);
  assert.equal(appWin.document.documentElement.dataset.embedded, 'true');
  assert.equal(hostReadyCount, 1);
  assert.equal(receivedContexts.length, 1);
  assert.equal(receivedContexts[0].theme, 'dark');

  // Activity heartbeat is throttled
  appWin.dispatch('pointerdown');
  appWin.dispatch('keydown');
  assert.equal(hostActivityCount, 1);

  // Untrusted origin is rejected by host
  hostWin.dispatch('message', {
    origin: 'https://evil.example.com',
    source: appWin,
    data: { channel: BRIDGE_CHANNEL, v: BRIDGE_VERSION, type: 'activity' },
  });
  assert.equal(hostActivityCount, 1);

  // Host pushes live context and before-close
  host.sendContext({ theme: 'light', mode: 'adult', lang: 'en' });
  assert.equal(receivedContexts.length, 2);
  assert.equal(receivedContexts[1].theme, 'light');
  assert.equal(receivedContexts[1].lang, 'en');

  host.sendBeforeClose('idle');
  assert.deepEqual(receivedCloses, ['idle']);

  client.destroy();
  host.destroy();
  assert.equal(appWin.document.documentElement.dataset.embedded, undefined);
});
