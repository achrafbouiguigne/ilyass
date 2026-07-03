import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  LayoutDashboard, 
  Package, 
  ShieldAlert, 
  LogOut, 
  User as UserIcon,
  Menu,
  X
} from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navItems = [
    {
      label: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
      roles: ["Admin", "Manager", "Viewer"],
    },
    {
      label: "Inventory",
      path: "/inventory",
      icon: Package,
      roles: ["Admin", "Manager", "Viewer"],
    },
    {
      label: "Audit Logs",
      path: "/audit-logs",
      icon: ShieldAlert,
      roles: ["Admin"], // Restricted to Admin role
    },
  ];

  const filteredNavItems = navItems.filter(
    (item) => user && item.roles.includes(user.role)
  );

  const getRoleColor = (role: string) => {
    switch (role) {
      case "Admin":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "Manager":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default:
        return "bg-brand-500/10 text-brand-400 border-brand-500/20";
    }
  };

  return (
    <div className="flex h-screen bg-slateDark-950 overflow-hidden font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-slateDark-900 border-r border-slateDark-800">
        <div className="flex items-center h-16 px-6 border-b border-slateDark-800">
          <Package className="h-8 w-8 text-brand-500 mr-3" />
          <span className="text-lg font-bold text-white tracking-wider">SECURE-INV</span>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-brand-600 text-white shadow-md shadow-brand-600/10"
                    : "text-slateDark-400 hover:bg-slateDark-800 hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5 mr-3" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Profile Area */}
        <div className="p-4 border-t border-slateDark-800 bg-slateDark-950/40">
          <div className="flex items-center mb-4">
            <div className="bg-slateDark-800 p-2 rounded-full mr-3 border border-slateDark-700">
              <UserIcon className="h-5 w-5 text-slateDark-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user?.email}</p>
              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 mt-1 border rounded-full ${getRoleColor(user?.role || "")}`}>
                {user?.role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-slateDark-400 hover:text-white bg-slateDark-800/50 hover:bg-red-950/20 hover:border-red-500/20 border border-slateDark-800 rounded-lg transition-all duration-150"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div className="fixed inset-0 bg-slateDark-950/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex flex-col w-72 max-w-xs bg-slateDark-900 border-r border-slateDark-800 h-full animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between h-16 px-6 border-b border-slateDark-800">
              <div className="flex items-center">
                <Package className="h-8 w-8 text-brand-500 mr-3" />
                <span className="text-lg font-bold text-white tracking-wider">SECURE-INV</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded-lg text-slateDark-400 hover:text-white">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
              {filteredNavItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? "bg-brand-600 text-white"
                        : "text-slateDark-400 hover:bg-slateDark-800 hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5 mr-3" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slateDark-800 bg-slateDark-950/40">
              <div className="flex items-center mb-4">
                <div className="bg-slateDark-800 p-2 rounded-full mr-3 border border-slateDark-700">
                  <UserIcon className="h-5 w-5 text-slateDark-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{user?.email}</p>
                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 mt-1 border rounded-full ${getRoleColor(user?.role || "")}`}>
                    {user?.role}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-slateDark-400 hover:text-white bg-slateDark-800/50 hover:bg-red-950/20 border border-slateDark-800 rounded-lg"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Header for Mobile */}
        <header className="flex items-center justify-between md:justify-end h-16 px-6 bg-slateDark-900 border-b border-slateDark-800 z-10">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slateDark-400 hover:text-white hover:bg-slateDark-800 md:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center space-x-4">
            <span className="hidden md:inline-block text-xs text-slateDark-400">
              Server Status: <span className="text-brand-500 font-semibold">Active</span>
            </span>
          </div>
        </header>

        {/* Scrollable Content Container */}
        <main className="flex-1 overflow-y-auto bg-slateDark-950 p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
