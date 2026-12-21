import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BrowseScreen } from '../screens/BrowseScreen';
import { DetailsScreen } from '../screens/DetailsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { Colors, Radii, Shadows } from '../theme/tokens';
import { RootStackParamList, TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const KuroTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.textPrimary,
    border: Colors.border,
    primary: Colors.primaryBright,
  },
};

const AnimeTab: React.FC = () => <BrowseScreen mediaType="anime" />;
const MangaTab: React.FC = () => <BrowseScreen mediaType="manga" />;

const MainTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primaryBright,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
      tabBarItemStyle: styles.tabItem,
      tabBarIcon: ({ color, focused }) => {
        let iconName: keyof typeof Ionicons.glyphMap = 'home';
        if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
        else if (route.name === 'Anime') iconName = focused ? 'tv' : 'tv-outline';
        else if (route.name === 'Manga') iconName = focused ? 'book' : 'book-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

        return (
          <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
            <Ionicons name={iconName} size={20} color={color} />
          </View>
        );
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Anime" component={AnimeTab} />
    <Tab.Screen name="Manga" component={MangaTab} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => (
  <NavigationContainer theme={KuroTheme}>
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Details" component={DetailsScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 20 : 14,
    height: 68,
    borderRadius: Radii.xl,
    backgroundColor: 'rgba(13, 11, 26, 0.96)',
    borderTopWidth: 1,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.32)',
    paddingTop: 8,
    paddingBottom: 8,
    ...Shadows.glow,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  tabItem: {
    height: 52,
  },
  iconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  iconWrapActive: {
    backgroundColor: Colors.primarySoft,
  },
});
