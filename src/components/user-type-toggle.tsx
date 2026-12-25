"use client";

import React from "react";

interface UserTypeToggleProps {
  userType: "jobseeker" | "recruiter";
  onUserTypeChange: (type: "recruiter" | "jobseeker") => void;
}

export function UserTypeToggle({
  userType,
  onUserTypeChange,
}: UserTypeToggleProps) {
  return (
    <div
      className="grid grid-cols-2 gap-[var(--rule-hair)] bg-[var(--color-rule)]"
      role="tablist"
      aria-label="Reader role"
    >
      <button
        type="button"
        role="tab"
        aria-selected={userType === "jobseeker"}
        onClick={() => onUserTypeChange("jobseeker")}
        className={`h-10 px-4 text-sm font-medium cursor-pointer transition-colors ${
          userType === "jobseeker"
            ? "cell-cool"
            : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
        }`}
      >
        Job seeker view
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={userType === "recruiter"}
        onClick={() => onUserTypeChange("recruiter")}
        className={`h-10 px-4 text-sm font-medium cursor-pointer transition-colors ${
          userType === "recruiter"
            ? "cell-cool"
            : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
        }`}
      >
        Recruiter view
      </button>
    </div>
  );
}
