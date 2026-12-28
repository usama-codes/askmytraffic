import { UmamiClient } from '@umami/api-client';
import { silentLogger, type ToolContext } from '@umami/mcp';
import { getBearerToken } from '@/lib/auth';
import { SHARE_CONTEXT_HEADER, SHARE_TOKEN_HEADER } from '@/lib/constants';
import { getBaseUrl } from '@/lib/get-base-url';
import { createInProcessFetch } from '@/lib/mcp/dispatch';

/** Tools run as the signed-in user, or as the visitor of a share link, through the same route handlers and permission checks. */
export function createAskContext(request: Request): ToolContext {
  const baseUrl = getBaseUrl(request.headers).toString().replace(/\/+$/, '');

  const headers = Object.fromEntries(
    [SHARE_TOKEN_HEADER, SHARE_CONTEXT_HEADER]
      .map(name => [name, request.headers.get(name)])
      .filter(([, value]) => value),
  );

  return {
    // The two packages resolve their own copy of the client type.
    client: new UmamiClient({
      baseUrl: `${baseUrl}/api`,
      token: getBearerToken(request),
      headers,
      fetch: createInProcessFetch(),
    }) as unknown as ToolContext['client'],
    logger: silentLogger,
  };
}
