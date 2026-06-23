export interface ProductCustomization {
  note?: string;
  referenceImages?: string[];
  [key: string]: unknown;
}

export function formatCustomizationSummary(customization: ProductCustomization): string {
  const parts: string[] = [];
  if (customization.note) parts.push(customization.note);
  if (customization.referenceImages?.length) {
    parts.push(`${customization.referenceImages.length} reference image(s)`);
  }
  return parts.join(' · ') || 'Customized';
}
