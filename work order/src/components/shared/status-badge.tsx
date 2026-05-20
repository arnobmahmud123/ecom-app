import { Badge } from "@/components/ui/badge";

const successTokens = ["COMPLETED", "QC_APPROVED", "PAID", "ACTIVE", "ACCEPTED", "APPROVED", "READ", "PASSED", "VALID", "PROFITABLE", "COMPLETE", "SUCCEEDED"];
const warningTokens = ["READY_TO_ASSIGN", "QC_REVIEW", "PENDING", "UNDER_REVIEW", "PARTIALLY_PAID", "EXPIRING", "REVISED", "ON_HOLD", "PENDING_ONBOARDING", "READY", "READY_TO_INVOICE", "READY_TO_PAY", "AT_RISK", "DRAFT", "OPEN", "NOT_STARTED"];
const dangerTokens = ["REBID_REQUIRED", "REVISION_REQUIRED", "CANCELLED", "FAILED", "VOID", "REJECTED", "SUSPENDED", "EXPIRED", "MISSING", "CHANGES_REQUESTED", "LOSS", "BLOCKED", "QC_FLAGGED", "NEEDS_REVISION"];
const infoTokens = ["ASSIGNED", "SUBMITTED", "IN_REVIEW", "IN_FIELD", "CLIENT_SUBMITTED", "INVOICED", "SCHEDULED", "CATEGORIZED", "IMPORTED", "OFFERED", "NOT_REQUIRED", "NOT_READY", "BREAK_EVEN", "MESSAGE", "NOTE", "PROCESSING", "IN_PROGRESS", "PARTIAL", "INTERNAL", "CLIENT", "CONTRACTOR", "STATUS", "TASK", "SYNC", "AUDIT", "NO_BID"];

export function StatusBadge({ value }: { value: string }) {
  const normalized = value.toUpperCase();
  const variant = successTokens.includes(normalized)
    ? "success"
    : warningTokens.includes(normalized)
      ? "warning"
      : dangerTokens.includes(normalized)
        ? "danger"
        : infoTokens.includes(normalized)
          ? "info"
          : "default";

  return <Badge variant={variant}>{value.replaceAll("_", " ")}</Badge>;
}
