import { type ChangeEvent, useState } from "react";
import { motion } from "framer-motion";
import { Search, ShieldCheck, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAdminBarsData, type VerificationStatus } from "@/data/admin";
import { districts } from "@/data/bars";
import VerificationBadge from "@/components/admin/VerificationBadge";
import { useToast } from "@/hooks/use-toast";

const AdminBars = () => {
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [barsData, setBarsData] = useState(getAdminBarsData);
  const { toast } = useToast();

  const filtered = barsData.filter((d) => {
    if (search && !d.bar.name.toLowerCase().includes(search.toLowerCase()))
      return false;
    if (districtFilter !== "all" && d.bar.district !== districtFilter)
      return false;
    if (statusFilter !== "all" && d.verification.status !== statusFilter)
      return false;
    return true;
  });

  const handleVerify = (barId: string) => {
    setBarsData((prev) =>
      prev.map((d) =>
        d.bar.id === barId
          ? {
              ...d,
              verification: {
                ...d.verification,
                status: "verified" as VerificationStatus,
                lastOverallConfirmation: new Date(),
                isDisabled: false,
              },
            }
          : d,
      ),
    );
    toast({
      title: "Bar verified",
      description: "Status updated to Verified.",
    });
  };

  const handleToggleDisable = (barId: string) => {
    setBarsData((prev) =>
      prev.map((d) =>
        d.bar.id === barId
          ? {
              ...d,
              verification: {
                ...d.verification,
                isDisabled: !d.verification.isDisabled,
                status: !d.verification.isDisabled
                  ? ("disabled" as VerificationStatus)
                  : ("needs-update" as VerificationStatus),
              },
            }
          : d,
      ),
    );
    toast({ title: "Status toggled" });
  };

  const daysSince = (date: Date) =>
    Math.floor((Date.now() - date.getTime()) / 86400000);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Bars Management
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage verification status for all bars
        </p>
      </div>

      {/* Filters */}
      <Card className="glass glass-border">
        <CardContent className="p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setSearch(e.target.value)
              }
              placeholder="Search bars..."
              className="pl-10"
            />
          </div>
          <Select value={districtFilter} onValueChange={setDistrictFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue placeholder="District" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Districts</SelectItem>
              {districts.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="recent">Recently Verified</SelectItem>
              <SelectItem value="needs-update">Needs Update</SelectItem>
              <SelectItem value="under-review">Under Review</SelectItem>
              <SelectItem value="disabled">Disabled</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="glass glass-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bar</TableHead>
              <TableHead>District</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Confirmed</TableHead>
              <TableHead>Reports</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((d, i) => (
              <motion.tr
                key={d.bar.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="border-b border-border hover:bg-muted/30 transition-colors"
              >
                <TableCell className="font-medium text-foreground">
                  {d.bar.name}
                </TableCell>
                <TableCell className="text-muted-foreground capitalize text-sm">
                  {d.bar.district.replace("-", " ")}
                </TableCell>
                <TableCell>
                  <VerificationBadge status={d.verification.status} />
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {daysSince(d.verification.lastOverallConfirmation)}d ago
                </TableCell>
                <TableCell>
                  {d.reports.length > 0 ? (
                    <span className="text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full">
                      {d.reports.length}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleVerify(d.bar.id)}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Verify
                  </Button>
                  <Button
                    size="sm"
                    variant={d.verification.isDisabled ? "outline" : "ghost"}
                    onClick={() => handleToggleDisable(d.bar.id)}
                    className={
                      d.verification.isDisabled
                        ? "text-active"
                        : "text-destructive"
                    }
                  >
                    {d.verification.isDisabled ? "Enable" : "Disable"}
                  </Button>
                </TableCell>
              </motion.tr>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default AdminBars;
