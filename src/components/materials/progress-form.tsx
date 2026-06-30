"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

type ProgressFormProps = {
  lessonId: string;
  initialCompleted: boolean;
};

export function ProgressForm({ lessonId, initialCompleted }: ProgressFormProps) {
  const [isPending, startTransition] = useTransition();
  const [completed, setCompleted] = useState(initialCompleted);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div>
        <p className="text-sm font-medium text-white">Lesson progress</p>
        <p className="text-sm text-slate-300">
          Track completion for dashboards and analytics.
        </p>
      </div>

      <Button
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            const response = await fetch("/api/progress", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                lessonId,
                status: "COMPLETED",
                progressPercent: 100,
              }),
            });

            if (!response.ok) {
              setMessage("Could not update progress.");
              return;
            }

            setCompleted(true);
            setMessage("Progress saved.");
          });
        }}
      >
        {completed ? "Completed" : isPending ? "Saving..." : "Mark lesson complete"}
      </Button>

      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
    </div>
  );
}
