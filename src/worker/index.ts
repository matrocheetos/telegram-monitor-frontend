const SECURITY_RESPONSE_HEADERS = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
} as const

function jsonErrorResponse(status: number, code: string, message: string): Response {
  return new Response(
    JSON.stringify({
      error: {
        code,
        message,
      },
    }),
    {
      status,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        ...SECURITY_RESPONSE_HEADERS,
      },
    },
  )
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const schemeSep = request.url.indexOf('://')
    const rawPathStart = schemeSep >= 0 ? request.url.indexOf('/', schemeSep + 3) : -1
    const rawPath = rawPathStart >= 0 ? request.url.slice(rawPathStart).split(/[?#]/, 1)[0] : ''
    if (rawPath.startsWith('/api/')) {
      let decodedRawPath: string
      try {
        decodedRawPath = decodeURIComponent(rawPath)
      } catch {
        return jsonErrorResponse(400, 'INVALID_PATH', 'Invalid API request path')
      }
      if (decodedRawPath.split('/').includes('..')) {
        return jsonErrorResponse(400, 'INVALID_PATH', 'Invalid API request path')
      }
    }

    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/')) {
      const backendOrigin = (env.BACKEND_ORIGIN || 'http://localhost:8080').replace(/\/+$/, '')
      const backendUrl = new URL(backendOrigin)
      const targetUrl = new URL(url.pathname + url.search, backendUrl)

      if (targetUrl.origin !== backendUrl.origin || !targetUrl.pathname.startsWith('/api/')) {
        return jsonErrorResponse(400, 'INVALID_PATH', 'Invalid API request path')
      }

      const forwardHeaders = new Headers(request.headers)
      forwardHeaders.delete('x-forwarded-for')
      forwardHeaders.delete('x-real-ip')
      forwardHeaders.delete('x-forwarded-host')
      forwardHeaders.delete('x-forwarded-proto')
      forwardHeaders.set('host', targetUrl.host)

      const clientIp = request.headers.get('cf-connecting-ip')
      if (clientIp) {
        forwardHeaders.set('x-forwarded-for', clientIp)
      }
      forwardHeaders.set('x-forwarded-proto', url.protocol.replace(':', ''))

      const hasBody =
        request.method !== 'GET' &&
        request.method !== 'HEAD' &&
        request.body !== null

      try {
        const backendResponse = await fetch(targetUrl.toString(), {
          method: request.method,
          headers: forwardHeaders,
          body: hasBody ? request.body : undefined,
          redirect: 'manual',
        })

        const responseHeaders = new Headers(backendResponse.headers)
        if (typeof backendResponse.headers.getSetCookie === 'function') {
          const cookies = backendResponse.headers.getSetCookie()
          if (cookies.length > 0) {
            responseHeaders.delete('set-cookie')
            for (const cookie of cookies) {
              responseHeaders.append('set-cookie', cookie)
            }
          }
        }

        return new Response(backendResponse.body, {
          status: backendResponse.status,
          statusText: backendResponse.statusText,
          headers: responseHeaders,
        })
      } catch (error) {
        console.error(
          JSON.stringify({
            level: 'error',
            message: 'Backend proxy request failed',
            error: error instanceof Error ? error.message : String(error),
            targetPath: targetUrl.pathname,
            method: request.method,
          }),
        )

        return jsonErrorResponse(502, 'BAD_GATEWAY', 'Backend service unreachable')
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }

    return new Response('Not found', {
      status: 404,
      headers: {
        ...SECURITY_RESPONSE_HEADERS,
      },
    })
  },
} satisfies ExportedHandler<Env>
