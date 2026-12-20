import AppButton from '@/components/AppButton';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { fetchExerciseCatalog } from '@/services/exercises';
import { formatEnumLabel, MuscleGroup, type ExerciseRow } from '@/types/db';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type CatalogExercise = {
  id: string;
  name: string;
  muscle_group?: MuscleGroup;
};

type Step = 'pick' | 'config';

const MUSCLE_FILTER_OPTIONS = [null, ...Object.values(MuscleGroup)] as const;

export default function AddExerciseScreen() {
  const { day_id, workout_exercise_id } = useLocalSearchParams<{
    id: string;
    day_id: string;
    workout_exercise_id?: string;
  }>();
  const { theme } = useTheme();
  const isEditMode = !!workout_exercise_id;

  const [step, setStep] = useState<Step>('pick');
  const [catalog, setCatalog] = useState<ExerciseRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<CatalogExercise | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [targetSets, setTargetSets] = useState('3');
  const [targetReps, setTargetReps] = useState('10');
  const [restSeconds, setRestSeconds] = useState('60');
  const [notes, setNotes] = useState('');

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    const res = await fetchExerciseCatalog({
      muscleGroup: muscleFilter,
      search: searchQuery,
    });
    if (res.error) {
      setError(res.error);
    } else {
      setCatalog(res.data);
    }
    setLoadingCatalog(false);
  }, [muscleFilter, searchQuery]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const prefillExistingExercise = useCallback(async (weId: string) => {
    try {
      setLoadingInitial(true);
      const { data, error: fetchError } = await supabase
        .from('workout_exercises')
        .select('exercise_id, target_sets, target_reps, rest_seconds, notes, exercises(id, name, muscle_group)')
        .eq('id', weId)
        .single();

      if (fetchError || !data) {
        setError(fetchError?.message ?? 'Failed to load exercise configuration.');
        return;
      }

      const exRaw = data.exercises as CatalogExercise | CatalogExercise[] | null;
      const ex = Array.isArray(exRaw) ? (exRaw[0] ?? null) : exRaw;
      if (ex) setSelectedExercise(ex);

      setTargetSets(String(data.target_sets ?? '3'));
      setTargetReps(String(data.target_reps ?? '10'));
      setRestSeconds(String(data.rest_seconds ?? '60'));
      setNotes(data.notes ?? '');
      setStep('config');
    } catch (err) {
      console.error('[AddExerciseScreen] prefill error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    if (isEditMode && workout_exercise_id) {
      prefillExistingExercise(workout_exercise_id);
    }
  }, [isEditMode, workout_exercise_id, prefillExistingExercise]);

  const validateConfig = (): string | null => {
    const sets = parseInt(targetSets, 10);
    if (!targetSets.trim() || isNaN(sets) || sets < 1) {
      return 'Target sets must be a whole number ≥ 1.';
    }
    const reps = parseInt(targetReps, 10);
    if (!targetReps.trim() || isNaN(reps) || reps < 1) {
      return 'Target reps must be a whole number ≥ 1.';
    }
    const rest = parseInt(restSeconds, 10);
    if (!restSeconds.trim() || isNaN(rest) || rest < 0) {
      return 'Rest seconds must be a whole number ≥ 0.';
    }
    return null;
  };

  const handleSave = async () => {
    if (saving) return;
    setError('');

    if (!selectedExercise) {
      setError('Please select an exercise first.');
      setStep('pick');
      return;
    }

    const validationError = validateConfig();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      if (isEditMode && workout_exercise_id) {
        const { error: updateError } = await supabase
          .from('workout_exercises')
          .update({
            exercise_id: selectedExercise.id,
            target_sets: parseInt(targetSets, 10),
            target_reps: parseInt(targetReps, 10),
            rest_seconds: parseInt(restSeconds, 10),
            notes: notes.trim() || null,
          })
          .eq('id', workout_exercise_id);

        if (updateError) {
          setError(updateError.message || 'Failed to update exercise.');
          return;
        }
      } else {
        const { data: existingExercises, error: fetchError } = await supabase
          .from('workout_exercises')
          .select('order_index')
          .eq('workout_day_id', day_id);

        if (fetchError) {
          setError(fetchError.message || 'Failed to determine exercise order.');
          return;
        }

        const existingIndexes = (existingExercises ?? []).map(
          (row) => (row as { order_index: number }).order_index
        );
        const orderIndex = Math.max(-1, ...existingIndexes) + 1;

        const { error: insertError } = await supabase
          .from('workout_exercises')
          .insert({
            workout_day_id: day_id,
            exercise_id: selectedExercise.id,
            order_index: orderIndex,
            target_sets: parseInt(targetSets, 10),
            target_reps: parseInt(targetReps, 10),
            rest_seconds: parseInt(restSeconds, 10),
            notes: notes.trim() || null,
          });

        if (insertError) {
          setError(insertError.message || 'Failed to add exercise.');
          return;
        }
      }

      router.back();
    } catch (err) {
      console.error('[AddExerciseScreen] save error:', err);
      setError('An unexpected error occurred.');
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

  if (step === 'pick') {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isEditMode ? 'Change Exercise' : 'Select Exercise'}
        </Text>

        {!!error && (
          <Text style={[styles.errorText, { color: theme.danger, borderColor: theme.danger }]}>
            {error}
          </Text>
        )}

        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text, marginBottom: 12 },
          ]}
          placeholder="Search exercises..."
          placeholderTextColor={theme.secondaryText}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}
        >
          {MUSCLE_FILTER_OPTIONS.map((group) => {
            const active = muscleFilter === group;
            return (
              <Pressable
                key={group ?? 'ALL'}
                onPress={() => setMuscleFilter(group)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: active ? theme.primaryButton : theme.border,
                    backgroundColor: active ? theme.primaryButton : theme.card,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: active ? theme.buttonText : theme.text,
                    fontWeight: active ? '600' : '400',
                  }}
                >
                  {group ? formatEnumLabel(group) : 'All'}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loadingCatalog ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.text} />
          </View>
        ) : catalog.length === 0 ? (
          <View style={styles.center}>
            <Text style={{ color: theme.secondaryText, fontSize: 14 }}>
              No exercises found.
            </Text>
          </View>
        ) : (
          <FlatList
            data={catalog}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const selected = selectedExercise?.id === item.id;
              return (
                <Pressable
                  style={[
                    styles.exerciseItem,
                    {
                      backgroundColor: theme.card,
                      borderColor: selected ? theme.primaryButton : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setSelectedExercise({
                      id: item.id,
                      name: item.name,
                      muscle_group: item.muscle_group,
                    });
                    setStep('config');
                  }}
                >
                  <Text style={[styles.exerciseItemText, { color: theme.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.exerciseMeta, { color: theme.secondaryText }]}>
                    {formatEnumLabel(item.muscle_group)}
                    {item.equipment.length > 0
                      ? ` · ${item.equipment.map(formatEnumLabel).join(', ')}`
                      : ''}
                  </Text>
                </Pressable>
              );
            }}
          />
        )}

        <View style={{ gap: 8, marginTop: 8 }}>
          {selectedExercise && (
            <AppButton title="Configure →" onPress={() => setStep('config')} />
          )}
          <AppButton title="Cancel" variant="outline" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: theme.text }]}>
        {isEditMode ? 'Edit Exercise' : 'Configure Exercise'}
      </Text>

      {!!error && (
        <Text style={[styles.errorText, { color: theme.danger, borderColor: theme.danger }]}>
          {error}
        </Text>
      )}

      {selectedExercise && (
        <Pressable
          style={[
            styles.selectedBanner,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
          onPress={() => setStep('pick')}
        >
          <Text style={{ fontSize: 14, color: theme.text, fontWeight: '600' }}>
            {selectedExercise.name}
          </Text>
          <Text style={{ fontSize: 13, color: theme.secondaryText }}>Change ›</Text>
        </Pressable>
      )}

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Target Sets * (≥ 1)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          value={targetSets}
          onChangeText={setTargetSets}
          keyboardType="number-pad"
          editable={!saving}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Target Reps * (≥ 1)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          value={targetReps}
          onChangeText={setTargetReps}
          keyboardType="number-pad"
          editable={!saving}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Rest (seconds) * (≥ 0)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          value={restSeconds}
          onChangeText={setRestSeconds}
          keyboardType="number-pad"
          editable={!saving}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Notes (optional)</Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          placeholder="Form cues or notes..."
          placeholderTextColor={theme.secondaryText}
          value={notes}
          onChangeText={setNotes}
          editable={!saving}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={{ gap: 10 }}>
        <AppButton
          title={isEditMode ? 'Save Changes' : 'Add Exercise'}
          onPress={handleSave}
          loading={saving}
        />
        <AppButton
          title="‹ Back to Exercise List"
          variant="outline"
          onPress={() => setStep('pick')}
          disabled={saving}
        />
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
  container: { flex: 1, padding: 20 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  filterScroll: { maxHeight: 44, marginBottom: 12 },
  filterRow: { gap: 8, alignItems: 'center' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  listContent: { paddingBottom: 16 },
  exerciseItem: { padding: 14, borderRadius: 10, marginBottom: 8, borderWidth: 1 },
  exerciseItemText: { fontSize: 15, fontWeight: '600' },
  exerciseMeta: { fontSize: 12, marginTop: 2 },
  selectedBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
  },
  fieldGroup: { marginBottom: 18 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  errorText: { fontSize: 14, marginBottom: 16, borderWidth: 1, padding: 10, borderRadius: 8 },
});
