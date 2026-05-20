import { CheckCircle2, FileText, Landmark, ShieldAlert, Smartphone, Truck } from "lucide-react";

import { auth } from "@/auth";
import { placeOrderAction } from "@/actions/checkout";
import { uploadPrescriptionAction } from "@/actions/prescriptions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { resolvePrescriptionGate } from "@/lib/catalog/prescription";
import { formatBDT } from "@/lib/currency";
import { deliveryCharge, paymentMethodOptions } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Checkout",
};

const paymentIcons = {
  COD: Truck,
  BKASH: Smartphone,
  NAGAD: Smartphone,
  BANK_TRANSFER: Landmark,
} as const;

type CheckoutPageProps = {
  searchParams?: Promise<{ error?: string; prescription?: string }>;
};

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    return <EmptyState title="Login required" description="Sign in before placing an order." />;
  }

  const [cart, defaultAddress, prescriptionSubmissions] = await Promise.all([
    prisma.cart.findUnique({
      where: {
        userId: session.user.id,
      },
      include: {
        items: {
          include: {
            product: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    }),
    prisma.address.findFirst({
      where: {
        userId: session.user.id,
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
    prisma.prescriptionSubmission.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: [{ createdAt: "desc" }],
      include: {
        items: {
          select: {
            productId: true,
            quantity: true,
          },
        },
      },
      take: 5,
    }),
  ]);
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const errorMessage = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : undefined;
  const prescriptionUploaded = resolvedSearchParams.prescription === "uploaded";

  if (!cart?.items.length) {
    return <EmptyState title="Cart is empty" description="Add medicines to cart before checkout." />;
  }

  const subtotal = cart.items.reduce((acc, item) => acc + Number(item.product.salePrice) * item.quantity, 0);
  const total = subtotal + deliveryCharge;
  const hasPrescriptionItem = cart.items.some((item) => item.product.prescriptionRequired);
  const prescriptionGate = resolvePrescriptionGate(
    cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      prescriptionRequired: item.product.prescriptionRequired,
    })),
    prescriptionSubmissions,
  );

  return (
    <form action={placeOrderAction} className="grid gap-6 xl:grid-cols-[1.6fr_0.9fr]">
      <div className="space-y-6">
        {errorMessage ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
            {errorMessage}
          </div>
        ) : null}
        {prescriptionUploaded ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            Prescription uploaded. A pharmacist must approve it before Rx checkout can proceed.
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Delivery Information</CardTitle>
            <CardDescription>Bangladesh-friendly address fields for medicine delivery and pharmacist verification.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input name="label" placeholder="Address label" defaultValue={defaultAddress?.label ?? "Home"} required />
            <Input name="fullName" placeholder="Full Name" defaultValue={defaultAddress?.fullName ?? session.user.name ?? ""} required />
            <Input name="phone" placeholder="Mobile (+8801...)" defaultValue={defaultAddress?.phone ?? "+8801"} required />
            <Input name="postalCode" placeholder="Postal Code" defaultValue={defaultAddress?.postalCode ?? ""} />
            <Input name="district" placeholder="District" defaultValue={defaultAddress?.district ?? "Dhaka"} required />
            <Input name="area" placeholder="Area / Thana" defaultValue={defaultAddress?.area ?? "Mirpur"} required />
            <div className="sm:col-span-2">
              <Textarea
                name="addressLine1"
                placeholder="House / Road / Block"
                defaultValue={defaultAddress?.addressLine1 ?? "House / Road / Block"}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                name="addressLine2"
                placeholder="Landmark / Apartment / Floor"
                defaultValue={defaultAddress?.addressLine2 ?? ""}
              />
            </div>
            <div className="sm:col-span-2 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200">
              <input id="saveAsDefault" name="saveAsDefault" type="checkbox" defaultChecked={Boolean(defaultAddress?.isDefault)} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
              <label htmlFor="saveAsDefault">Save this as default delivery address</label>
            </div>
            <div className="sm:col-span-2">
              <Textarea
                name="customerNote"
                placeholder="Delivery note, alternate contact, or medicine handling note"
                defaultValue=""
              />
            </div>
            {hasPrescriptionItem ? (
              <div className="sm:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
                Prescription medicines are blocked from checkout until the uploaded prescription is approved by a licensed pharmacist.
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
            <CardDescription>Select a payment option. bKash, Nagad, and bank transfer support transaction reference and proof upload.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              {paymentMethodOptions.map((option, index) => {
                const Icon = paymentIcons[option.method];

                return (
                  <label
                    key={option.method}
                    className="flex cursor-pointer gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-200 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700"
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={option.method}
                      defaultChecked={index === 0}
                      className="mt-1 h-4 w-4 border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="flex flex-1 items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                          <p className="font-semibold text-slate-950 dark:text-white">{option.title}</p>
                          {option.method === "COD" ? (
                            <Badge variant="secondary">Instant</Badge>
                          ) : (
                            <Badge variant="outline">Manual Verify</Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{option.description}</p>
                        <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">{option.accountLabel}</p>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input name="paymentReference" placeholder="Transaction ID / Reference No" />
              <Input name="paymentProof" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="h-11 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium dark:file:bg-slate-800" />
              <div className="sm:col-span-2">
                <Textarea
                  name="paymentProofNote"
                  placeholder="Optional note: sender number, branch name, time of transfer, or proof details"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100">
              For bKash, Nagad, or bank transfer, enter the transaction reference. Uploading a screenshot or deposit slip helps faster verification.
            </div>
          </CardContent>
        </Card>

        {hasPrescriptionItem ? (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Prescription Verification</CardTitle>
                  <CardDescription>Upload a valid prescription covering all Rx items in this cart.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={prescriptionGate.status === "APPROVED" ? "default" : prescriptionGate.status === "PENDING" ? "warning" : "outline"}>
                  {prescriptionGate.status.replaceAll("_", " ")}
                </Badge>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {prescriptionGate.status === "APPROVED"
                    ? "Checkout is unlocked for the current Rx items."
                    : prescriptionGate.status === "PENDING"
                      ? "Submission received. Waiting for pharmacist approval."
                      : prescriptionGate.status === "REJECTED"
                        ? "Previous submission was rejected. Upload a clearer or updated prescription."
                        : prescriptionGate.status === "EXPIRED"
                          ? "Previous approval expired. Upload a fresh prescription."
                          : "No approved prescription currently covers the Rx items in this cart."}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                  {prescriptionGate.status === "APPROVED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  )}
                  Rx items requiring approval
                </div>
                <div className="space-y-2">
                  {cart.items
                    .filter((item) => item.product.prescriptionRequired)
                    .map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
                        <span>{item.product.name}</span>
                        <span>Qty {item.quantity}</span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  name="prescriptionFile"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="h-11 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium dark:file:bg-slate-800"
                  required={prescriptionGate.status !== "APPROVED"}
                />
                <Input name="prescriptionNote" placeholder="Optional note for pharmacist review" />
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" variant="outline" formAction={uploadPrescriptionAction}>
                    Upload Prescription
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
            <CardDescription>{cart.items.length} cart lines ready for fulfillment.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <div>
                  <p className="font-medium text-slate-950 dark:text-white">{item.product.name}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Qty {item.quantity}
                    {item.product.strength ? ` • ${item.product.strength}` : ""}
                  </p>
                </div>
                <p className="font-semibold text-slate-950 dark:text-white">
                  {formatBDT(Number(item.product.salePrice) * item.quantity)}
                </p>
              </div>
            ))}

            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/80">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">Subtotal</span>
                <span className="font-medium text-slate-950 dark:text-white">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">Delivery charge</span>
                <span className="font-medium text-slate-950 dark:text-white">{formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold dark:border-slate-700">
                <span>Total</span>
                <span>{formatBDT(total)}</span>
              </div>
            </div>

            <Button type="submit" className="h-11 w-full" disabled={hasPrescriptionItem && !prescriptionGate.allowed}>
              Confirm Order
            </Button>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Orders are placed in BDT. Digital and bank payments remain pending until transaction verification by admin or pharmacist.
            </p>
            {hasPrescriptionItem && !prescriptionGate.allowed ? (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                Checkout is locked until prescription status is approved.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
