/** Upstream loads a tracking pixel from umami.is here. This fork sends no telemetry. */
export async function GET() {
  return new Response('/* telemetry disabled */', {
    headers: {
      'content-type': 'text/javascript',
    },
  });
}
