import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { mockAuditLog } from "@/data/admin";
import bars from "@/data/bars";

const AdminAudit = () => {
  const getBarName = (id: string) => bars.find(b => b.id === id)?.name || id;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Audit Log</h1>
        <p className="text-muted-foreground text-sm mt-1">Full history of changes and system events</p>
      </div>

      <Card className="glass glass-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Bar</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockAuditLog
              .sort((a, b) => b.performedAt.getTime() - a.performedAt.getTime())
              .map((entry, i) => (
                <motion.tr
                  key={entry.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-border"
                >
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {entry.performedAt.toLocaleDateString()}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">{getBarName(entry.barId)}</TableCell>
                  <TableCell className="text-sm text-foreground">{entry.action}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {entry.field ? (
                      <span>{entry.field}: {entry.oldValue} → {entry.newValue}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{entry.performedBy}</TableCell>
                </motion.tr>
              ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default AdminAudit;
