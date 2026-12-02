import type { CrisisKind, CrisisSeverity } from "@/types/database";

export const CRISIS_KIND_LABEL: Record<CrisisKind, string> = {
  public_briefing: "Public briefing",
  breaking_intel: "Breaking intel",
  directive_outcome: "Directive outcome",
};

export const CRISIS_KINDS = Object.keys(CRISIS_KIND_LABEL) as CrisisKind[];

export const CRISIS_KIND_SEVERITY: Record<CrisisKind, CrisisSeverity> = {
  public_briefing: "info",
  breaking_intel: "breaking",
  directive_outcome: "info",
};
