import React, { useState } from "react";
import { 
  StyleSheet, 
  Text, 
  View, 
  Button, 
  TouchableOpacity, 
  ActivityIndicator 
} from "react-native";
import { Camera, CameraView } from "expo-camera";
import api from "../services/api";

interface ScannedItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  quantity: number;
  price: number;
  location: string;
}

export default function ScannerScreen({ navigation }: any) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scannedItem, setScannedItem] = useState<ScannedItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Request permissions reactively
  React.useEffect(() => {
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    };

    getCameraPermissions();
  }, []);

  const handleBarcodeScanned = async ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    setLoading(true);
    setErrorMsg(null);
    setScannedItem(null);

    try {
      // Query the backend server using the scanned SKU data
      const res = await api.get(`/inventory/sku/${encodeURIComponent(data)}`);
      setScannedItem(res.data.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setErrorMsg(`SKU '${data}' is not registered in the system database.`);
      } else {
        setErrorMsg("Failed to connect to security database.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setScanned(false);
    setScannedItem(null);
    setErrorMsg(null);
  };

  if (hasPermission === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#22c55e" />
        <Text style={styles.infoText}>Requesting camera authorization...</Text>
      </View>
    );
  }
  
  if (hasPermission === false) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Camera access was denied by device security policy.</Text>
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === "granted");
          }}
        >
          <Text style={styles.retryButtonText}>Grant Access Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!scanned ? (
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={handleBarcodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr", "ean13", "ean8", "code128", "code39"],
          }}
        >
          <View style={styles.overlay}>
            <View style={styles.scannerFrame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <Text style={styles.helperText}>Center the barcode or QR code inside the frame to scan.</Text>
          </View>
        </CameraView>
      ) : (
        <View style={styles.resultContainer}>
          {loading && (
            <View style={styles.stateBlock}>
              <ActivityIndicator size="large" color="#22c55e" />
              <Text style={styles.infoText}>Querying asset inventory...</Text>
            </View>
          )}

          {errorMsg && (
            <View style={styles.stateBlock}>
              <Text style={styles.resultErrorTitle}>Asset Not Found</Text>
              <Text style={styles.resultErrorText}>{errorMsg}</Text>
              <TouchableOpacity style={styles.actionButton} onPress={handleReset}>
                <Text style={styles.actionButtonText}>Scan Next Item</Text>
              </TouchableOpacity>
            </View>
          )}

          {scannedItem && (
            <View style={styles.card}>
              <Text style={styles.successBadge}>REGISTERED PRODUCT</Text>
              <Text style={styles.itemName}>{scannedItem.name}</Text>
              <Text style={styles.itemSku}>SKU: {scannedItem.sku}</Text>
              
              <Text style={styles.itemDesc}>{scannedItem.description || "No description logged."}</Text>

              <View style={styles.metricsRow}>
                <View style={styles.metricCell}>
                  <Text style={styles.metricLabel}>STOCK LEVEL</Text>
                  <Text style={[styles.metricValue, scannedItem.quantity < 10 ? styles.warnText : styles.okText]}>
                    {scannedItem.quantity} units
                  </Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={styles.metricLabel}>UNIT VALUE</Text>
                  <Text style={styles.metricValue}>${scannedItem.price.toFixed(2)}</Text>
                </View>
              </View>

              <View style={styles.locationBlock}>
                <Text style={styles.metricLabel}>CURRENT STORAGE LOCATION</Text>
                <Text style={styles.locationValue}>{scannedItem.location}</Text>
              </View>

              <TouchableOpacity style={styles.actionButton} onPress={handleReset}>
                <Text style={styles.actionButtonText}>Scan Next Item</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#020617",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  infoText: {
    color: "#64748b",
    fontSize: 14,
    marginTop: 12,
  },
  errorText: {
    color: "#ef4444",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: "#22c55e",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: "#020617",
    fontWeight: "bold",
    fontSize: 14,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  scannerFrame: {
    width: 250,
    height: 250,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  corner: {
    position: "absolute",
    width: 32,
    height: 32,
    borderColor: "#22c55e",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  helperText: {
    color: "#ffffff",
    fontSize: 13,
    marginTop: 32,
    textAlign: "center",
    paddingHorizontal: 40,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingVertical: 8,
    borderRadius: 20,
    overflow: "hidden",
  },
  resultContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  stateBlock: {
    alignItems: "center",
  },
  resultErrorTitle: {
    color: "#ef4444",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  resultErrorText: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 20,
    width: "100%",
    padding: 24,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 8,
  },
  successBadge: {
    color: "#22c55e",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 8,
  },
  itemName: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },
  itemSku: {
    color: "#64748b",
    fontSize: 13,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginTop: 4,
  },
  itemDesc: {
    color: "#94a3b8",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 16,
    marginBottom: 20,
  },
  metricsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: "#1e293b",
    paddingTop: 16,
    marginBottom: 16,
  },
  metricCell: {
    flex: 1,
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 9,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  metricValue: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 4,
  },
  warnText: {
    color: "#f59e0b",
  },
  okText: {
    color: "#22c55e",
  },
  locationBlock: {
    backgroundColor: "#020617",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1e293b",
    marginBottom: 24,
  },
  locationValue: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
  },
  actionButton: {
    backgroundColor: "#22c55e",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    width: "100%",
  },
  actionButtonText: {
    color: "#020617",
    fontSize: 15,
    fontWeight: "bold",
  },
});
