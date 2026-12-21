import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppNavigator } from './src/navigation/AppNavigator';
import { LibraryProvider } from './src/store/LibraryContext';
import { Colors } from './src/theme/tokens';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.background }}>
      <SafeAreaProvider>
        <LibraryProvider>
          <StatusBar style="light" backgroundColor={Colors.background} />
          <AppNavigator />
        </LibraryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
