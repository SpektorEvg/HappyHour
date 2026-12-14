import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle } from "lucide-react";
import { mockReports, type UserReport } from "@/data/admin";
import bars from "@/data/bars";
import { useToast } from "@/hooks/use-toast";

const AdminReports = () => {
  const [reports, setReports] = useState<UserReport[]>(mockReports);
  const { toast } = useToast();
  const getBarName = (id: string) => bars.find(b => b.id === id)?.name || id;

  const handleResolve = (id: string) => {
    setReports(prev => prev.map(r => r.id === id ? { ...r, resolved: true } : r));
    toast({ title: "Report resolved" });
  };

  const open = reports.filter(r => !r.resolved);
  const resolved = reports.filter(r => r.resolved);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">User Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">{open.length} open reports requiring attention</p>
      </div>

      <div className="space-y-3">
        {open.map((r, i) => (
          <motion.div key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass glass-border">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-foreground">{getBarName(r.barId)}</p>
                    <Badge variant="destructive" className="text-[10px]">Open</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{r.reason}</p>
                  <p className="text-xs text-muted-foreground mt-1">{r.reportedAt.toLocaleDateString()}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleResolve(r.id)}>
                  <CheckCircle className="w-3.5 h-3.5 mr-1" /> Resolve
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {resolved.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Resolved</h2>
          <div className="space-y-2">
            {resolved.map(r => (
              <Card key={r.id} className="glass glass-border opacity-60">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground">{getBarName(r.barId)} — {r.reason}</p>
                    <p className="text-xs text-muted-foreground">{r.reportedAt.toLocaleDateString()}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs"><XCircle className="w-3 h-3 mr-1" />Resolved</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
