import { Loader2 } from "@/components/icons";

export default function SSOCallbackLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-primary-bg px-6">
      <div className="w-full max-w-md rounded-2xl border border-subtle-border bg-secondary-bg p-6 shadow-sm backdrop-blur">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-subtle-bg">
          <Loader2 className="h-6 w-6 animate-spin text-red" />
        </div>
        <h1 className="text-center text-lg font-semibold text-primary-text">
          Preparing secure sign-in
        </h1>
        <p className="mt-2 text-center text-sm text-tertiary-text">
          One moment while we complete authentication.
        </p>
      </div>
    </div>
  );
}
