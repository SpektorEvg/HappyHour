import { Navigate, Outlet, Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Store, FileText, AlertTriangle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/bars", label: "Bars", icon: Store },
  { to: "/admin/reports", label: "Reports", icon: AlertTriangle },
  { to: "/admin/audit", label: "Audit Log", icon: FileText },
];

const AdminLayout = () => {
  const isAdmin = sessionStorage.getItem("aw_admin") === "true";
  const location = useLocation();

  if (!isAdmin) return <Navigate to="/admin/login" replace />;

  const handleLogout = () => {
    sessionStorage.removeItem("aw_admin");
    window.location.href = "/admin/login";
  };

  const isActive = (path: string, end?: boolean) =>
    end ? location.pathname === path : location.pathname.startsWith(path);

  return (
    <div className="dark min-h-screen bg-background admin-layout">
      {/* Sidebar */}
      <aside className="w-60 border-r border-border bg-sidebar flex flex-col shrink-0">
        <div className="p-4 border-b border-border">
          <Link to="/" className="font-heading font-bold text-foreground text-sm">
            After<span className="text-primary">Work</span>
            <span className="text-muted-foreground text-xs ml-2">Admin</span>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive(item.to, item.end)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-border">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted w-full transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
