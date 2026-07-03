import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import api from "../services/api";

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  quantity: number;
  price: number;
  location: string;
}

export default function InventoryScreen({ navigation }: any) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const fetchItems = async (searchQuery = "") => {
    try {
      const res = await api.get(`/inventory${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}`);
      setItems(res.data.data);
    } catch (error) {
      console.error("Failed to load mobile inventory list:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchItems(search);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchItems(search);
  };

  const renderItem = ({ item }: { item: InventoryItem }) => {
    const isLowStock = item.quantity < 10;

    return (
      <View style={[styles.card, isLowStock ? styles.lowStockCard : null]}>
        <View style={styles.cardHeader}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemSku}>{item.sku}</Text>
        </View>

        <Text style={styles.itemDescription} numberOfLines={2}>
          {item.description || "No description provided."}
        </Text>

        <View style={styles.cardFooter}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>QUANTITY</Text>
            <Text
              style={[
                styles.detailValue,
                isLowStock ? styles.lowStockText : styles.normalStockText,
              ]}
            >
              {item.quantity} units
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>PRICE</Text>
            <Text style={styles.detailValue}>${item.price.toFixed(2)}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>LOCATION</Text>
            <Text style={styles.detailValue}>{item.location}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by SKU, Name, Location..."
          placeholderTextColor="#64748b"
          autoCorrect={false}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading && items.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.loaderText}>Loading assets...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#22c55e"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No inventory items match search.</Text>
            </View>
          }
        />
      )}

      {/* Floating Scan Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("Scanner")}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>Scan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
  },
  searchContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#1e293b",
  },
  searchInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: "#ffffff",
    fontSize: 14,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loaderText: {
    color: "#64748b",
    fontSize: 13,
    marginTop: 12,
  },
  listContent: {
    padding: 16,
    paddingBottom: 80, // Space for FAB
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  lowStockCard: {
    borderColor: "rgba(245, 158, 11, 0.3)",
    backgroundColor: "rgba(245, 158, 11, 0.02)",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  itemName: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginRight: 8,
  },
  itemSku: {
    color: "#22c55e",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    fontWeight: "bold",
  },
  itemDescription: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#1e293b",
    paddingTop: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    color: "#64748b",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  detailValue: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },
  lowStockText: {
    color: "#f59e0b",
  },
  normalStockText: {
    color: "#22c55e",
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 40,
  },
  emptyText: {
    color: "#64748b",
    fontSize: 14,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    backgroundColor: "#22c55e",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#22c55e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  fabText: {
    color: "#020617",
    fontSize: 14,
    fontWeight: "bold",
  },
});
