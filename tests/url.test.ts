import { describe, it, expect } from 'vitest'
import { safeExternalUrl } from '../src/lib/url'

describe('safeExternalUrl', () => {
  it('allows valid http and https URLs', () => {
    expect(safeExternalUrl('https://example.com/deal?id=1')).toBe('https://example.com/deal?id=1')
    expect(safeExternalUrl('http://example.com/item')).toBe('http://example.com/item')
    expect(safeExternalUrl('  https://amzn.to/abc  ')).toBe('https://amzn.to/abc')
  })

  it('rejects unsafe schemes and invalid inputs', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(safeExternalUrl('vbscript:msgbox(1)')).toBeNull()
    expect(safeExternalUrl('/relative/path')).toBeNull()
    expect(safeExternalUrl('')).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
    expect(safeExternalUrl(undefined)).toBeNull()
  })
})
