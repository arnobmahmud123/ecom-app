import bcrypt from "bcryptjs";
import { PaymentMethod, Prisma, PrismaClient, ProductType, UserRole } from "@prisma/client";
import slugify from "slugify";

const prisma = new PrismaClient();

const seedProducts: Array<{
  name: string;
  strength: string;
  dosageForm: string;
  packSize: string;
  mrp: string;
  salePrice: string;
  prescriptionRequired: boolean;
  type: ProductType;
  category: string;
  generic: string;
  company: string;
  description: string;
  indications: string;
}> = [
  {
    name: "Napa",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "12.00",
    salePrice: "11.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Pain & Fever",
    generic: "Paracetamol",
    company: "Beximco Pharmaceuticals Ltd.",
    description: "Popular pain and fever relief tablet widely used in Bangladesh.",
    indications: "Fever, headache, mild to moderate pain",
  },
  {
    name: "Napa Extra",
    strength: "500 mg + 65 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "22.00",
    salePrice: "20.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Pain & Fever",
    generic: "Paracetamol + Caffeine",
    company: "Beximco Pharmaceuticals Ltd.",
    description: "Enhanced analgesic formula for tough headaches and body pain.",
    indications: "Headache, migraine-type pain, fever",
  },
  {
    name: "Ace",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "12.00",
    salePrice: "11.50",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Pain & Fever",
    generic: "Paracetamol",
    company: "Square Pharmaceuticals PLC",
    description: "Reliable fever reducer and pain reliever for adults.",
    indications: "Fever, body ache, toothache",
  },
  {
    name: "Seclo",
    strength: "20 mg",
    dosageForm: "Capsule",
    packSize: "10 capsules",
    mrp: "70.00",
    salePrice: "65.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Gastrointestinal",
    generic: "Omeprazole",
    company: "Square Pharmaceuticals PLC",
    description: "Proton pump inhibitor for gastric acid related disorders.",
    indications: "GERD, peptic ulcer, hyperacidity",
  },
  {
    name: "Losectil",
    strength: "20 mg",
    dosageForm: "Capsule",
    packSize: "14 capsules",
    mrp: "98.00",
    salePrice: "92.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Gastrointestinal",
    generic: "Omeprazole",
    company: "Eskayef Pharmaceuticals Ltd.",
    description: "Acid suppression treatment for gastroesophageal reflux symptoms.",
    indications: "Acidity, heartburn, ulcer management",
  },
  {
    name: "Maxpro",
    strength: "20 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "100.00",
    salePrice: "95.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Gastrointestinal",
    generic: "Esomeprazole",
    company: "Renata PLC",
    description: "Esomeprazole-based therapy for long-term acid control.",
    indications: "GERD, erosive esophagitis",
  },
  {
    name: "Monas",
    strength: "10 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "160.00",
    salePrice: "150.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Allergy & Asthma",
    generic: "Montelukast",
    company: "ACI Limited",
    description: "Leukotriene receptor antagonist for allergic symptoms.",
    indications: "Allergic rhinitis, asthma prophylaxis",
  },
  {
    name: "Fexo",
    strength: "120 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "90.00",
    salePrice: "84.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Allergy & Asthma",
    generic: "Fexofenadine",
    company: "Square Pharmaceuticals PLC",
    description: "Non-drowsy antihistamine for seasonal allergy relief.",
    indications: "Sneezing, runny nose, urticaria",
  },
  {
    name: "Napa Extend",
    strength: "665 mg",
    dosageForm: "Tablet",
    packSize: "8 tablets",
    mrp: "18.00",
    salePrice: "16.50",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Pain & Fever",
    generic: "Paracetamol (extended release)",
    company: "Beximco Pharmaceuticals Ltd.",
    description: "Extended-release paracetamol for sustained pain relief.",
    indications: "Muscle pain, chronic mild pain",
  },
  {
    name: "Amdocal",
    strength: "5 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "50.00",
    salePrice: "47.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Cardiovascular",
    generic: "Amlodipine",
    company: "Incepta Pharmaceuticals Ltd.",
    description: "Calcium channel blocker for blood pressure control.",
    indications: "Hypertension, chronic stable angina",
  },
  {
    name: "Losucon",
    strength: "50 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "90.00",
    salePrice: "85.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Cardiovascular",
    generic: "Losartan Potassium",
    company: "Drug International Ltd.",
    description: "ARB class medicine for hypertension and kidney protection.",
    indications: "Hypertension, diabetic nephropathy",
  },
  {
    name: "Glimet",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "35.00",
    salePrice: "33.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Diabetes",
    generic: "Metformin Hydrochloride",
    company: "Renata PLC",
    description: "First-line oral anti-diabetic medication.",
    indications: "Type 2 diabetes mellitus",
  },
  {
    name: "Jardian",
    strength: "10 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "500.00",
    salePrice: "475.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Diabetes",
    generic: "Empagliflozin",
    company: "Beximco Pharmaceuticals Ltd.",
    description: "SGLT2 inhibitor for glycemic control and heart benefits.",
    indications: "Type 2 diabetes, cardiovascular risk reduction",
  },
  {
    name: "Ciprocin",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "150.00",
    salePrice: "142.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Antibiotic",
    generic: "Ciprofloxacin",
    company: "Square Pharmaceuticals PLC",
    description: "Broad-spectrum antibiotic for bacterial infections.",
    indications: "UTI, gastrointestinal and respiratory infections",
  },
  {
    name: "Moxacil",
    strength: "500 mg",
    dosageForm: "Capsule",
    packSize: "12 capsules",
    mrp: "180.00",
    salePrice: "170.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Antibiotic",
    generic: "Amoxicillin",
    company: "Eskayef Pharmaceuticals Ltd.",
    description: "Penicillin-class antibiotic for common infections.",
    indications: "ENT infections, skin infections",
  },
  {
    name: "Zimax",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "3 tablets",
    mrp: "120.00",
    salePrice: "114.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Antibiotic",
    generic: "Azithromycin",
    company: "ACI Limited",
    description: "Macrolide antibiotic with short-course regimen.",
    indications: "Respiratory tract infections",
  },
  {
    name: "ORS Saline Plus",
    strength: "WHO formula",
    dosageForm: "Sachet",
    packSize: "5 sachets",
    mrp: "50.00",
    salePrice: "45.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Digestive Care",
    generic: "Oral Rehydration Salts",
    company: "ACI Limited",
    description: "Electrolyte replacement for dehydration and diarrhea.",
    indications: "Diarrhea, heat-related dehydration",
  },
  {
    name: "Sergel",
    strength: "20 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "100.00",
    salePrice: "94.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Gastrointestinal",
    generic: "Esomeprazole",
    company: "Healthcare Pharmaceuticals Ltd.",
    description: "Acid suppression therapy with delayed release profile.",
    indications: "Hyperacidity, GERD",
  },
  {
    name: "Tusca Plus",
    strength: "100 ml",
    dosageForm: "Syrup",
    packSize: "100 ml bottle",
    mrp: "85.00",
    salePrice: "80.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Cold & Cough",
    generic: "Dextromethorphan + Menthol + Levomenthol",
    company: "Beximco Pharmaceuticals Ltd.",
    description: "Cough suppressant syrup for dry cough episodes.",
    indications: "Dry cough, throat irritation",
  },
  {
    name: "Pantonix",
    strength: "40 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "120.00",
    salePrice: "112.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Gastrointestinal",
    generic: "Pantoprazole",
    company: "Incepta Pharmaceuticals Ltd.",
    description: "Pantoprazole tablets for gastric ulcer and reflux.",
    indications: "GERD, peptic ulcer disease",
  },
  {
    name: "Finix 500",
    strength: "500 mg",
    dosageForm: "Tablet",
    packSize: "10 tablets",
    mrp: "140.00",
    salePrice: "132.00",
    prescriptionRequired: true,
    type: ProductType.PRESCRIPTION,
    category: "Antibiotic",
    generic: "Cefuroxime Axetil",
    company: "Renata PLC",
    description: "Second generation cephalosporin antibiotic.",
    indications: "Sinusitis, bronchitis, skin infections",
  },
  {
    name: "VitaGold Multivitamin",
    strength: "Daily formula",
    dosageForm: "Capsule",
    packSize: "30 capsules",
    mrp: "420.00",
    salePrice: "390.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Vitamins & Supplements",
    generic: "Multivitamin & Minerals",
    company: "Square Pharmaceuticals PLC",
    description: "General wellness multivitamin suitable for adults.",
    indications: "Nutritional support, fatigue",
  },
  {
    name: "Calbo-D",
    strength: "500 mg + 200 IU",
    dosageForm: "Tablet",
    packSize: "30 tablets",
    mrp: "330.00",
    salePrice: "312.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Bone & Joint",
    generic: "Calcium Carbonate + Vitamin D3",
    company: "Incepta Pharmaceuticals Ltd.",
    description: "Calcium and vitamin D supplement for bone health.",
    indications: "Calcium deficiency, osteopenia support",
  },
  {
    name: "BabyNourish Lotion",
    strength: "120 ml",
    dosageForm: "Lotion",
    packSize: "120 ml bottle",
    mrp: "280.00",
    salePrice: "265.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Mother & Baby",
    generic: "Moisturizing lotion",
    company: "ACI Limited",
    description: "Gentle daily lotion formulated for baby skin care.",
    indications: "Dry skin care for infants",
  },
  {
    name: "Hexisol Hand Sanitizer",
    strength: "70% alcohol",
    dosageForm: "Gel",
    packSize: "200 ml bottle",
    mrp: "220.00",
    salePrice: "199.00",
    prescriptionRequired: false,
    type: ProductType.OTC,
    category: "Personal Care",
    generic: "Ethyl Alcohol Hand Sanitizer",
    company: "Drug International Ltd.",
    description: "Quick-drying hand sanitizer for household and travel use.",
    indications: "Hand hygiene, germ control",
  },
];

