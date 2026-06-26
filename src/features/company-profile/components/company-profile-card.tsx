"use client";

import { Building2, MapPin, Calendar, User, BadgeDollarSign, Layers, BriefcaseBusiness, Hash, Info } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CompanyProfile } from "@/services/company-profile";

interface CompanyProfileCardProps {
  profile: CompanyProfile;
  className?: string;
}

function Row({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-sm font-medium text-right">{value}</span>
      </div>
    </div>
  );
}

export function CompanyProfileCard({ profile, className }: CompanyProfileCardProps) {
  return (
    <Card className={cn("animate-fade-in", className)}>
      <CardHeader>
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-card ring-1 ring-border overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.logo}
              alt={profile.companyName}
              className="size-full object-contain p-2"
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = "none";
                target.parentElement?.querySelector(".fallback-icon")?.classList.remove("hidden");
              }}
            />
            <Building2 className="hidden fallback-icon size-6 text-muted-foreground" />
          </div>
          <div>
            <CardTitle className="text-lg">{profile.companyName}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {profile.ticker}
              <span className="mx-1.5 text-muted-foreground/40">·</span>
              {profile.exchange}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border/20">
          <Row icon={Layers} label="Sector" value={profile.sector} />
          <Row icon={BriefcaseBusiness} label="Industry" value={profile.industry} />
          <Row icon={BadgeDollarSign} label="Market Cap" value={profile.marketCap} />
          <Row icon={MapPin} label="Headquarters" value={profile.headquarters} />
          <Row icon={Calendar} label="Fiscal Year End" value={profile.fiscalYearEnd} />
          <Row icon={User} label="CEO" value={profile.ceo} />
          <Row icon={Hash} label="CIK" value={profile.cik} />
          <Row icon={Info} label="Description" value="" />
        </div>
        <div className="rounded-lg bg-muted/30 p-3 mt-4">
          <p className="text-xs leading-relaxed text-muted-foreground">{profile.description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
