/**
 * Who gets the "built for a bigger screen" notice instead of the app.
 *
 * Phones only. Tablets pass: the layout holds at 768 px, and an iPad reports itself as a Mac, so
 * any user-agent rule aimed at it would also catch laptops. The decision is made from the device,
 * not the window, so a narrow desktop window never sees the notice.
 */

export interface DeviceSignals {
  /** `navigator.userAgentData.mobile`; Chromium only, undefined elsewhere. */
  readonly uaMobile: boolean | undefined
  readonly userAgent: string
  /** `(pointer: coarse)`: the primary input is a finger. */
  readonly coarsePointer: boolean
  /** Shorter side of the physical screen in CSS pixels, independent of orientation. */
  readonly screenShortSide: number
}

/** Below this a touch screen is a phone. The smallest tablets in use start at 744 CSS px. */
const PHONE_MAX_SHORT_SIDE = 600

const PHONE_USER_AGENT = /iPhone|iPod|Android.+Mobile|Windows Phone|webOS|BlackBerry/i

/**
 * The client hint alone is not enough: some Android tablet browsers report `mobile: true`, so it
 * only counts together with a phone-sized screen, like a coarse pointer does.
 */
export function isPhone(signals: DeviceSignals): boolean {
  if (PHONE_USER_AGENT.test(signals.userAgent)) return true
  const touchOrMobile = signals.coarsePointer || signals.uaMobile === true
  return touchOrMobile && signals.screenShortSide < PHONE_MAX_SHORT_SIDE
}

/** Query parameter that skips the notice, for links shared to a phone on purpose and for tests. */
export const BYPASS_PARAM = 'desktop'
const BYPASS_STORAGE_KEY = 'desktop-gate:continue'

export function shouldShowGate(signals: DeviceSignals, search: string, bypassed: boolean): boolean {
  if (bypassed) return false
  if (new URLSearchParams(search).get(BYPASS_PARAM) === '1') return false
  return isPhone(signals)
}

interface NavigatorWithUAData extends Navigator {
  readonly userAgentData?: { readonly mobile: boolean }
}

export function readDeviceSignals(): DeviceSignals {
  const nav = navigator as NavigatorWithUAData
  return {
    uaMobile: nav.userAgentData?.mobile,
    userAgent: nav.userAgent,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    screenShortSide: Math.min(window.screen.width, window.screen.height),
  }
}

/** Storage can throw in private modes and sandboxed in-app browsers; the notice must not. */
export function readBypass(): boolean {
  try {
    return window.sessionStorage.getItem(BYPASS_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function rememberBypass(): void {
  try {
    window.sessionStorage.setItem(BYPASS_STORAGE_KEY, '1')
  } catch {
    // The visitor still gets the app for this page view.
  }
}

/** The address to send to a desktop: the current page, minus the bypass parameter. */
export function shareableUrl(href: string): string {
  const url = new URL(href)
  url.searchParams.delete(BYPASS_PARAM)
  return url.toString()
}
