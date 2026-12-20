import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { updateWorkoutPlan } from '@/services/plans';
import { ExperienceLevel, FitnessGoal, PlanVisibility } from '@/types/db';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  disabled,
}: {
  label: string;
  options: readonly { label: string; value: T }[];
  value: T;
  onSelect: (v: T) => void;
  disabled?: boolean;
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
              onPress={() => !disabled && onSelect(opt.value)}
              disabled={disabled}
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

export default function EditPlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>(FitnessGoal.GENERAL_FITNESS);
  const [difficulty, setDifficulty] = useState<ExperienceLevel>(ExperienceLevel.BEGINNER);
  const [visibility, setVisibility] = useState<PlanVisibility>(PlanVisibility.PRIVATE);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchPlan = useCallback(async () => {
    if (!id) return;
    try {
      setLoadingInitial(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('workout_plans')
        .select('name, description, goal, difficulty, visibility')
        .eq('id', id)
        .single();

      if (fetchError || !data) {
        setError(fetchError?.message ?? 'Failed to load plan.');
        return;
      }

      setName(data.name ?? '');
      setDescription(data.description ?? '');
      setGoal((data.goal as FitnessGoal) ?? FitnessGoal.GENERAL_FITNESS);
      setDifficulty((data.difficulty as ExperienceLevel) ?? ExperienceLevel.BEGINNER);
      setVisibility((data.visibility as PlanVisibility) ?? PlanVisibility.PRIVATE);
    } catch (err) {
      console.error('[EditPlanScreen] fetchPlan error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setLoadingInitial(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleSave = async () => {
    if (saving) return;
    setError('');

    if (!name.trim()) {
      setError('Plan name is required.');
      return;
    }

    if (!user || !id) {
      setError('You must be logged in to edit this plan.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateWorkoutPlan({
        planId: id,
        ownerId: user.id,
        name,
        description: description.trim() || null,
        goal,
        difficulty,
        visibility,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      router.back();
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.text} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: theme.text }]}>Edit Plan</Text>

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
          value={name}
          onChangeText={setName}
          editable={!saving}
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
          value={description}
          onChangeText={setDescription}
          editable={!saving}
          multiline
          numberOfLines={3}
        />
      </View>

      <OptionPicker label="Goal" options={GOAL_OPTIONS} value={goal} onSelect={setGoal} disabled={saving} />
      <OptionPicker label="Difficulty" options={DIFFICULTY_OPTIONS} value={difficulty} onSelect={setDifficulty} disabled={saving} />
      <OptionPicker label="Visibility" options={VISIBILITY_OPTIONS} value={visibility} onSelect={setVisibility} disabled={saving} />

      <View style={{ gap: 10, marginTop: 8 }}>
        <AppButton title="Save Changes" onPress={handleSave} loading={saving} />
        <AppButton
          title="Cancel"
          variant="outline"
          onPress={() => router.back()}
          disabled={saving}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  fieldGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  errorText: { fontSize: 14, marginBottom: 16, borderWidth: 1, padding: 10, borderRadius: 8 },
});
