import { cn } from "@/lib/utils";
import { type VerificationStatus, statusLabel } from "@/data/admin";

interface Props {
  status: VerificationStatus;
  size?: "sm" | "md";
}

const VerificationBadge = ({ status, size = "sm" }: Props) => {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold rounded-full border",
        size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1",
        status === "verified" && "bg-active/15 text-active border-active/30",
        status === "recent" && "bg-later/15 text-later border-later/30",
        status === "needs-update" && "bg-destructive/15 text-destructive border-destructive/30",
        status === "under-review" && "bg-primary/15 text-primary border-primary/30",
        status === "disabled" && "bg-muted text-muted-foreground border-border"
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          status === "verified" && "bg-active",
          status === "recent" && "bg-later",
          status === "needs-update" && "bg-destructive",
          status === "under-review" && "bg-primary",
          status === "disabled" && "bg-muted-foreground"
        )}
      />
      {statusLabel(status)}
    </span>
  );
};

export default VerificationBadge;
