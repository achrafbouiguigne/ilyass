import React, { useState, useEffect, useRef } from "react";
import { 
  StyleSheet, 
  View, 
  Text, 
  AppState, 
  AppStateStatus,
  SafeAreaView,
  StatusBar
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LoginScreen from "./src/screens/LoginScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import InventoryScreen from "./src/screens/InventoryScreen";
import ScannerScreen from "./src/screens/ScannerScreen";

// Disable logs in production environments to prevent sensitive data leakage (OWASP Mobile)
if (!__DEV__) {
  console.log = () => {};
  console.info = () => {};
  console.warn = () => {};
  console.error = () => {};
}

const Stack = createStackNavigator();

function NavigationWrapper() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Restoring credentials securely...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: "#0f172a",
            borderBottomWidth: 1,
            borderColor: "#1e293b",
          },
          headerTintColor: "#ffffff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
          cardStyle: { backgroundColor: "#020617" },
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen 
              name="Dashboard" 
              component={DashboardScreen} 
              options={{ title: "Telemetry Hub" }}
            />
            <Stack.Screen 
              name="Inventory" 
              component={InventoryScreen} 
              options={{ title: "Stock Browser" }}
            />
            <Stack.Screen 
              name="Scanner" 
              component={ScannerScreen} 
              options={{ title: "Secure Scan" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [appState, setAppState] = useState(AppState.currentState);
  const [showPrivacyCover, setShowPrivacyCover] = useState(false);

  // App State listener to mitigate OS caching / app-switching data leakage (OWASP Mobile M1)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (
        appState.match(/inactive|background/) && 
        nextAppState === "active"
      ) {
        // App has returned to active foreground
        setShowPrivacyCover(false);
      } else if (nextAppState.match(/inactive|background/)) {
        // App is moving to background/app switcher
        setShowPrivacyCover(true);
      }
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [appState]);

  return (
    <SafeAreaView style={styles.appContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#020617" />
      <AuthProvider>
        <NavigationWrapper />
      </AuthProvider>

      {/* OS Background Preview Privacy Shield Layer */}
      {showPrivacyCover && (
        <View style={StyleSheet.absoluteFillObject} className="bg-slate-950 items-center justify-center">
          <View style={styles.privacyContainer}>
            <Text style={styles.privacyShieldTitle}>Secure Session Shield</Text>
            <Text style={styles.privacyShieldText}>Sensors and database entries are encrypted in storage.</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: "#020617",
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
  },
  privacyContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#020617",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    zIndex: 99999,
  },
  privacyShieldTitle: {
    color: "#ef4444",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  privacyShieldText: {
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
  },
});
