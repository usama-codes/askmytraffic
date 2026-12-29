import { isAiEnabled } from '@/lib/ask/provider';
import { isRelationalOnly } from '@/lib/db';
import { isHosted } from '@/lib/hosted';

export type Config = {
  aiEnabled: boolean;
  cloudMode: boolean;
  demo: boolean;
  faviconUrl?: string;
  hosted: boolean;
  linksUrl?: string;
  pixelsUrl?: string;
  privateMode: boolean;
  sessionDeletionEnabled: boolean;
  telemetryDisabled: boolean;
  trackerScriptName?: string;
  updatesDisabled: boolean;
};

/**
 * Server-side only. Reads runtime environment values that the client needs.
 * Must be called at request time (not build time) so Docker/runtime env is honored.
 */
export function getConfig(): Config {
  return {
    aiEnabled: isAiEnabled(),
    cloudMode: !!process.env.CLOUD_MODE,
    demo: !!process.env.DEMO_MODE,
    faviconUrl: process.env.FAVICON_URL,
    hosted: isHosted(),
    linksUrl: process.env.LINKS_URL,
    pixelsUrl: process.env.PIXELS_URL,
    privateMode: !!process.env.PRIVATE_MODE,
    sessionDeletionEnabled: isRelationalOnly(),
    // This fork never reports to umami.is, and upstream releases are not releases of this app.
    telemetryDisabled: true,
    trackerScriptName: process.env.TRACKER_SCRIPT_NAME,
    updatesDisabled: true,
  };
}
