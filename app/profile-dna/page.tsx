"use client";

import { useEffect } from "react";
import ProfileDnaPageClient from "@/features/profile-dna/components/ProfileDnaPageClient";
import { useUser } from "@/lib/auth/context/user-context";

const DEFAULT_PROJECT_HANDLE = "dopamyn_fun";

export default function ProfileDnaPage() {
  const { user, isLoading } = useUser();
  const handle = user?.x_handle?.trim();
  const profileHandle = handle && handle.length > 0 ? handle : DEFAULT_PROJECT_HANDLE;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const label = isLoading
      ? "loading"
      : handle && handle.length > 0
        ? `@${handle.replace(/^@/, "")}`
        : "@dopamyn_fun";
    document.title = `Profile DNA | ${label}`;
  }, [handle, isLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-primary-bg text-primary-text">
        <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-subtle-border bg-secondary-bg px-6 py-5">
            <p className="text-xs font-body uppercase tracking-[0.12em] text-tertiary-text">
              Profile DNA
            </p>
            <h1 className="mt-2 text-3xl leading-tight font-heading font-medium tracking-[-0.03em] text-primary-text">
              Loading profile context
            </h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-secondary-text body-readable">
              Resolving the signed-in handle and loading the latest Project DNA dossier.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <ProfileDnaPageClient profileHandle={profileHandle} />;
}
