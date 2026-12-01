import { AdapterId, SourceAdapter } from "../types";
import { eciAffidavitAdapter } from "./eci-affidavit-adapter";
import { digitalSansadAdapter } from "./digital-sansad-adapter";
import { stateLegislatureAdapter } from "./state-legislature-adapter";

const ADAPTER_REGISTRY = new Map<AdapterId, SourceAdapter>([
  [eciAffidavitAdapter.id, eciAffidavitAdapter],
  [digitalSansadAdapter.id, digitalSansadAdapter],
  [stateLegislatureAdapter.id, stateLegislatureAdapter],
]);

export function getSourceAdapter(adapterId: AdapterId): SourceAdapter | undefined {
  return ADAPTER_REGISTRY.get(adapterId);
}

export function listSourceAdapters(): SourceAdapter[] {
  return Array.from(ADAPTER_REGISTRY.values());
}
