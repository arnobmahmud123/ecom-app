import { format } from "date-fns";
import { Building2, Home, MapPinned, ShieldCheck, Waves } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  WorkOrderDetailPropertyHistoryEvent,
  WorkOrderDetailPropertyProfile
} from "@/server/work-orders";

type WorkOrderPropertyHistoryProps = {
  propertyProfile: WorkOrderDetailPropertyProfile | null;
  propertyHistory: WorkOrderDetailPropertyHistoryEvent[];
};

export function WorkOrderPropertyHistory({
  propertyProfile,
  propertyHistory
}: WorkOrderPropertyHistoryProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <Card>
        <CardHeader>
          <CardTitle>Property profile</CardTitle>
          <CardDescription>Permanent asset context kept alongside the active work order case file.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {propertyProfile ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <InfoTile icon={Home} label="Property type" value={propertyProfile.propertyType.replaceAll("_", " ")} />
                <InfoTile icon={Building2} label="Investor" value={propertyProfile.investorCode} />
                <InfoTile icon={ShieldCheck} label="Parcel" value={propertyProfile.parcelNumber} />
                <InfoTile icon={MapPinned} label="Loan" value={propertyProfile.loanNumber} />
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <StatBlock label="Sq Ft" value={`${propertyProfile.squareFeet}`} />
                <StatBlock label="Beds/Baths" value={`${propertyProfile.bedrooms}/${propertyProfile.bathrooms}`} />
                <StatBlock label="Year Built" value={`${propertyProfile.yearBuilt}`} />
              </div>

              <div className="rounded-2xl border border-border/70 bg-muted/15 p-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Utilities</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="info">Electric: {propertyProfile.utilityStatus.electric}</Badge>
                  <Badge variant="info">Gas: {propertyProfile.utilityStatus.gas}</Badge>
                  <Badge variant="info">Water: {propertyProfile.utilityStatus.water}</Badge>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <InfoPanel title="Access notes" body={propertyProfile.accessNotes} />
                <InfoPanel title="Neighborhood notes" body={propertyProfile.neighborhoodNotes} />
              </div>

              <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
                <div className="flex items-center gap-2">
                  <Waves className="h-4 w-4 text-muted-foreground" />
                  <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Map snapshot</p>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {propertyProfile.latitude.toFixed(4)}, {propertyProfile.longitude.toFixed(4)}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No property profile has been loaded for this record yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Property history</CardTitle>
          <CardDescription>Prior work orders, bid events, and notable activities for the same asset.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {propertyHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">No prior property events are available.</p>
          ) : (
            propertyHistory.map((event) => (
              <div key={event.id} className="relative pl-8">
                <div className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-primary" />
                <div className="absolute left-[5px] top-5 h-[calc(100%+12px)] w-px bg-border last:hidden" />
                <div className="flex flex-wrap items-center gap-2">
                  {event.referenceNumber ? <Badge variant="info">{event.referenceNumber}</Badge> : null}
                  {event.status ? <StatusBadge value={event.status} /> : null}
                  {event.serviceType ? <Badge variant="default">{event.serviceType.replaceAll("_", " ")}</Badge> : null}
                </div>
                <p className="mt-2 text-sm font-medium">{event.summary}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {event.contractorName ?? "No contractor recorded"}
                  {event.note ? ` • ${event.note}` : ""}
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {format(new Date(event.createdAt), "MMM d, yyyy h:mm a")}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value
}: {
  icon: typeof Home;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <p className="text-[11px] uppercase tracking-[0.2em]">{label}</p>
      </div>
      <p className="mt-3 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
    </div>
  );
}

function InfoPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
      <p className="mt-3 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
