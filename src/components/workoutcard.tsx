import { useTheme } from '@/context/ThemeContext';
import { formatEnumLabel } from '@/types/db';
import type { WorkoutPlan } from '@/types/workout';
import { Pressable, StyleSheet, Text } from 'react-native';

type WorkoutCardProps = {
    workout: WorkoutPlan;
    onPress: () => void;
};

export default function WorkoutCard({ workout, onPress }: WorkoutCardProps) {
    const { theme } = useTheme();

    return (
        <Pressable
            style={[
                styles.planCard,
                { backgroundColor: theme.card, borderColor: theme.border },
            ]}
            onPress={onPress}
        >
            <Text style={[styles.planName, { color: theme.text }]}>{workout.name}</Text>

            <Text style={[styles.planMeta, { color: theme.secondaryText }]}>
                Goal: {formatEnumLabel(workout.goal)}
            </Text>

            <Text style={[styles.planMeta, { color: theme.secondaryText }]}>
                Difficulty: {formatEnumLabel(workout.difficulty)}
            </Text>

            {!!workout.description && (
                <Text
                    style={[styles.planDescription, { color: theme.secondaryText }]}
                    numberOfLines={2}
                >
                    {workout.description}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    planCard: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
    },
    planName: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 6,
    },
    planMeta: {
        fontSize: 13,
        marginBottom: 2,
    },
    planDescription: {
        fontSize: 13,
        marginTop: 6,
    },
});
