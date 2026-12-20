import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { createWorkoutPlan } from '@/services/plans';
import { ExperienceLevel, FitnessGoal, PlanVisibility } from '@/types/db';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const GOAL_OPTIONS = [
  { label: 'Build Muscle', value: FitnessGoal.MUSCLE_GAIN },
  { label: 'Fat Loss', value: FitnessGoal.FAT_LOSS },
  { label: 'Strength', value: FitnessGoal.STRENGTH },
  { label: 'Endurance', value: FitnessGoal.ENDURANCE },
  { label: 'General Fitness', value: FitnessGoal.GENERAL_FITNESS },
] as const;

const DIFFICULTY_OPTIONS = [
  { label: 'Beginner', value: ExperienceLevel.BEGINNER },
  { label: 'Intermediate', value: ExperienceLevel.INTERMEDIATE },
  { label: 'Advanced', value: ExperienceLevel.ADVANCED },
] as const;

const VISIBILITY_OPTIONS = [
  { label: 'Private', value: PlanVisibility.PRIVATE },
  { label: 'Public', value: PlanVisibility.PUBLIC },
] as const;

function OptionPicker<T extends string>({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onSelect: (v: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.optionRow}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[
                styles.optionChip,
                {
                  borderColor: active ? theme.primaryButton : theme.border,
                  backgroundColor: active ? theme.primaryButton : theme.card,
                },
              ]}
              onPress={() => onSelect(opt.value)}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: active ? theme.buttonText : theme.text,
                  fontWeight: active ? '600' : '400',
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function CreatePlanScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>(FitnessGoal.GENERAL_FITNESS);
  const [difficulty, setDifficulty] = useState<ExperienceLevel>(ExperienceLevel.BEGINNER);
  const [visibility, setVisibility] = useState<PlanVisibility>(PlanVisibility.PRIVATE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (loading) return;
    setError('');

    if (!name.trim()) {
      setError('Plan name is required.');
      return;
    }

    if (name.trim().length > 100) {
      setError('Plan name must be 100 characters or less.');
      return;
    }

    if (!user) {
      setError('You must be logged in to create a plan.');
      return;
    }

    setLoading(true);
    try {
      const res = await createWorkoutPlan({
        ownerId: user.id,
        name,
        description: description.trim() || null,
        goal,
        difficulty,
        visibility,
      });

      if (res.error || !res.id) {
        setError(res.error || 'Failed to create plan.');
        return;
      }

      router.replace(`/(app)/workouts/${res.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: theme.text }]}>Create Workout Plan</Text>

      {!!error && (
        <Text
          style={[
            styles.errorText,
            { color: theme.danger, borderColor: theme.danger },
          ]}
        >
          {error}
        </Text>
      )}

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Plan Name *</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          placeholder="e.g. Push Pull Legs"
          placeholderTextColor={theme.secondaryText}
          value={name}
          onChangeText={setName}
          editable={!loading}
          returnKeyType="next"
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Description</Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          placeholder="Optional description..."
          placeholderTextColor={theme.secondaryText}
          value={description}
          onChangeText={setDescription}
          editable={!loading}
          multiline
          numberOfLines={3}
        />
      </View>

      <OptionPicker label="Goal" options={GOAL_OPTIONS} value={goal} onSelect={setGoal} />
      <OptionPicker
        label="Difficulty"
        options={DIFFICULTY_OPTIONS}
        value={difficulty}
        onSelect={setDifficulty}
      />
      <OptionPicker
        label="Visibility"
        options={VISIBILITY_OPTIONS}
        value={visibility}
        onSelect={setVisibility}
      />

      <View style={{ gap: 10, marginTop: 8 }}>
        <AppButton title="Create Plan" onPress={handleSave} loading={loading} />
        <AppButton
          title="Cancel"
          variant="outline"
          onPress={() => router.back()}
          disabled={loading}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  fieldGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  errorText: { fontSize: 14, marginBottom: 16, borderWidth: 1, padding: 10, borderRadius: 8 },
});
