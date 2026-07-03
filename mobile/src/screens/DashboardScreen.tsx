import React, { useState, useEffect } from "react";
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl
} from "react-native";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

interface InventoryItem {
  id: string;
  quantity: number;
  price: number;
}

export default function DashboardScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get("/inventory");
      setItems(res.data.data);
    } catch (error) {
      console.error("Failed to load mobile dashboard:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  // Calculations
  const totalItems = items.length;
  const totalStock = items.reduce((acc, item) => acc + item.quantity, 0);
  const stockValuation = items.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  const lowStockCount = items.filter(item => item.quantity < 10).length;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22c55e" />
        <Text style={styles.loadingText}>Fetching warehouse telemetry...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22c55e" />
      }
    >
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome,</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <View style={styles.roleContainer}>
          <Text style={styles.roleBadge}>{user?.role}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {/* Metric 1 */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>TOTAL SKUs</Text>
          <Text style={styles.cardValue}>{totalItems}</Text>
        </View>

        {/* Metric 2 */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>TOTAL STOCK</Text>
          <Text style={styles.cardValue}>{totalStock}</Text>
        </View>

        {/* Metric 3 */}
        <View style={[styles.card, styles.doubleCard]}>
          <Text style={styles.cardLabel}>STOCK VALUATION</Text>
          <Text style={styles.valuationValue}>
            ${stockValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
        </View>

        {/* Metric 4 */}
        <View style={[styles.card, lowStockCount > 0 ? styles.dangerCard : null]}>
          <Text style={[styles.cardLabel, lowStockCount > 0 ? styles.dangerLabel : null]}>LOW STOCK ALERTS</Text>
          <Text style={[styles.cardValue, lowStockCount > 0 ? styles.dangerText : null]}>{lowStockCount}</Text>
        </View>
      </View>

      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => navigation.navigate("Inventory")}
        >
          <Text style={styles.actionButtonText}>Browse Inventory</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.scannerButton]}
          onPress={() => navigation.navigate("Scanner")}
        >
          <Text style={[styles.actionButtonText, styles.scannerButtonText]}>Barcode Scanner</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={logout}
        >
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#020617",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#64748b",
    fontSize: 14,
    marginTop: 12,
  },
  header: {
    marginTop: 20,
    marginBottom: 24,
  },
  welcomeText: {
    color: "#64748b",
    fontSize: 14,
  },
  userEmail: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 4,
  },
  roleContainer: {
    alignSelf: "flex-start",
    marginTop: 8,
  },
  roleBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
    color: "#22c55e",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    width: "48%",
    padding: 16,
    marginBottom: 16,
  },
  doubleCard: {
    width: "100%",
  },
  cardLabel: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  cardValue: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 8,
  },
  valuationValue: {
    color: "#3b82f6",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 8,
  },
  dangerCard: {
    borderColor: "rgba(239, 68, 68, 0.2)",
    backgroundColor: "rgba(239, 68, 68, 0.05)",
  },
  dangerLabel: {
    color: "#f87171",
  },
  dangerText: {
    color: "#ef4444",
  },
  actionsContainer: {
    marginBottom: 40,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  actionButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
  },
  scannerButton: {
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  scannerButtonText: {
    color: "#020617",
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
  },
  logoutButtonText: {
    color: "#94a3b8",
    fontSize: 15,
    fontWeight: "semibold",
  },
});