const makeSlug = (value: string) =>
  slugify(value, {
    lower: true,
    strict: true,
    trim: true,
  });

async function main() {
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const customerPassword = await bcrypt.hash("Customer@123", 10);

  await prisma.auditLog.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.imageCandidate.deleteMany();
  await prisma.productSourceSync.deleteMany();
  await prisma.sourceCache.deleteMany();
  await prisma.importStagingRecord.deleteMany();
  await prisma.importJob.deleteMany();
  await prisma.stockAuditLog.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.productReviewVote.deleteMany();
  await prisma.productReview.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.inventoryBatch.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.product.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.generic.deleteMany();
  await prisma.company.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: "Admin Pharmacist",
      email: "admin@epharma.bd",
      phone: "+8801712345678",
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
    },
  });

  const pharmacist = await prisma.user.create({
    data: {
      name: "Duty Pharmacist",
      email: "pharmacist@epharma.bd",
      phone: "+8801811122233",
      passwordHash: adminPassword,
      role: UserRole.PHARMACIST,
    },
  });

  await prisma.user.create({
    data: {
      name: "Store Staff",
      email: "staff@epharma.bd",
      phone: "+8801912345000",
      passwordHash: adminPassword,
      role: UserRole.STAFF,
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Rahim Uddin",
      email: "customer@epharma.bd",
      phone: "+8801711002200",
      passwordHash: customerPassword,
      role: UserRole.CUSTOMER,
    },
  });

  const customerTwo = await prisma.user.create({
    data: {
      name: "Jannat Akter",
      email: "jannat@epharma.bd",
      phone: "+8801711002201",
      passwordHash: customerPassword,
      role: UserRole.CUSTOMER,
    },
  });

  const customerThree = await prisma.user.create({
    data: {
      name: "Mahi Hasan",
      email: "mahi@epharma.bd",
      phone: "+8801711002202",
      passwordHash: customerPassword,
      role: UserRole.CUSTOMER,
    },
  });

  const customerAddress = await prisma.address.create({
    data: {
      userId: customer.id,
      label: "Home",
      fullName: "Rahim Uddin",
      phone: "+8801711002200",
      district: "Dhaka",
      area: "Mirpur",
      addressLine1: "House 12, Road 5",
      addressLine2: "Section 10",
      postalCode: "1216",
      isDefault: true,
    },
  });

  const warehouseMain = await prisma.warehouse.create({
    data: {
      name: "Main Store",
      code: "DHK-MAIN",
      location: "Dhaka - Mirpur",
    },
  });

  const supplierA = await prisma.supplier.create({
    data: {
      name: "Popular Pharma Distributors",
      contactName: "Mizanur Rahman",
      phone: "+8801719990001",
      email: "sales@populardist.bd",
      address: "Tejgaon Industrial Area, Dhaka",
    },
  });

  const supplierB = await prisma.supplier.create({
    data: {
      name: "MedSupply Bangladesh",
      contactName: "Shamima Sultana",
      phone: "+8801844442222",
      email: "orders@medsupplybd.com",
      address: "Chattogram Medical Supply Hub",
    },
  });

  const categoryMap = new Map<string, string>();
  const genericMap = new Map<string, string>();
  const companyMap = new Map<string, string>();
  const brandMap = new Map<string, string>();

  for (const item of seedProducts) {
    if (!categoryMap.has(item.category)) {
      const category = await prisma.category.create({
        data: {
          name: item.category,
          slug: makeSlug(item.category),
          description: `${item.category} products for Bangladeshi pharmacy storefronts.`,
        },
      });
      categoryMap.set(item.category, category.id);
    }

    if (!genericMap.has(item.generic)) {
      const generic = await prisma.generic.create({
        data: {
          name: item.generic,
          slug: makeSlug(item.generic),
          description: `${item.generic} based medicines and care products.`,
        },
      });
      genericMap.set(item.generic, generic.id);
    }

    if (!companyMap.has(item.company)) {
      const company = await prisma.company.create({
        data: {
          name: item.company,
          slug: makeSlug(item.company),
          country: "Bangladesh",
        },
      });
      companyMap.set(item.company, company.id);
    }

    if (!brandMap.has(item.name)) {
      const brand = await prisma.brand.create({
        data: {
          name: item.name,
          slug: makeSlug(item.name),
          description: `${item.name} product line`,
        },
      });
      brandMap.set(item.name, brand.id);
    }
  }

  const products = [] as Array<{ id: string; name: string; sku: string; salePrice: string }>;

  for (const [index, item] of seedProducts.entries()) {
    const sku = `BD-MED-${String(index + 1).padStart(3, "0")}`;
    const slug = makeSlug(`${item.name}-${item.strength}`);

    const product = await prisma.product.create({
      data: {
        name: item.name,
        slug,
        sku,
        barcode: `890${String(1000000 + index)}`,
        strength: item.strength,
        dosageForm: item.dosageForm,
        packSize: item.packSize,
        description: item.description,
        indications: item.indications,
        dosageDisclaimer:
          "Dosage guidance is for informational purposes only. Always consult a registered physician or pharmacist.",
        sideEffectsDisclaimer:
          "Side effects can vary by patient. Seek medical advice for persistent symptoms or adverse reactions.",
        type: item.type,
        prescriptionRequired: item.prescriptionRequired,
        mrp: new Prisma.Decimal(item.mrp),
        salePrice: new Prisma.Decimal(item.salePrice),
        reorderThreshold: index % 3 === 0 ? 20 : 12,
        isFeatured: index < 8,
        searchKeywords: `${item.name},${item.generic},${item.dosageForm},${item.company}`,
        sourceUrl: `https://medex.com.bd/brands/${makeSlug(item.name)}`,
        lastSyncedAt: new Date(),
        categoryId: categoryMap.get(item.category)!,
        genericId: genericMap.get(item.generic)!,
        companyId: companyMap.get(item.company)!,
        brandId: brandMap.get(item.name)!,
      },
    });

    products.push({ id: product.id, name: product.name, sku, salePrice: item.salePrice });

    await prisma.productSourceSync.create({
      data: {
        productId: product.id,
        source: "MEDEX",
        sourceUrl: `https://medex.com.bd/brands/${makeSlug(item.name)}`,
        sourceKey: `medex-${slug}`,
        lastSyncedAt: new Date(),
      },
    });

    const imageCandidate = await prisma.imageCandidate.create({
      data: {
        productId: product.id,
        sourceUrl: `/product-images/${slug}.svg`,
        sourcePageUrl: `https://medex.com.bd/brands/${makeSlug(item.name)}`,
        attribution: "Generated in-app product card",
        licenseType: "OTHER",
        status: "APPROVED",
        reviewedById: admin.id,
        reviewedAt: new Date(),
        reviewNotes: "Auto-generated local product image.",
      },
    });

    await prisma.productImage.create({
      data: {
        productId: product.id,
        imageCandidateId: imageCandidate.id,
        url: imageCandidate.sourceUrl,
        altText: `${item.name} ${item.strength}`,
        isPrimary: true,
        approvedAt: new Date(),
        approvedById: admin.id,
      },
    });

    const supplier = index % 2 === 0 ? supplierA : supplierB;
    const expiryA = new Date();
    expiryA.setMonth(expiryA.getMonth() + 10 + (index % 6));
    const expiryB = new Date();
    expiryB.setMonth(expiryB.getMonth() + 16 + (index % 5));

    const purchase = await prisma.purchaseOrder.create({
      data: {
        invoiceNo: `PO-2026-${String(index + 1).padStart(4, "0")}`,
        supplierId: supplier.id,
        warehouseId: warehouseMain.id,
        purchaseDate: new Date(Date.now() - index * 24 * 60 * 60 * 1000),
        status: "RECEIVED",
        subtotal: new Prisma.Decimal(Number(item.salePrice) * 150),
        discount: new Prisma.Decimal("0"),
        total: new Prisma.Decimal(Number(item.salePrice) * 150),
        createdById: admin.id,
      },
    });

    const purchaseItem = await prisma.purchaseItem.create({
      data: {
        purchaseId: purchase.id,
        productId: product.id,
        quantity: 100,
        receivedQty: 100,
        unitCost: new Prisma.Decimal((Number(item.salePrice) * 0.72).toFixed(2)),
        mrp: new Prisma.Decimal(item.mrp),
        salePrice: new Prisma.Decimal(item.salePrice),
        batchNo: `B${String(index + 1).padStart(3, "0")}A`,
        expiryDate: expiryA,
      },
    });

    const batchA = await prisma.inventoryBatch.create({
      data: {
        productId: product.id,
        warehouseId: warehouseMain.id,
        supplierId: supplier.id,
        purchaseItemId: purchaseItem.id,
        batchNo: `B${String(index + 1).padStart(3, "0")}A`,
        expiryDate: expiryA,
        purchasePrice: new Prisma.Decimal((Number(item.salePrice) * 0.72).toFixed(2)),
        salePrice: new Prisma.Decimal(item.salePrice),
        mrp: new Prisma.Decimal(item.mrp),
        quantity: 80 - (index % 7) * 5,
      },
    });

    const batchB = await prisma.inventoryBatch.create({
      data: {
        productId: product.id,
        warehouseId: warehouseMain.id,
        supplierId: supplier.id,
        batchNo: `B${String(index + 1).padStart(3, "0")}B`,
        expiryDate: expiryB,
        purchasePrice: new Prisma.Decimal((Number(item.salePrice) * 0.75).toFixed(2)),
        salePrice: new Prisma.Decimal(item.salePrice),
        mrp: new Prisma.Decimal(item.mrp),
        quantity: 50 - (index % 5) * 3,
      },
    });

    await prisma.inventoryMovement.createMany({
      data: [
        {
          productId: product.id,
          warehouseId: warehouseMain.id,
          batchId: batchA.id,
          type: "IN",
          referenceType: "PURCHASE",
          referenceId: purchase.id,
          quantity: batchA.quantity,
          beforeQty: 0,
          afterQty: batchA.quantity,
          unitCost: new Prisma.Decimal((Number(item.salePrice) * 0.72).toFixed(2)),
          note: "Initial stock from purchase order",
          performedById: pharmacist.id,
        },
        {
          productId: product.id,
          warehouseId: warehouseMain.id,
          batchId: batchB.id,
          type: "IN",
          referenceType: "PURCHASE",
          referenceId: purchase.id,
          quantity: batchB.quantity,
          beforeQty: 0,
          afterQty: batchB.quantity,
          unitCost: new Prisma.Decimal((Number(item.salePrice) * 0.75).toFixed(2)),
          note: "Additional batch stock",
          performedById: pharmacist.id,
        },
      ],
    });

    if (index % 4 === 0) {
      await prisma.stockAuditLog.create({
        data: {
          productId: product.id,
          batchId: batchA.id,
          actorId: pharmacist.id,
          action: "ADJUSTMENT",
          oldQuantity: batchA.quantity,
          newQuantity: batchA.quantity - 2,
          reason: "Damaged strips adjustment",
          metadata: {
            source: "seed",
            adjustedAt: new Date().toISOString(),
          },
        },
      });

      await prisma.inventoryBatch.update({
        where: { id: batchA.id },
        data: {
          quantity: batchA.quantity - 2,
        },
      });

      await prisma.inventoryMovement.create({
        data: {
          productId: product.id,
          warehouseId: warehouseMain.id,
          batchId: batchA.id,
          type: "ADJUSTMENT",
          referenceType: "MANUAL",
          quantity: -2,
          beforeQty: batchA.quantity,
          afterQty: batchA.quantity - 2,
          unitCost: new Prisma.Decimal((Number(item.salePrice) * 0.72).toFixed(2)),
          note: "Stock correction after physical count",
          performedById: pharmacist.id,
        },
      });
    }
  }

  const featured = products.slice(0, 3);
  const orderSubtotal = featured.reduce(
    (acc, p, idx) => acc + Number(p.salePrice) * (idx + 1),
    0,
  );

  const order = await prisma.order.create({
    data: {
      orderNo: "ORD-20260310-0001",
      customerId: customer.id,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      paymentMethod: PaymentMethod.BKASH,
      paymentReference: "BKASH-TRX-20260310-77821",
      paymentProofUrl: "/images/payment-proof-sample.svg",
      paymentProofNote: "Customer submitted bKash screenshot and transaction ID during checkout.",
      paymentSubmittedAt: new Date(),
      paymentVerifiedAt: new Date(),
      subtotal: new Prisma.Decimal(orderSubtotal),
      discount: new Prisma.Decimal("20"),
      deliveryCharge: new Prisma.Decimal("60"),
      total: new Prisma.Decimal(orderSubtotal + 40),
      currency: "BDT",
      notes: "Delivery between 5 PM - 8 PM",
      shippingAddressId: customerAddress.id,
      billingAddressId: customerAddress.id,
    },
  });

  for (const [idx, p] of featured.entries()) {
    const quantity = idx + 1;
    const unitPrice = Number(p.salePrice);

    const firstExpiringBatch = await prisma.inventoryBatch.findFirst({
      where: {
        productId: p.id,
        quantity: {
          gt: 0,
        },
      },
      orderBy: {
        expiryDate: "asc",
      },
    });

    if (!firstExpiringBatch) continue;

    await prisma.orderItem.create({
      data: {
        orderId: order.id,
        productId: p.id,
        batchId: firstExpiringBatch.id,
        quantity,
        unitPrice: new Prisma.Decimal(unitPrice),
        mrp: new Prisma.Decimal(unitPrice),
        lineTotal: new Prisma.Decimal(unitPrice * quantity),
      },
    });

    await prisma.inventoryBatch.update({
      where: { id: firstExpiringBatch.id },
      data: {
        quantity: {
          decrement: quantity,
        },
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        productId: p.id,
        warehouseId: warehouseMain.id,
        batchId: firstExpiringBatch.id,
        type: "SALE",
        referenceType: "ORDER",
        referenceId: order.id,
        quantity: -quantity,
        beforeQty: firstExpiringBatch.quantity,
        afterQty: firstExpiringBatch.quantity - quantity,
        unitCost: new Prisma.Decimal(unitPrice),
        note: "FEFO deduction from earliest expiry batch",
        performedById: pharmacist.id,
      },
    });
  }

  const reviewEntries = [
    {
      productId: featured[0]?.id,
      userId: customer.id,
      rating: 5,
      title: "Works fast for fever",
      comment:
        "Used this for seasonal fever and headache. Relief was quick and there was no stomach discomfort.",
      verifiedPurchase: true,
      helpfulVoterIds: [customerTwo.id, customerThree.id, pharmacist.id],
    },
    {
      productId: featured[1]?.id,
      userId: customer.id,
      rating: 4,
      title: "Good for strong headache",
      comment:
        "Helpful for office-time headache. I take it after food and it usually works within an hour.",
      verifiedPurchase: true,
      helpfulVoterIds: [customerTwo.id],
    },
    {
      productId: featured[2]?.id,
      userId: customer.id,
      rating: 5,
      title: "Reliable brand",
      comment: "Consistent quality and fair price. Packaging was fresh and medicine expiry was long enough.",
      verifiedPurchase: true,
      helpfulVoterIds: [customerTwo.id, customerThree.id],
    },
    {
      productId: products[4]?.id,
      userId: customerTwo.id,
      rating: 4,
      title: "Useful for acidity",
      comment: "Controls gastric burning well. Would like a lower price but product quality is good.",
      verifiedPurchase: false,
      helpfulVoterIds: [customer.id],
    },
    {
      productId: products[8]?.id,
      userId: customerTwo.id,
      rating: 5,
      title: "Great for long shifts",
      comment:
        "I keep this for body pain during long working days. Tablet size is easy to swallow and effect lasts longer.",
      verifiedPurchase: false,
      helpfulVoterIds: [customer.id, customerThree.id],
    },
    {
      productId: products[12]?.id,
      userId: customerThree.id,
      rating: 4,
      title: "Good diabetes support",
      comment: "Doctor recommended this with diet control. Delivery and packaging were both professional.",
      verifiedPurchase: false,
      helpfulVoterIds: [customer.id],
    },
  ].filter((item) => Boolean(item.productId));

  const createdReviews: Array<{ id: string; helpfulVoterIds: string[] }> = [];

  for (const entry of reviewEntries) {
    const created = await prisma.productReview.create({
      data: {
        productId: entry.productId!,
        userId: entry.userId,
        rating: entry.rating,
        title: entry.title,
        comment: entry.comment,
        verifiedPurchase: entry.verifiedPurchase,
        helpfulCount: 0,
        isPublished: true,
      },
    });
    createdReviews.push({
      id: created.id,
      helpfulVoterIds: entry.helpfulVoterIds,
    });
  }

  for (const created of createdReviews) {
    for (const voterId of created.helpfulVoterIds) {
      await prisma.productReviewVote.create({
        data: {
          reviewId: created.id,
          userId: voterId,
          isHelpful: true,
        },
      });
    }

    await prisma.productReview.update({
      where: { id: created.id },
      data: {
        helpfulCount: created.helpfulVoterIds.length,
      },
    });
  }

  await prisma.wishlistItem.createMany({
    data: products.slice(3, 8).map((p) => ({
      userId: customer.id,
      productId: p.id,
    })),
  });

  const cart = await prisma.cart.create({
    data: {
      userId: customer.id,
    },
  });

  await prisma.cartItem.createMany({
    data: products.slice(8, 11).map((p, idx) => ({
      cartId: cart.id,
      productId: p.id,
      quantity: idx + 1,
    })),
  });

  await prisma.coupon.createMany({
    data: [
      {
        code: "BDHEALTH10",
        type: "PERCENTAGE",
        value: new Prisma.Decimal("10"),
        minOrderAmount: new Prisma.Decimal("500"),
        maxDiscount: new Prisma.Decimal("200"),
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
        endsAt: new Date("2026-12-31T23:59:59.000Z"),
        usageLimit: 1000,
        usedCount: 12,
        isActive: true,
      },
      {
        code: "FREESHIPBD",
        type: "FIXED",
        value: new Prisma.Decimal("60"),
        minOrderAmount: new Prisma.Decimal("700"),
        maxDiscount: new Prisma.Decimal("60"),
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
        endsAt: new Date("2026-08-31T23:59:59.000Z"),
        usageLimit: 500,
        usedCount: 22,
        isActive: true,
      },
    ],
  });

  await prisma.banner.createMany({
    data: [
      {
        title: "Trusted Bangladesh ePharma",
        subtitle: "Fast medicine delivery across Dhaka city",
        imageUrl: "https://images.unsplash.com/photo-1585435557343-3b092031a831",
        href: "/offers",
        position: "HOME_HERO",
        isActive: true,
      },
      {
        title: "Prescription Upload Available",
        subtitle: "Upload a clear photo and our pharmacist will verify",
        imageUrl: "https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2",
        href: "/account/orders",
        position: "HOME_STRIP",
        isActive: true,
      },
    ],
  });

  await prisma.sourceCache.create({
    data: {
      source: "MEDEX",
      url: "https://medex.com.bd/brands",
      etag: "seed-etag-001",
      lastModified: "Mon, 01 Mar 2026 10:30:00 GMT",
      contentHash: "seed-content-hash-medex-brands",
      payload: {
        note: "Seeded cache to demonstrate import adapter cache layer.",
        sampleCount: seedProducts.length,
      },
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
    },
  });

  await prisma.importJob.create({
    data: {
      source: "MEDEX",
      type: "SEED",
      status: "COMPLETED",
      startedAt: new Date(Date.now() - 5000),
      finishedAt: new Date(),
      totalRecords: seedProducts.length,
      processed: seedProducts.length,
      imported: seedProducts.length,
      updated: 0,
      skipped: 0,
      errors: 0,
      createdById: admin.id,
    },
  });

  console.log(`Seeded ${products.length} products for Bangladesh ePharma demo.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
