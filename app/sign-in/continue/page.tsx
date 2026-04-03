'use client'

import { useState } from 'react'
import { useSignUp } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'

function snakeToCamel(str: string | undefined): string {
    return str ? str.replace(/([-_][a-z])/g, (match) => match.toUpperCase().replace(/-|_/, '')) : ''
}

export default function Page() {
    const router = useRouter()
    // Use `useSignUp()` hook to access the `SignUp` object
    // `missing_requirements` and `missingFields` are only available on the `SignUp` object
    const { signUp } = useSignUp()

    const handleSubmit = async (formData: FormData) => {
        const params = Object.fromEntries(formData.entries()) as any
        // Update the `SignUp` object with the missing fields
        // The logic that goes here will depend on your instance settings
        // E.g. if your app requires a phone number, you will need to collect and verify it here
        await signUp.update(params)
        if (signUp.status === 'complete') {
            await signUp.finalize({
                navigate: async ({ session, decorateUrl }) => {
                    if (session?.currentTask) {
                        // Handle session tasks
                        // See https://clerk.com/docs/guides/development/custom-flows/authentication/session-tasks
                        console.log(session?.currentTask)
                        return
                    }

                    const url = decorateUrl('/')
                    if (url.startsWith('http')) {
                        window.location.href = url
                    } else {
                        router.push(url)
                    }
                },
            })
        }
    }

    if (signUp.status === 'missing_requirements') {
        // For simplicity, all missing fields in this example are text inputs.
        // In a real app, you might want to handle them differently:
        // - legal_accepted: checkbox
        // - username: text with validation
        // - phone_number: phone input, etc.
        return (
            <div>
                <h1>Continue sign-up</h1>
                <form action={handleSubmit}>
                    {signUp.missingFields.map((field) => (
                        <div key={field}>
                            <label>
                                {field}:
                                <input type="text" name={snakeToCamel(field)} />
                            </label>
                        </div>
                    ))}

                    {/* Required for sign-up flows
          Clerk's bot sign-up protection is enabled by default */}
                    <div id="clerk-captcha" />

                    <button type="submit">Submit</button>
                </form>
            </div>
        )
    }

    // Handle other statuses if needed
    return (
        <>
            {/* Required for sign-up flows
      Clerk's bot sign-up protection is enabled by default */}
            <div id="clerk-captcha" />
        </>
    )
}