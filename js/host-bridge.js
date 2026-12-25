/**
 * @tbrevik/nordic-ui-kit — Host / Embedded App Bridge (v0.2.0)
 *
 * Product-agnostic postMessage bridge connecting a host shell (popup/portal)
 * with an independent web application. Completely inert when the app runs
 * standalone in a top-level browser tab or installed PWA.
 */

export const BRIDGE_CHANNEL = 'nui:bridge';
export const BRIDGE_VERSION = 1;

const DEFAULT_ACTIVITY_THROTTLE_MS = 4000;
const ACTIVITY_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];

/**
 * Safely determines whether the current page is running inside an embedded host.
 */
export function isEmbeddedHost(win = typeof window !== 'undefined' ? window : undefined) {
  if (!win) return false;
  try {
    if (win.self !== win.top) return true;
  } catch {
    // Cross-origin frame access throws SecurityError — definitively embedded.
    return true;
  }
  try {
    const params = new URLSearchParams(win.location?.search || '');
    return params.get('embedded') === '1';
  } catch {
    return false;
  }
}

/**
 * Parses initial host context from URL query parameters (`?theme=&mode=&lang=&embedded=1`).
 */
export function readInitialHostContext(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search || '');
  const rawTheme = params.get('theme');
  const rawMode = params.get('mode');
  const rawLang = params.get('lang');

  return {
    embedded: params.get('embedded') === '1',
    theme: rawTheme === 'dark' || rawTheme === 'light' ? rawTheme : undefined,
    mode: rawMode === 'adult' || rawMode === 'kid' ? rawMode : undefined,
    lang: rawLang ? rawLang.trim().slice(0, 12) : undefined,
  };
}

function isBridgeMessage(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      data.channel === BRIDGE_CHANNEL &&
      data.v === BRIDGE_VERSION &&
      typeof data.type === 'string'
  );
}

/**
 * Client-side bridge for an independent web app.
 *
 * When running standalone (top-level tab / PWA), returns an inert handle and
 * attaches zero listeners, emits zero messages, and never mutates the DOM.
 */
