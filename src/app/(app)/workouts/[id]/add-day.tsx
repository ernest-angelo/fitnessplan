import AppButton from '@/components/AppButton';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { deleteWorkoutDay } from '@/services/plans';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function AddDayScreen() {
  const { id: planId, day_id } = useLocalSearchParams<{
    id: string;
    day_id?: string;
  }>();
  const { theme } = useTheme();
  const isEditMode = !!day_id;

  const [name, setName] = useState('');
  const [dayNumber, setDayNumber] = useState('');
  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const prefillDay = useCallback(async (dayId: string) => {
    try {
      setLoadingInitial(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('workout_plan_days')
        .select('name, day_number')
        .eq('id', dayId)
        .single();

      if (fetchError || !data) {
        setError(fetchError?.message ?? 'Failed to load day.');
        return;
      }

      setName(data.name ?? '');
      setDayNumber(String(data.day_number ?? ''));
    } catch (err) {
      console.error('[AddDayScreen] prefill error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    if (isEditMode && day_id) {
      prefillDay(day_id);
    }
  }, [isEditMode, day_id, prefillDay]);

  const validate = (): string | null => {
    if (!name.trim()) return 'Day name is required.';
    const num = parseInt(dayNumber, 10);
    if (!dayNumber.trim() || isNaN(num) || num < 1) {
      return 'Day number must be a whole number ≥ 1.';
    }
    return null;
  };

  const handleSave = async () => {
    if (saving) return;
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const parsedNum = parseInt(dayNumber, 10);

      if (isEditMode && day_id) {
        const { error: updateError } = await supabase
          .from('workout_plan_days')
          .update({ name: name.trim(), day_number: parsedNum })
          .eq('id', day_id);

        if (updateError) {
          if (updateError.code === '23505') {
            setError(`Day number ${parsedNum} already exists in this plan.`);
          } else {
            setError(updateError.message || 'Failed to update day.');
          }
          return;
        }
      } else {
        const { error: insertError } = await supabase
          .from('workout_plan_days')
          .insert({
            workout_plan_id: planId,
            name: name.trim(),
            day_number: parsedNum,
          });

        if (insertError) {
          if (insertError.code === '23505') {
            setError(`Day number ${parsedNum} already exists in this plan.`);
          } else {
            setError(insertError.message || 'Failed to add day.');
          }
          return;
        }
      }

      router.back();
    } catch (err) {
      console.error('[AddDayScreen] save error:', err);
      setError('An unexpected error occurred.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!day_id) return;
    const confirmed =
      Platform.OS === 'web'
        ? window.confirm('Delete this workout day and all its exercises?')
        : await new Promise<boolean>((resolve) => {
            Alert.alert('Delete Day', 'Delete this workout day and all its exercises?', [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
            ]);
          });
    if (!confirmed) return;

    const res = await deleteWorkoutDay(day_id);
    if (res.error) {
      setError(res.error);
      return;
    }
    router.back();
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
      <Text style={[styles.title, { color: theme.text }]}>
        {isEditMode ? 'Edit Day' : 'Add Day'}
      </Text>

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
        <Text style={[styles.label, { color: theme.text }]}>Day Name *</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          placeholder="e.g. Push Day"
          placeholderTextColor={theme.secondaryText}
          value={name}
          onChangeText={setName}
          editable={!saving}
          returnKeyType="next"
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.text }]}>Day Number * (≥ 1)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.input, borderColor: theme.border, color: theme.text },
          ]}
          placeholder="e.g. 1"
          placeholderTextColor={theme.secondaryText}
          value={dayNumber}
          onChangeText={setDayNumber}
          editable={!saving}
          keyboardType="number-pad"
          returnKeyType="done"
        />
      </View>

      <View style={{ gap: 10, marginTop: 8 }}>
        <AppButton
          title={isEditMode ? 'Save Changes' : 'Add Day'}
          onPress={handleSave}
          loading={saving}
        />
        {isEditMode && (
          <AppButton
            title="Delete Day"
            variant="outline"
            onPress={handleDelete}
            disabled={saving}
          />
        )}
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
  errorText: { fontSize: 14, marginBottom: 16, borderWidth: 1, padding: 10, borderRadius: 8 },
});
