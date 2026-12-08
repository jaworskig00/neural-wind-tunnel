import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

import {
  readBypass,
  readDeviceSignals,
  rememberBypass,
  shareableUrl,
  shouldShowGate,
} from './device'
import preview from './preview.jpg'

interface Copy {
  appName: string
  /** One sentence on what the app is. */
  pitch: string
  /** Why it needs a desktop, in the app's own terms. */
  reason: string
  repoUrl: string
  previewAlt: string
}

type CopyState = 'idle' | 'copied' | 'manual'

/**
 * On a phone, shows a notice in place of the app; everywhere else, renders the app untouched.
 *
 * The app is not mounted behind the notice, so nothing heavy -- weights, the WebGL context, the
 * POD atlas -- is fetched or started unless the visitor asks for it. The blurred backdrop is a
 * screenshot.
 */
export function DesktopOnlyGate({ children, ...copy }: Copy & { children: ReactNode }) {
  const [gated, setGated] = useState(() =>
    shouldShowGate(readDeviceSignals(), window.location.search, readBypass()),
  )

  if (!gated) return children

  return (
    <Notice
      {...copy}
      onContinue={() => {
        rememberBypass()
        setGated(false)
      }}
    />
  )
}

function Notice({
  appName,
  pitch,
  reason,
  repoUrl,
  previewAlt,
  onContinue,
}: Copy & { onContinue: () => void }) {
  const titleId = useId()
  const bodyId = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const link = shareableUrl(window.location.href)

  useEffect(() => {
    // Focus the title: focusing a button would scroll a short screen past it.
    title.current?.focus({ preventScroll: true })
  }, [])

  const copyLink = () => {
    // The Clipboard API is missing outright in some in-app browsers; that throws synchronously.
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(link))
      .then(
        () => {
          setCopyState('copied')
        },
        () => {
          setCopyState('manual')
        },
      )
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-void">
      <img
        src={preview}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full scale-110 object-cover object-left-top blur-[28px] brightness-50 select-none"
      />
      <div className="fixed inset-0 bg-void/40" />
      <div className="relative flex min-h-full items-center justify-center p-5">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={bodyId}
          className="w-full max-w-md rounded-2xl border border-line bg-surface/85 p-5 shadow-2xl backdrop-blur-md"
        >
          <p className="font-mono text-xs tracking-[0.14em] text-warn uppercase">Desktop only</p>
          <h1
            ref={title}
            id={titleId}
            tabIndex={-1}
            className="mt-2 text-xl leading-snug font-semibold text-balance outline-none!"
          >
            Sorry, {appName} is built for a bigger screen
          </h1>
          <div id={bodyId} className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
            <p>{pitch}</p>
            <p>{reason} Open it on a laptop or desktop to get the real thing.</p>
          </div>
          <img
            src={preview}
            alt={previewAlt}
            className="mt-4 aspect-[2/1] w-full rounded-lg border border-line object-cover object-left-top"
          />
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-void hover:bg-accent/90"
            >
              {copyState === 'copied' ? 'Link copied' : 'Copy link for later'}
            </button>
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 items-center justify-center rounded-lg border border-line px-4 text-sm hover:bg-raised"
            >
              View the code on GitHub
            </a>
          </div>
          <p aria-live="polite" className="mt-2 text-xs break-words text-muted empty:mt-0">
            {copyState === 'copied' && 'Paste it into a desktop browser, or send it to yourself.'}
            {copyState === 'manual' && (
              <>
                Copy this address: <span className="font-mono text-text select-all">{link}</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-1 w-full py-2 text-xs text-faint underline underline-offset-4 hover:text-text"
          >
            Continue on this phone anyway
          </button>
        </div>
      </div>
    </div>
  )
}
