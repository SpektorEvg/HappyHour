import { motion } from "framer-motion";
import { ShieldCheck, Clock, AlertTriangle, Ban, Flag, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAdminStats, getAdminBarsData } from "@/data/admin";
import VerificationBadge from "@/components/admin/VerificationBadge";

const statCards = [
  { key: "verified", label: "Verified", icon: ShieldCheck, color: "text-active" },
  { key: "recent", label: "Recently Verified", icon: Clock, color: "text-later" },
  { key: "needsUpdate", label: "Needs Update", icon: AlertTriangle, color: "text-destructive" },
  { key: "underReview", label: "Under Review", icon: Flag, color: "text-primary" },
  { key: "disabled", label: "Disabled", icon: Ban, color: "text-muted-foreground" },
  { key: "openReports", label: "Open Reports", icon: Flag, color: "text-primary" },
] as const;

const AdminOverview = () => {
  const stats = getAdminStats();
  const barsData = getAdminBarsData();
  const needsAttention = barsData
    .filter(d => d.verification.status === "needs-update" || d.verification.status === "under-review")
    .sort((a, b) => a.verification.lastOverallConfirmation.getTime() - b.verification.lastOverallConfirmation.getTime());

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Verification overview across all districts</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((s, i) => (
          <motion.div key={s.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass glass-border">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                  <span className="text-2xl font-heading font-bold text-foreground">
                    {stats[s.key]}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Verified % */}
      <Card className="glass glass-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            Verification Coverage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Progress value={stats.verifiedPercent} className="flex-1 h-3" />
            <span className="text-lg font-bold font-heading text-foreground">{stats.verifiedPercent}%</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.verified + stats.recent} of {stats.total} bars verified or recently verified
          </p>
        </CardContent>
      </Card>

      {/* Needs attention */}
      <Card className="glass glass-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Needs Attention</CardTitle>
        </CardHeader>
        <CardContent>
          {needsAttention.length === 0 ? (
            <p className="text-sm text-muted-foreground">All bars are up to date! 🎉</p>
          ) : (
            <div className="space-y-3">
              {needsAttention.map(d => (
                <div key={d.bar.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{d.bar.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{d.bar.district.replace("-", " ")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {Math.floor((Date.now() - d.verification.lastOverallConfirmation.getTime()) / 86400000)}d ago
                    </span>
                    <VerificationBadge status={d.verification.status} />
                    {d.reports.length > 0 && (
                      <span className="text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full">
                        {d.reports.length} reports
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminOverview;
