'use client'

import { useClerk } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { Loader2 } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useTwitterAuth } from '@/lib/auth/context/auth-context'

type Status =
  | 'connecting'
  | 'signing_in'
  | 'signing_up'
  | 'success_signin'
  | 'success_signup'
  | 'cancelled'
  | 'failed'

const CALLBACK_TIMEOUT_MS = 20_000

const DURATION: Partial<Record<Status, number>> = {
  success_signin: 2000,
  success_signup: 2000,
}

const REDIRECT_URL: Partial<Record<Status, string>> = {
  success_signin: '/',
  success_signup: '/onboarding',
}

const STATUS_CONFIG: Record<Status, { headline: string; subtext: string }> = {
  connecting: {
    headline: 'Connecting your account',
    subtext: 'Verifying with X...',
  },
  signing_in: {
    headline: 'Signing you in',
    subtext: 'Almost there...',
  },
  signing_up: {
    headline: 'Creating your account',
    subtext: 'Setting up your Dopamyn profile...',
  },
  success_signin: {
    headline: 'Welcome back!',
    subtext: 'Taking you to your dashboard.',
  },
  success_signup: {
    headline: 'Welcome to Dopamyn!',
    subtext: "Let's get you set up.",
  },
  cancelled: {
    headline: 'Login cancelled',
    subtext: 'You cancelled the login on X. No worries, you can try again.',
  },
  failed: {
    headline: 'Something went wrong',
    subtext: "We couldn't complete the login. Please try again.",
  },
}

const SPINNER: Status[] = ['connecting', 'signing_in', 'signing_up']

function isAbsoluteUrl(url: string) {
  return /^https?:\/\//i.test(url)
}

function inferSuccessStatus(destination: string): Extract<Status, 'success_signin' | 'success_signup'> {
  return destination.startsWith('/onboarding') ? 'success_signup' : 'success_signin'
}

function inferFailureStatus(error: unknown): Extract<Status, 'cancelled' | 'failed'> {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : JSON.stringify(error)

  return /(cancel|denied|access_denied)/i.test(message) ? 'cancelled' : 'failed'
}

export default function Page() {
  const clerk = useClerk()
  const router = useRouter()
  const { login } = useTwitterAuth()
  const [status, setStatus] = useState<Status>('connecting')
  const hasRun = useRef(false)
  const routerRef = useRef(router)
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  routerRef.current = router

  useEffect(() => {
    if (!clerk.loaded || hasRun.current) {
      return
    }

    hasRun.current = true

    const navigateTo = (destination: string) => {
      if (isAbsoluteUrl(destination)) {
        window.location.href = destination
        return
      }

      routerRef.current.replace(destination)
    }

    const completeWithStatus = (nextStatus: Status, destination?: string) => {
      setStatus(nextStatus)

      const nextDestination = destination ?? REDIRECT_URL[nextStatus]
      const delay = DURATION[nextStatus]

      if (!nextDestination) {
        return
      }

      if (!delay) {
        navigateTo(nextDestination)
        return
      }

      redirectTimeoutRef.current = setTimeout(() => {
        navigateTo(nextDestination)
      }, delay)
    }

    let isCancelled = false
    const callbackTimeout = setTimeout(() => {
      if (isCancelled) {
        return
      }

      completeWithStatus('failed')
    }, CALLBACK_TIMEOUT_MS)

    void clerk
      .handleRedirectCallback(
        {
          transferable: true,
          signInForceRedirectUrl: '/',
          signUpForceRedirectUrl: '/onboarding',
        },
        async (destination) => {
          if (isCancelled) {
            return
          }

          const nextStatus = inferSuccessStatus(destination)
          setStatus(nextStatus === 'success_signup' ? 'signing_up' : 'signing_in')

          window.clearTimeout(callbackTimeout)

          const stagedDelay = window.setTimeout(() => {
            if (isCancelled) {
              return
            }

            completeWithStatus(nextStatus, destination)
          }, 200)

          redirectTimeoutRef.current = stagedDelay
        },
      )
      .catch((error) => {
        if (isCancelled) {
          return
        }

        window.clearTimeout(callbackTimeout)
        completeWithStatus(inferFailureStatus(error))
      })

    return () => {
      isCancelled = true
      window.clearTimeout(callbackTimeout)
      if (redirectTimeoutRef.current) {
        window.clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [clerk, clerk.loaded])

  const { headline, subtext } = STATUS_CONFIG[status]
  const showRetry = status === 'failed' || status === 'cancelled'
  const showLoader = SPINNER.includes(status) || status === 'success_signin' || status === 'success_signup'
  const loaderLabel = status === 'connecting' ? 'Loading your account...' : 'Redirecting...'

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-primary-bg px-4">
      {showLoader ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-red" />
          <p className="text-sm text-secondary-text">{loaderLabel}</p>
        </div>
      ) : (
        <div className="flex max-w-sm flex-col items-center gap-3 text-center">
          <h1 className="text-2xl font-semibold text-primary-text">{headline}</h1>
          <p className="text-sm text-secondary-text">{subtext}</p>
          {showRetry ? (
            <Button
              className="mt-2 h-11 rounded-full px-6 text-sm font-semibold shadow-md transition-shadow hover:shadow-lg"
              onClick={login}
              type="button"
            >
              Try again with X
            </Button>
          ) : null}
        </div>
      )}

      <div id="clerk-captcha" className="sr-only" />
    </main>
  )
}
