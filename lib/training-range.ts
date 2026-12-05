import { ModelInfo } from "./schemas";

export type TrainingRange = ModelInfo["training_range"];

/** Which inputs fall outside the model's training range (empty if none). */
export function outOfRange(
  r: { prot_days: number; mass_msun: number },
  range: TrainingRange | undefined,
): string[] {
  if (!range) return [];
  const out: string[] = [];
  if (r.mass_msun < range.mass_msun[0] || r.mass_msun > range.mass_msun[1]) out.push("mass");
  if (r.prot_days < range.prot_days[0] || r.prot_days > range.prot_days[1]) out.push("period");
  return out;
}
