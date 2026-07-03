import React, { useState, useEffect } from "react";
import api from "../services/api";
import { 
  ShieldAlert, 
  Activity, 
  Search, 
  Filter, 
  Download,
  Calendar,
  User as UserIcon,
  Globe,
  Loader
} from "lucide-react";

interface AuditLog {
  id: string;
  action: string;
  userEmail: string;
  ipAddress: string;
  details: string;
  createdAt: string;
}

export const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await api.get("/audit-logs");
        setLogs(res.data.data);
      } catch (err) {
        console.error("Error retrieving audit logs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

  const getActionBadgeStyle = (action: string) => {
    const dangerActions = [
      "USER_LOGIN_FAILED",
      "REFRESH_TOKEN_THEFT_DETECTED",
      "UNAUTHORIZED_ACCESS_ATTEMPT",
      "INVENTORY_DELETE"
    ];
    
    if (dangerActions.includes(action)) {
      return "bg-red-500/10 text-red-400 border border-red-500/20";
    }

    if (action.startsWith("INVENTORY_")) {
      return "bg-brand-500/10 text-brand-400 border border-brand-500/20";
    }

    return "bg-green-500/10 text-green-400 border border-green-500/20";
  };

  // Filter actions
  const uniqueActions = ["ALL", ...Array.from(new Set(logs.map(log => log.action)))];

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.userEmail.toLowerCase().includes(search.toLowerCase()) ||
      log.details.toLowerCase().includes(search.toLowerCase()) ||
      log.ipAddress.includes(search);
      
    const matchesFilter = actionFilter === "ALL" || log.action === actionFilter;

    return matchesSearch && matchesFilter;
  });

  const exportLogsAsCSV = () => {
    const headers = ["ID", "Timestamp", "Action", "User Email", "IP Address", "Details"];
    const rows = filteredLogs.map(log => [
      log.id,
      new Date(log.createdAt).toISOString(),
      log.action,
      log.userEmail,
      log.ipAddress,
      log.details.replace(/"/g, '""'), // Escape quotes for CSV
    ]);

    const csvContent = 
      "data:text/csv;charset=utf-8," + 
      [headers.join(","), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `security_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white md:text-3xl flex items-center">
            <ShieldAlert className="h-7 w-7 text-red-400 mr-3" />
            Security Audit Trail
          </h1>
          <p className="text-sm text-slateDark-400 mt-1">Immutable system event log for security auditing and compliance tracking.</p>
        </div>

        <button
          onClick={exportLogsAsCSV}
          disabled={filteredLogs.length === 0}
          className="flex items-center justify-center py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-slateDark-800 hover:bg-slateDark-750 active:bg-slateDark-850 border border-slateDark-700 transition-all duration-150 shadow-md disabled:opacity-50 shrink-0"
        >
          <Download className="h-4.5 w-4.5 mr-2" />
          Export CSV Report
        </button>
      </div>

      {/* Filters Area */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slateDark-900 border border-slateDark-800 rounded-xl p-4 shadow-md">
        {/* Search */}
        <div className="relative md:col-span-2">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slateDark-500" />
          </div>
          <input
            type="text"
            placeholder="Search logs by email, detail details, or IP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white placeholder-slateDark-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all duration-150 text-sm"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Filter className="h-5 w-5 text-slateDark-500" />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all duration-150 text-sm appearance-none"
          >
            {uniqueActions.map(action => (
              <option key={action} value={action} className="bg-slateDark-900 text-white">
                {action === "ALL" ? "All Event Actions" : action}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Log Feed Table */}
      <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl shadow-lg overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader className="h-8 w-8 text-brand-500 animate-spin mr-3" />
            <span className="text-slateDark-400 text-sm">Retrieving audit feed...</span>
          </div>
        ) : filteredLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slateDark-950/60 border-b border-slateDark-800">
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Timestamp</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Event Action</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Operator</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">IP Address</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Description details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slateDark-800">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slateDark-850/20 transition-all duration-100">
                    <td className="py-4 px-6 text-xs text-slateDark-450 font-mono whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold font-mono tracking-wide ${getActionBadgeStyle(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm font-medium text-white max-w-[180px] truncate">
                      <div className="flex items-center space-x-1.5">
                        <UserIcon className="h-3.5 w-3.5 text-slateDark-400 shrink-0" />
                        <span className="truncate">{log.userEmail}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-xs font-mono text-slateDark-400 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        <span>{log.ipAddress}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slateDark-300 max-w-md break-words">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <Activity className="h-12 w-12 text-slateDark-600 mb-4" />
            <h3 className="text-sm font-bold text-white">No audit records</h3>
            <p className="text-xs text-slateDark-400 mt-1">No log items matched your current filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};
