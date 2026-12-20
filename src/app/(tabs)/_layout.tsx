import { tabBarIcons } from '@/components/custombar';
import { useTheme } from '@/context/ThemeContext';
import { Tabs } from 'expo-router';

export default function TabLayout() {
    const { theme } = useTheme();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: theme.text,
                tabBarInactiveTintColor: theme.secondaryText,
                tabBarStyle: {
                    height: 65,
                    paddingBottom: 8,
                    paddingTop: 8,
                    backgroundColor: theme.card,
                    borderTopWidth: 1,
                    borderTopColor: theme.border,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: tabBarIcons.home,
                }}
            />
            <Tabs.Screen
                name="workout"
                options={{
                    title: 'Workout',
                    tabBarIcon: tabBarIcons.workout,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: tabBarIcons.profile,
                }}
            />
        </Tabs>
    );
}