export function initEmbeddedAppBridge(options = {}) {
  const win = options.window ?? (typeof window !== 'undefined' ? window : undefined);
  const embedded = isEmbeddedHost(win);
  const initialContext = embedded ? readInitialHostContext(win?.location?.search || '') : { embedded: false };

  if (!embedded || !win || !win.parent || win.parent === win) {
    return {
      isEmbedded: false,
      initialContext,
      notifyActivity: () => {},
      requestClose: () => {},
      destroy: () => {},
    };
  }

  const allowedOrigins = Array.isArray(options.allowedHostOrigins) && options.allowedHostOrigins.length > 0
    ? new Set(options.allowedHostOrigins)
    : null;

  const throttleMs = typeof options.activityThrottleMs === 'number' && options.activityThrottleMs > 0
    ? options.activityThrottleMs
    : DEFAULT_ACTIVITY_THROTTLE_MS;

  // Mark document for optional embedded CSS rules (e.g. hiding PWA install banners).
  const docEl = win.document?.documentElement;
  if (docEl) {
    docEl.dataset.embedded = 'true';
  }

  // Remember verified host origin once a valid context handshake arrives (or use explicit targetOrigin).
  let resolvedHostOrigin = typeof options.targetOrigin === 'string' && options.targetOrigin
    ? options.targetOrigin
    : '*';

  const postToHost = (payload) => {
    try {
      win.parent.postMessage(
        { channel: BRIDGE_CHANNEL, v: BRIDGE_VERSION, ...payload },
        resolvedHostOrigin
      );
    } catch {
      // Ignore cross-origin postMessage errors if parent detached.
    }
  };

  let lastActivityAt = 0;
  const notifyActivity = (force = false) => {
    const now = Date.now();
    if (!force && now - lastActivityAt < throttleMs) return;
    lastActivityAt = now;
    postToHost({ type: 'activity', ts: now });
  };

  const onUserActivity = () => notifyActivity(false);

  for (const ev of ACTIVITY_EVENTS) {
    win.addEventListener(ev, onUserActivity, { passive: true, capture: true });
  }

  const onMessage = (event) => {
    if (event.source !== win.parent) return;
    if (allowedOrigins && !allowedOrigins.has(event.origin)) return;
    if (!isBridgeMessage(event.data)) return;

    if (event.origin && event.origin !== 'null') {
      resolvedHostOrigin = event.origin;
    }

    const msg = event.data;
    if (msg.type === 'context' && typeof options.onContextChange === 'function') {
      const ctx = {
        embedded: true,
        theme: msg.theme === 'dark' || msg.theme === 'light' ? msg.theme : undefined,
        mode: msg.mode === 'adult' || msg.mode === 'kid' ? msg.mode : undefined,
        lang: typeof msg.lang === 'string' && msg.lang.trim() ? msg.lang.trim().slice(0, 12) : undefined,
      };
      options.onContextChange(ctx);
    } else if (msg.type === 'before-close' && typeof options.onBeforeClose === 'function') {
      const reason = msg.reason === 'idle' || msg.reason === 'lock' ? msg.reason : 'manual';
      options.onBeforeClose(reason);
    }
  };

  win.addEventListener('message', onMessage);

  // Notify host that the embedded app supports the bridge.
  postToHost({ type: 'ready' });

  // Deliver initial query-param context once on mount if present.
  if (
    typeof options.onContextChange === 'function' &&
    (initialContext.theme || initialContext.mode || initialContext.lang)
  ) {
    options.onContextChange({ ...initialContext, embedded: true });
  }

  const destroy = () => {
    for (const ev of ACTIVITY_EVENTS) {
      win.removeEventListener(ev, onUserActivity, { capture: true });
    }
    win.removeEventListener('message', onMessage);
    if (docEl && docEl.dataset.embedded === 'true') {
      delete docEl.dataset.embedded;
    }
  };

  return {
    isEmbedded: true,
    initialContext,
    notifyActivity: () => notifyActivity(true),
    requestClose: () => postToHost({ type: 'request-close' }),
    destroy,
  };
}

/**
 * Host-side controller for a shell / portal embedding apps inside an <iframe>.
 * Strictly verifies both `event.origin` and `event.source === iframe.contentWindow`.
 */
export function createHostBridgeController(options) {
  const win = options.window ?? (typeof window !== 'undefined' ? window : undefined);
  if (!win || !options.expectedOrigin) {
    return {
      sendContext: () => {},
      sendBeforeClose: () => {},
      destroy: () => {},
    };
  }

  const expectedOrigin = options.expectedOrigin;

  const postToApp = (payload) => {
    const iframe = options.getIframe?.();
    const target = iframe?.contentWindow;
    if (!target) return;
    try {
      target.postMessage(
        { channel: BRIDGE_CHANNEL, v: BRIDGE_VERSION, ...payload },
        expectedOrigin
      );
    } catch {
      // Ignore if iframe is unloaded or cross-origin navigated away.
    }
  };

  const onMessage = (event) => {
    if (event.origin !== expectedOrigin) return;
    const iframe = options.getIframe?.();
    if (!iframe?.contentWindow || event.source !== iframe.contentWindow) return;
    if (!isBridgeMessage(event.data)) return;

    const msg = event.data;
    if (msg.type === 'activity') {
      options.onActivity?.();
    } else if (msg.type === 'ready') {
      options.onReady?.();
    } else if (msg.type === 'request-close') {
      options.onRequestClose?.();
    }
  };

  win.addEventListener('message', onMessage);

  return {
    sendContext: (ctx) => {
      postToApp({
        type: 'context',
        theme: ctx.theme,
        mode: ctx.mode,
        lang: ctx.lang,
      });
    },
    sendBeforeClose: (reason = 'manual') => {
      postToApp({
        type: 'before-close',
        reason,
      });
    },
    destroy: () => {
      win.removeEventListener('message', onMessage);
    },
  };
}
