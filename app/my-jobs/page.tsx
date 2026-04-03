"use client";

import { useUser } from "@/lib/auth/context/user-context";
import { useJobs } from "@/contexts/JobContext";
import { format } from "date-fns";

export default function MyJobsPage() {
  const { user } = useUser();
  const jobs = useJobs();

  if (!user) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-light-primary mb-4">
            Please connect your account
          </h1>
          <p className="text-light-tertiary">
            You need to be logged in to view your payouts and background jobs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary px-4 sm:px-0 lg:px-0 py-8 pt-20 sm:pt-4">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-light-primary mb-2">
            My Jobs
          </h1>
          <p className="text-light-tertiary text-sm">
            Live view of your payout and processing jobs, powered by real-time
            updates.
          </p>
        </div>

        {jobs.length === 0 ? (
          <div className="rounded-lg border border-dark-quaternary bg-dark-secondary/40 p-6 text-center text-light-tertiary">
            You don&apos;t have any active or recent jobs yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-dark-quaternary bg-dark-secondary/40">
            <table className="min-w-full text-sm">
              <thead className="bg-dark-secondary/70 text-xs uppercase text-light-tertiary tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Created</th>
                  <th className="px-4 py-3 text-left">Completed</th>
                  <th className="px-4 py-3 text-left">Error</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr
                    key={job.jobId}
                    className="border-t border-dark-quaternary/60 hover:bg-dark-secondary/80"
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-light-primary">
                        {job.jobType.replace(/_/g, " ")}
                      </div>
                      {job.questId && (
                        <div className="text-xs text-light-tertiary mt-0.5">
                          Quest ID: {job.questId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${job.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                          : job.status === "failed"
                            ? "bg-red-500/10 text-red-300 border border-red-500/30"
                            : job.status === "processing" || job.status === "pending"
                              ? "bg-amber-500/10 text-amber-300 border border-amber-500/30"
                              : "bg-slate-500/10 text-slate-300 border border-slate-500/30"
                          }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-light-tertiary">
                      {job.createdAt
                        ? format(new Date(job.createdAt), "MMM d, HH:mm")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 align-top text-light-tertiary">
                      {job.completedAt
                        ? format(new Date(job.completedAt), "MMM d, HH:mm")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 align-top text-xs max-w-xs">
                      {job.errorMessage ? (
                        <div>
                          {job.errorMessage.toLowerCase().includes("already rewarded") ? (
                            <span className="text-amber-300/80">
                              Already rewarded (no additional transfer needed)
                            </span>
                          ) : job.errorMessage.toLowerCase().includes("insufficient reward balance") ||
                            job.errorMessage.toLowerCase().includes("reddibuct") ||
                            job.errorMessage.toLowerCase().includes("redistribute") ? (
                            <span className="text-amber-300/80">
                              Reward pool is full
                            </span>
                          ) : (
                            <span className="text-red-300/80">{job.errorMessage}</span>
                          )}
                          {job.retryCount !== undefined &&
                            job.maxRetries !== undefined &&
                            !job.errorMessage.toLowerCase().includes("already rewarded") &&
                            !job.errorMessage.toLowerCase().includes("insufficient reward balance") &&
                            !job.errorMessage.toLowerCase().includes("reddibuct") &&
                            !job.errorMessage.toLowerCase().includes("redistribute") && (
                              <div className="text-2xs text-light-tertiary mt-0.5">
                                Retries: {job.retryCount}/{job.maxRetries}
                              </div>
                            )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


