import { Ionicons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';

function toIconColor(color: ColorValue): string | undefined {
    return typeof color === 'string' ? color : undefined;
}

export const tabBarIcons = {
    home: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
        <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={toIconColor(color)} />
    ),
    workout: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
        <Ionicons name={focused ? 'barbell' : 'barbell-outline'} size={24} color={toIconColor(color)} />
    ),
    profile: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
        <Ionicons name={focused ? 'person' : 'person-outline'} size={24} color={toIconColor(color)} />
    ),
};
