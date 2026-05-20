const suspiciousMedicineImagePatterns = [
  /\.pdf(?:\/|$)/i,
  /\.pdf\.jpg(?:$|\?)/i,
  /(?:^|\/)(?:sdxl|flux)_[^/]+\.(?:png|jpg|jpeg|webp)(?:$|\?)/i,
  /\/page\d+-\d+px-.*\.jpg(?:$|\?)/i,
];

export function medicineImageFallback(name: string) {
  void name;
  return "/images/medicine-placeholder.svg";
}

export function isStorefrontSafeMedicineImageUrl(url?: string | null) {
  if (!url) return false;
  if (url === medicineImageFallback("")) return true;

  return !suspiciousMedicineImagePatterns.some((pattern) => pattern.test(url));
}

export function resolveStorefrontMedicineImage(url: string | null | undefined, name: string) {
  return isStorefrontSafeMedicineImageUrl(url) ? url! : medicineImageFallback(name);
}
