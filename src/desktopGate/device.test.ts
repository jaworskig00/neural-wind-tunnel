import { describe, expect, it } from 'vitest'

import { type DeviceSignals, isPhone, shareableUrl, shouldShowGate } from './device'

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const LINKEDIN_IOS = `${IPHONE_SAFARI} [LinkedInApp]/9.29.6`
const ANDROID_PHONE =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const ANDROID_TABLET =
  'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const IPAD_AS_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
const DESKTOP_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function device(overrides: Partial<DeviceSignals>): DeviceSignals {
  return {
    uaMobile: undefined,
    userAgent: DESKTOP_CHROME,
    coarsePointer: false,
    screenShortSide: 900,
    ...overrides,
  }
}

describe('isPhone', () => {
  it('catches phones by user agent, including in-app browsers', () => {
    expect(
      isPhone(device({ userAgent: IPHONE_SAFARI, coarsePointer: true, screenShortSide: 393 })),
    ).toBe(true)
    expect(
      isPhone(device({ userAgent: LINKEDIN_IOS, coarsePointer: true, screenShortSide: 393 })),
    ).toBe(true)
    expect(
      isPhone(device({ userAgent: ANDROID_PHONE, coarsePointer: true, screenShortSide: 412 })),
    ).toBe(true)
  })

  it('trusts the client hint only on a phone-sized screen', () => {
    expect(isPhone(device({ uaMobile: true, screenShortSide: 412 }))).toBe(true)
    expect(isPhone(device({ uaMobile: true, coarsePointer: true, screenShortSide: 800 }))).toBe(
      false,
    )
  })

  it('catches a phone asking for the desktop site by its small touch screen', () => {
    expect(
      isPhone(
        device({
          uaMobile: false,
          userAgent: DESKTOP_CHROME,
          coarsePointer: true,
          screenShortSide: 412,
        }),
      ),
    ).toBe(true)
  })

  it('lets tablets through', () => {
    expect(
      isPhone(device({ userAgent: IPAD_AS_MAC, coarsePointer: true, screenShortSide: 768 })),
    ).toBe(false)
    expect(
      isPhone(
        device({
          uaMobile: false,
          userAgent: ANDROID_TABLET,
          coarsePointer: true,
          screenShortSide: 800,
        }),
      ),
    ).toBe(false)
  })

  it('lets desktops through, however narrow the window', () => {
    expect(isPhone(device({ screenShortSide: 1080 }))).toBe(false)
    expect(isPhone(device({ screenShortSide: 500 }))).toBe(false)
  })
})

describe('shouldShowGate', () => {
  const phone = device({ userAgent: IPHONE_SAFARI, coarsePointer: true, screenShortSide: 393 })

  it('shows on a phone', () => {
    expect(shouldShowGate(phone, '', false)).toBe(true)
  })

  it('stays away once the visitor chose to continue', () => {
    expect(shouldShowGate(phone, '', true)).toBe(false)
  })

  it('honours ?desktop=1', () => {
    expect(shouldShowGate(phone, '?desktop=1', false)).toBe(false)
    expect(shouldShowGate(phone, '?desktop=0', false)).toBe(true)
  })
})

describe('shareableUrl', () => {
  it('keeps the app state and drops the bypass parameter', () => {
    expect(shareableUrl('https://example.com/app/?desktop=1&alpha=4#view')).toBe(
      'https://example.com/app/?alpha=4#view',
    )
  })
})
