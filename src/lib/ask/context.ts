import { UmamiClient } from '@umami/api-client';
import { silentLogger, type ToolContext } from '@umami/mcp';
import { getBearerToken } from '@/lib/auth';
import { getBaseUrl } from '@/lib/get-base-url';
import { createInProcessFetch } from '@/lib/mcp/dispatch';

/** Tools run as the signed-in user, through the same route handlers and permission checks. */
export function createAskContext(request: Request): ToolContext {
  const baseUrl = getBaseUrl(request.headers).toString().replace(/\/+$/, '');

  return {
    // The two packages resolve their own copy of the client type.
    client: new UmamiClient({
      baseUrl: `${baseUrl}/api`,
      token: getBearerToken(request),
      fetch: createInProcessFetch(),
    }) as unknown as ToolContext['client'],
    logger: silentLogger,
  };
}
