import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { updateMyProfile } from '@/services/profile';
import {
    EquipmentType,
    ExperienceLevel,
    FitnessGoal,
    formatEnumLabel,
} from '@/types/db';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

const GOAL_VALUES = Object.values(FitnessGoal);
const EXPERIENCE_VALUES = Object.values(ExperienceLevel);
const EQUIPMENT_VALUES = Object.values(EquipmentType);

export default function OnboardingScreen() {
    const { user, profile, refreshProfile } = useAuth();
    const { theme } = useTheme();

    const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
    const [goal, setGoal] = useState<FitnessGoal>(profile?.goal ?? FitnessGoal.GENERAL_FITNESS);
    const [experience, setExperience] = useState<ExperienceLevel>(
        profile?.experience_level ?? ExperienceLevel.BEGINNER
    );
    const [daysPerWeek, setDaysPerWeek] = useState(
        profile?.workout_days_per_week != null ? String(profile.workout_days_per_week) : '3'
    );
    const [durationMin, setDurationMin] = useState(
        profile?.workout_duration_min != null ? String(profile.workout_duration_min) : '60'
    );
    const [equipment, setEquipment] = useState<EquipmentType[]>(profile?.equipment ?? []);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (profile) {
            setDisplayName(profile.display_name ?? '');
            setGoal(profile.goal);
            setExperience(profile.experience_level);
            if (profile.workout_days_per_week != null) {
                setDaysPerWeek(String(profile.workout_days_per_week));
            }
            if (profile.workout_duration_min != null) {
                setDurationMin(String(profile.workout_duration_min));
            }
            setEquipment(profile.equipment ?? []);
        }
    }, [profile]);

    const toggleEquipment = (item: EquipmentType) => {
        setEquipment((prev) =>
            prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
        );
    };

    const handleSave = async () => {
        if (!user) {
            setError('You must be logged in.');
            return;
        }

        const days = parseInt(daysPerWeek, 10);
        if (isNaN(days) || days < 1 || days > 7) {
            setError('Workout days per week must be between 1 and 7.');
            return;
        }

        const duration = parseInt(durationMin, 10);
        if (isNaN(duration) || duration <= 0) {
            setError('Workout duration must be greater than 0 minutes.');
            return;
        }

        if (!displayName.trim() || displayName.trim().length > 50) {
            setError('Display name is required (max 50 characters).');
            return;
        }

        setError('');
        setSaving(true);

        const res = await updateMyProfile(user.id, {
            display_name: displayName.trim(),
            goal,
            experience_level: experience,
            workout_days_per_week: days,
            workout_duration_min: duration,
            equipment,
        });

        setSaving(false);

        if (res.error) {
            setError(res.error);
            return;
        }

        await refreshProfile();
        router.replace('/(tabs)/profile');
    };

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: theme.background }}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
        >
            <Text style={[styles.title, { color: theme.text }]}>Setup Your Profile</Text>
            <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
                Customize your fitness goals and training preferences.
            </Text>

            {!!error && <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>}

            <Text style={[styles.label, { color: theme.text }]}>Display Name</Text>
            <TextInput
                style={[
                    styles.input,
                    { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
                ]}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your name"
                placeholderTextColor={theme.secondaryText}
                editable={!saving}
            />

            <Text style={[styles.label, { color: theme.text }]}>Goal</Text>
            <View style={styles.chipRow}>
                {GOAL_VALUES.map((item) => {
                    const active = goal === item;
                    return (
                        <Pressable
                            key={item}
                            onPress={() => setGoal(item)}
                            style={[
                                styles.chip,
                                {
                                    borderColor: active ? theme.primaryButton : theme.border,
                                    backgroundColor: active ? theme.primaryButton : theme.card,
                                },
                            ]}
                        >
                            <Text style={{ color: active ? theme.buttonText : theme.text, fontSize: 13 }}>
                                {formatEnumLabel(item)}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Experience Level</Text>
            <View style={styles.chipRow}>
                {EXPERIENCE_VALUES.map((item) => {
                    const active = experience === item;
                    return (
                        <Pressable
                            key={item}
                            onPress={() => setExperience(item)}
                            style={[
                                styles.chip,
                                {
                                    borderColor: active ? theme.primaryButton : theme.border,
                                    backgroundColor: active ? theme.primaryButton : theme.card,
                                },
                            ]}
                        >
                            <Text style={{ color: active ? theme.buttonText : theme.text, fontSize: 13 }}>
                                {formatEnumLabel(item)}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Workout Days / Week (1–7)</Text>
            <TextInput
                style={[
                    styles.input,
                    { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
                ]}
                value={daysPerWeek}
                onChangeText={setDaysPerWeek}
                keyboardType="number-pad"
                editable={!saving}
            />

            <Text style={[styles.label, { color: theme.text }]}>Workout Duration (minutes)</Text>
            <TextInput
                style={[
                    styles.input,
                    { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
                ]}
                value={durationMin}
                onChangeText={setDurationMin}
                keyboardType="number-pad"
                editable={!saving}
            />

            <Text style={[styles.label, { color: theme.text }]}>Available Equipment</Text>
            <View style={styles.chipRow}>
                {EQUIPMENT_VALUES.map((item) => {
                    const active = equipment.includes(item);
                    return (
                        <Pressable
                            key={item}
                            onPress={() => toggleEquipment(item)}
                            style={[
                                styles.chip,
                                {
                                    borderColor: active ? theme.primaryButton : theme.border,
                                    backgroundColor: active ? theme.primaryButton : theme.card,
                                },
                            ]}
                        >
                            <Text style={{ color: active ? theme.buttonText : theme.text, fontSize: 13 }}>
                                {formatEnumLabel(item)}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            <View style={{ marginTop: 12, gap: 10 }}>
                <AppButton title="Save Profile" onPress={handleSave} loading={saving} />
                <AppButton
                    title="Cancel"
                    variant="outline"
                    onPress={() => router.replace('/(tabs)/profile')}
                    disabled={saving}
                />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
        paddingBottom: 40,
    },
    title: {
        fontSize: 26,
        fontWeight: '700',
        marginBottom: 6,
        marginTop: 24,
    },
    subtitle: {
        fontSize: 14,
        marginBottom: 20,
    },
    error: {
        fontSize: 14,
        marginBottom: 14,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 6,
    },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 12,
        fontSize: 15,
        marginBottom: 14,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 14,
    },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 18,
        borderWidth: 1,
    },
});
