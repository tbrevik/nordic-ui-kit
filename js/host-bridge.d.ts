export declare const BRIDGE_CHANNEL: 'nui:bridge';
export declare const BRIDGE_VERSION: 1;

export type HostTheme = 'light' | 'dark';
export type HostAudienceMode = 'adult' | 'kid';
export type HostCloseReason = 'idle' | 'manual' | 'lock';

export interface HostContext {
  embedded: boolean;
  theme?: HostTheme;
  mode?: HostAudienceMode;
  lang?: string;
}

export interface EmbeddedAppBridgeOptions {
  /** Optional allowlist of host origins permitted to send context/close messages. */
  allowedHostOrigins?: string[];
  /** Optional explicit host origin for outgoing postMessage calls. Defaults to verified host origin after handshake. */
  targetOrigin?: string;
  /** Minimum interval in ms between activity heartbeat messages. Defaults to 4000. */
  activityThrottleMs?: number;
  /** Called when the host shell pushes theme, audience mode, or language updates. */
  onContextChange?: (context: HostContext) => void;
  /** Called right before the host shell closes the embedded popup (idle timeout, lock, or manual close). */
  onBeforeClose?: (reason: HostCloseReason) => void;
  /** Optional window override for testing. */
  window?: Window;
}

export interface EmbeddedAppBridgeHandle {
  readonly isEmbedded: boolean;
  readonly initialContext: HostContext;
  /** Immediately sends an activity heartbeat to reset the host's idle timer. */
  notifyActivity: () => void;
  /** Requests the host shell to close the embedded popup and return home. */
  requestClose: () => void;
  /** Removes all listeners and resets `data-embedded`. */
  destroy: () => void;
}

export interface HostBridgeControllerOptions {
  /** Returns the currently mounted app iframe element. */
  getIframe: () => HTMLIFrameElement | null;
  /** Exact origin of the embedded app (e.g. `https://app.example.com`). */
  expectedOrigin: string;
  /** Invoked whenever the embedded app reports user interaction. */
  onActivity?: () => void;
  /** Invoked when the embedded app signals it supports the bridge. */
  onReady?: () => void;
  /** Invoked when the embedded app asks the host to close its frame. */
  onRequestClose?: () => void;
  /** Optional window override for testing. */
  window?: Window;
}

export interface HostBridgeController {
  sendContext: (context: { theme?: HostTheme; mode?: HostAudienceMode; lang?: string }) => void;
  sendBeforeClose: (reason?: HostCloseReason) => void;
  destroy: () => void;
}

export declare function isEmbeddedHost(win?: Window): boolean;
export declare function readInitialHostContext(search?: string): HostContext;
export declare function initEmbeddedAppBridge(options?: EmbeddedAppBridgeOptions): EmbeddedAppBridgeHandle;
export declare function createHostBridgeController(options: HostBridgeControllerOptions): HostBridgeController;
