import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { HomeScreen } from '@/screens/HomeScreen';
import { DiscoverScreen } from '@/screens/DiscoverScreen';
import { PublishScreen } from '@/screens/PublishScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import type { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

const tabIcon = (label: string) => ({ focused }: { focused: boolean }) => (
  <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
    <Text style={[styles.iconText, focused && styles.iconTextActive]}>{label}</Text>
  </View>
);

export const TabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textSecondary,
      tabBarStyle: {
        borderTopWidth: 2,
        borderTopColor: colors.borderStrong,
        backgroundColor: colors.surface,
        height: 64,
        paddingTop: 6,
        paddingBottom: 8,
      },
    }}
  >
    <Tab.Screen
      name="Home"
      component={HomeScreen}
      options={{ title: '首页', tabBarIcon: tabIcon('家') }}
    />
    <Tab.Screen
      name="Discover"
      component={DiscoverScreen}
      options={{ title: '发现', tabBarIcon: tabIcon('发') }}
    />
    <Tab.Screen
      name="Publish"
      component={PublishScreen}
      options={{ title: '发布', tabBarIcon: tabIcon('＋') }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ title: '我的', tabBarIcon: tabIcon('我') }}
    />
  </Tab.Navigator>
);

const styles = StyleSheet.create({
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: colors.primarySoft },
  iconText: { fontSize: 14, fontWeight: '900', color: colors.textSecondary },
  iconTextActive: { color: colors.primary },
});
