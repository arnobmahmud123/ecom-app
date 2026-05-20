import { prisma } from "@/lib/prisma";

function normalize(value?: string | null) {
  return (value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

export async function detectDuplicateProduct({
  brandName,
  genericName,
  strength,
  dosageForm,
  companyName,
}: {
  brandName?: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
  companyName?: string;
}) {
  const normalizedBrand = normalize(brandName);

  if (!normalizedBrand) return null;

  const candidates = await prisma.product.findMany({
    where: {
      name: {
        contains: brandName,
        mode: "insensitive",
      },
    },
    include: {
      generic: true,
      company: true,
    },
    take: 20,
  });

  const target = candidates.find((item) => {
    const brandScore = normalize(item.name) === normalizedBrand;
    const genericScore = genericName ? normalize(item.generic.name) === normalize(genericName) : true;
    const strengthScore = strength ? normalize(item.strength) === normalize(strength) : true;
    const formScore = dosageForm ? normalize(item.dosageForm) === normalize(dosageForm) : true;
    const companyScore = companyName ? normalize(item.company.name) === normalize(companyName) : true;

    return brandScore && genericScore && strengthScore && formScore && companyScore;
  });

  return target ?? null;
}
