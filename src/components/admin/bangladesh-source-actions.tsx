"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Boxes, Loader2, PackagePlus, RefreshCcw, ScanSearch } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { BangladeshImportSource } from "@/lib/import/bangladesh-sources";
import { cn } from "@/lib/utils";

type BangladeshSourceActionsProps = {
  source: BangladeshImportSource;
  label: string;
};

const actionConfig = [
  {
    id: "POSTIMPORT",
    label: "Run Full Pipeline",
    icon: Boxes,
    variant: "default" as const,
  },
  {
    id: "IMPORT",
    label: "Re-run Import",
    icon: RefreshCcw,
    variant: "outline" as const,
  },
  {
    id: "REVIEW_QUEUE",
    label: "Refresh Queue",
    icon: ScanSearch,
    variant: "outline" as const,
  },
  {
    id: "ACTIVATE",
    label: "Activate Stock",
    icon: PackagePlus,
    variant: "outline" as const,
  },
] as const;

export function BangladeshSourceActions({ source, label }: BangladeshSourceActionsProps) {
  const router = useRouter();
  const [activeAction, setActiveAction] = useState<(typeof actionConfig)[number]["id"] | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap gap-2">
      {actionConfig.map((action) => {
        const Icon = action.icon;
        const current = isPending && activeAction === action.id;

        return (
          <Button
            key={action.id}
            type="button"
            size="sm"
            variant={action.variant}
            disabled={isPending}
            onClick={() => {
              setActiveAction(action.id);
              startTransition(async () => {
                const response = await fetch("/api/admin/imports/source-actions", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    source,
                    action: action.id,
                  }),
                });

                if (!response.ok) {
                  toast.error(`Unable to queue ${action.label.toLowerCase()} for ${label}.`);
                  setActiveAction(null);
                  return;
                }

                toast.success(`${action.label} queued for ${label}.`);
                router.refresh();
                setActiveAction(null);
              });
            }}
          >
            {current ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Icon className="mr-2 h-4 w-4" />}
            <span className={cn(current ? "opacity-90" : "")}>{action.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
