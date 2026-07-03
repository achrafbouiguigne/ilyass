import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  Package, 
  DollarSign, 
  AlertTriangle, 
  Activity, 
  ShieldCheck, 
  Database,
  TrendingUp 
} from "lucide-react";

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  price: number;
  location: string;
}

interface AuditLog {
  id: string;
  action: string;
  userEmail: string;
  details: string;
  createdAt: string;
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const itemsRes = await api.get("/inventory");
        setItems(itemsRes.data.data);

        // Fetch logs if admin
        if (user?.role === "Admin") {
          const logsRes = await api.get("/audit-logs");
          setLogs(logsRes.data.data.slice(0, 5)); // Just the top 5
        }
      } catch (error) {
        console.error("Error loading dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  // Calculations
  const totalItems = items.length;
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalValuation = items.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  const lowStockCount = items.filter(item => item.quantity < 10).length;

  // Chart data: Stock value per item
  const barChartData = items.slice(0, 6).map(item => ({
    name: item.name.length > 15 ? item.name.substring(0, 15) + "..." : item.name,
    Value: Math.round(item.quantity * item.price),
    Quantity: item.quantity,
  }));

  // Chart data: Location distribution
  const locationCounts: { [key: string]: number } = {};
  items.forEach(item => {
    // Extract base location (e.g. Aisle 5)
    const baseLoc = item.location.split(",")[0].trim();
    locationCounts[baseLoc] = (locationCounts[baseLoc] || 0) + item.quantity;
  });

  const pieChartData = Object.keys(locationCounts).map(key => ({
    name: key,
    value: locationCounts[key],
  }));

  const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"];

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <Activity className="h-10 w-10 text-brand-500 animate-spin mb-4" />
          <span className="text-slateDark-400 text-sm">Loading telemetry and databases...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white md:text-3xl">System Telemetry</h1>
        <p className="text-sm text-slateDark-400 mt-1">Real-time status overview of secure inventory tracking.</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1 */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 flex items-center shadow-lg hover:border-slateDark-700 transition-all duration-150">
          <div className="p-3 rounded-lg bg-brand-500/10 text-brand-500 mr-4">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Total SKUs</p>
            <p className="text-2xl font-extrabold text-white mt-1">{totalItems}</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 flex items-center shadow-lg hover:border-slateDark-700 transition-all duration-150">
          <div className="p-3 rounded-lg bg-green-500/10 text-green-500 mr-4">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Stock Units</p>
            <p className="text-2xl font-extrabold text-white mt-1">{totalQuantity}</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 flex items-center shadow-lg hover:border-slateDark-700 transition-all duration-150">
          <div className="p-3 rounded-lg bg-blue-500/10 text-blue-500 mr-4">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Stock Valuation</p>
            <p className="text-2xl font-extrabold text-white mt-1">${totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 flex items-center shadow-lg hover:border-slateDark-700 transition-all duration-150">
          <div className="p-3 rounded-lg bg-amber-500/10 text-amber-500 mr-4">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Low Stock Items</p>
            <p className="text-2xl font-extrabold text-white mt-1">{lowStockCount}</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 lg:col-span-2 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-bold text-white flex items-center">
              <TrendingUp className="h-5 w-5 text-brand-500 mr-2" />
              Stock Valuation by Item (USD)
            </h3>
            <span className="text-xs text-slateDark-500">Top Items</span>
          </div>
          <div className="h-80">
            {barChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", borderColor: "#475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#f8fafc", fontWeight: "bold" }}
                  />
                  <Bar dataKey="Value" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slateDark-500 text-sm">
                No inventory data available.
              </div>
            )}
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 shadow-lg">
          <h3 className="text-base font-bold text-white mb-6">Location Distribution</h3>
          <div className="h-64 relative">
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", borderColor: "#475569", borderRadius: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slateDark-500 text-sm">
                No data.
              </div>
            )}
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {pieChartData.map((data, idx) => (
              <div key={data.name} className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="text-xs text-slateDark-300 truncate">{data.name} ({data.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Security Event Feed / Status Card */}
      {user?.role === "Admin" && (
        <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6 border-b border-slateDark-800 pb-4">
            <h3 className="text-base font-bold text-white flex items-center">
              <ShieldCheck className="h-5 w-5 text-red-400 mr-2" />
              Recent Security Audit Trail (Admin Only)
            </h3>
            <Link to="/audit-logs" className="text-xs font-semibold text-brand-400 hover:text-brand-300">
              View All Logs
            </Link>
          </div>
          <div className="flow-root">
            <ul className="-my-5 divide-y divide-slateDark-800">
              {logs.length > 0 ? (
                logs.map((log) => (
                  <li key={log.id} className="py-4">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-full ${
                        log.action.includes("FAILED") || log.action.includes("THEFT") || log.action.includes("UNAUTHORIZED")
                          ? "bg-red-500/10 text-red-400 border border-red-500/20"
                          : "bg-green-500/10 text-green-500 border border-green-500/20"
                      }`}>
                        <Activity className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {log.action}
                        </p>
                        <p className="text-xs text-slateDark-400 truncate mt-0.5">
                          {log.details}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-block text-[10px] text-slateDark-500 font-mono">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                        <p className="text-[10px] text-slateDark-400 truncate font-semibold">
                          {log.userEmail}
                        </p>
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="py-4 text-center text-slateDark-500 text-sm">
                  No security logs retrieved.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
