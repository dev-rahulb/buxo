import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider, DefaultTheme, Button, Text } from 'react-native-paper';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { initDatabase, DataManager } from './src/database/database';
import { AuthService } from './src/services/AuthService';
import { RecurringService } from './src/services/RecurringService';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#4F46E5', // Indigo 600
    accent: '#10B981', // Emerald 500
    background: '#F3F4F6', // Cool Gray 100
    surface: '#FFFFFF',
    text: '#1F2937', // Gray 800
    error: '#EF4444',
    secondaryContainer: '#E0E7FF',
    onSecondaryContainer: '#3730A3',
    elevation: {
      level1: '#FFFFFF',
    }
  },
  roundness: 16,
};

const settings = {
  icon: props => <MaterialCommunityIcons {...props} />,
};

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState("Onboarding");
  const [initError, setInitError] = useState(null);
  const [retryTrigger, setRetryTrigger] = useState(0);

  useEffect(() => {
    const setup = async () => {
      setInitError(null);
      try {
        await initDatabase();
        setDbReady(true);

        // Check Recurring Rules
        const processed = await RecurringService.checkAndProcessRules();
        if (processed > 0) {
          // Store notification to show in Dashboard
          await DataManager.setSetting('pending_notification', `✅ ${processed} recurring ${processed === 1 ? 'transaction' : 'transactions'} automatically added!`);
        }

        // Check Onboarding
        const onboarded = await DataManager.getSetting('onboarding_completed');
        if (onboarded === 'true') {
          setInitialRoute("Dashboard");
        }

        // check settings
        const bioEnabled = await DataManager.getSetting('biometric_enabled');
        if (bioEnabled === 'true') {
          const success = await AuthService.authenticate();
          setIsAuthenticated(success);
        } else {
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error("Initialization failed", error);
        setInitError(error.message || "Unknown error occurred");
      } finally {
        setAuthLoading(false);
      }
    };
    setup();
  }, [retryTrigger]);

  if (initError) {
    return (
      <View style={styles.lockScreen}>
        <MaterialCommunityIcons name="alert-circle" size={80} color="#EF4444" style={{ marginBottom: 24 }} />
        <Text style={styles.lockTitle}>Error Loading App</Text>
        <Text style={styles.lockSubtitle}>{initError}</Text>
        <Button
          mode="contained"
          onPress={() => {
            setAuthLoading(true);
            setDbReady(false);
            setRetryTrigger(k => k + 1);
          }}
          style={styles.unlockButton}
        >
          Retry
        </Button>
      </View>
    );
  }

  if (!dbReady || authLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Loading your finances...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.lockScreen}>
        <MaterialCommunityIcons name="shield-lock" size={80} color="#4F46E5" style={{ marginBottom: 24 }} />
        <Text style={styles.lockTitle}>App Locked</Text>
        <Text style={styles.lockSubtitle}>Unlock to access your finances</Text>
        <Button
          mode="contained"
          onPress={async () => {
            const success = await AuthService.authenticate();
            setIsAuthenticated(success);
          }}
          style={styles.unlockButton}
          icon="fingerprint"
        >
          Unlock with Biometrics
        </Button>
      </View>
    )
  }

  return (
    <PaperProvider theme={theme} settings={settings}>
      <NavigationContainer>
        <AppNavigator initialRouteName={initialRoute} />
      </NavigationContainer>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA'
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#6B7280'
  },
  lockScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24
  },
  lockTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8
  },
  lockSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 32
  },
  unlockButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 32
  }
});
