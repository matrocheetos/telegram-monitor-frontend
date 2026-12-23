import { describe, it, expect, vi, beforeEach } from 'vitest'
import worker from '../src/worker'

describe('Worker API Proxy', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('forwards /api/* requests to BACKEND_ORIGIN preserving method, headers and query params', async () => {
    const mockResponse = new Response(JSON.stringify({ authenticated: true }), {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'set-cookie': 'session=abc; Path=/; HttpOnly',
      },
    })

    const fetchMock = vi.fn().mockResolvedValue(mockResponse)
    vi.stubGlobal('fetch', fetchMock)

    const env = {
      BACKEND_ORIGIN: 'http://localhost:8080',
      ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    } as Env

    const request = new Request('https://frontend.example.com/api/v1/auth/session?foo=bar', {
      method: 'POST',
      headers: {
        cookie: 'session=123',
        'x-csrf-token': 'csrf-xyz',
        'accept-language': 'pt-BR',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ test: 123 }),
    })

    const response = await worker.fetch(request, env)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [targetUrl, options] = fetchMock.mock.calls[0]

    expect(targetUrl).toBe('http://localhost:8080/api/v1/auth/session?foo=bar')
    expect(options.method).toBe('POST')
    expect(options.headers.get('cookie')).toBe('session=123')
    expect(options.headers.get('x-csrf-token')).toBe('csrf-xyz')
    expect(options.headers.get('accept-language')).toBe('pt-BR')
    expect(options.headers.get('content-type')).toBe('application/json')
    expect(options.headers.get('host')).toBe('localhost:8080')
    expect(options.headers.get('x-forwarded-proto')).toBe('https')

    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toBe('session=abc; Path=/; HttpOnly')
    const body = await response.json()
    expect(body).toEqual({ authenticated: true })
  })

  it('strips untrusted forwarding headers and sets x-forwarded-for only from cf-connecting-ip', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const env = {
      BACKEND_ORIGIN: 'http://localhost:8080',
      ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    } as Env

    const spoofedReq = new Request('https://frontend.example.com/api/v1/health', {
      headers: {
        'x-forwarded-for': '1.2.3.4',
        'x-real-ip': '5.6.7.8',
        'x-forwarded-host': 'evil.example.com',
        'x-forwarded-proto': 'http',
      },
    })
    await worker.fetch(spoofedReq, env)
    const [, firstOptions] = fetchMock.mock.calls[0]
    expect(firstOptions.headers.get('x-forwarded-for')).toBeNull()
    expect(firstOptions.headers.get('x-real-ip')).toBeNull()
    expect(firstOptions.headers.get('x-forwarded-host')).toBeNull()
    expect(firstOptions.headers.get('x-forwarded-proto')).toBe('https')

    const trustedReq = new Request('https://frontend.example.com/api/v1/health', {
      headers: {
        'cf-connecting-ip': '203.0.113.10',
        'x-forwarded-for': '1.2.3.4',
      },
    })
    await worker.fetch(trustedReq, env)
    const [, secondOptions] = fetchMock.mock.calls[1]
    expect(secondOptions.headers.get('x-forwarded-for')).toBe('203.0.113.10')
  })

  it('rejects encoded path traversal and malformed encoding under /api/ with 400 and security headers', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const env = {
      BACKEND_ORIGIN: 'http://localhost:8080',
      ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    } as Env

    const encodedTraversal = {
      url: 'https://frontend.example.com/api/%2e%2e/swagger/index.html',
      method: 'GET',
      headers: new Headers(),
      body: null,
    } as unknown as Request
    const response = await worker.fetch(encodedTraversal, env)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(response.status).toBe(400)
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const data = await response.json()
    expect(data).toEqual({
      error: {
        code: 'INVALID_PATH',
        message: 'Invalid API request path',
      },
    })

    const malformedEncoding = {
      url: 'https://frontend.example.com/api/%E0%A4%A',
      method: 'GET',
      headers: new Headers(),
      body: null,
    } as unknown as Request
    const malformedResp = await worker.fetch(malformedEncoding, env)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(malformedResp.status).toBe(400)
    expect(malformedResp.headers.get('x-content-type-options')).toBe('nosniff')
    expect(malformedResp.headers.get('cache-control')).toBe('no-store')
  })

  it('returns 502 with structured error envelope and security headers when backend is unreachable', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Connection refused'))
    vi.stubGlobal('fetch', fetchMock)
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const env = {
      BACKEND_ORIGIN: 'http://localhost:8080',
      ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    } as Env

    const request = new Request('https://frontend.example.com/api/v1/status?secret=123', {
      method: 'GET',
    })

    const response = await worker.fetch(request, env)

    expect(response.status).toBe(502)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const loggedPayload = JSON.parse(String(consoleErrorSpy.mock.calls[0]?.[0]))
    expect(loggedPayload.targetPath).toBe('/api/v1/status')
    expect(loggedPayload.targetUrl).toBeUndefined()
    const data = await response.json()
    expect(data).toEqual({
      error: {
        code: 'BAD_GATEWAY',
        message: 'Backend service unreachable',
      },
    })
  })

  it('delegates non-API requests to env.ASSETS', async () => {
    const assetsMock = {
      fetch: vi.fn().mockResolvedValue(new Response('HTML content', { status: 200 })),
    }

    const env = {
      BACKEND_ORIGIN: 'http://localhost:8080',
      ASSETS: assetsMock as unknown as Fetcher,
    } as Env

    const request = new Request('https://frontend.example.com/dashboard', {
      method: 'GET',
    })

    const response = await worker.fetch(request, env)

    expect(assetsMock.fetch).toHaveBeenCalledWith(request)
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text).toBe('HTML content')
  })
})
