import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { fetchProgressStats } from '@/services/sessions';
import type { ProgressStats, RecentWorkout } from '@/types/progress';
import dayjs from 'dayjs';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const EMPTY_STATS: ProgressStats = {
  totalWorkouts: 0,
  totalDurationSeconds: 0,
  totalVolumeKg: 0,
  totalSets: 0,
  currentStreakDays: 0,
  recentWorkouts: [],
};

const formatDuration = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
};

export default function ProgressScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [stats, setStats] = useState<ProgressStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    if (!user) {
      setLoading(false);
      setError('Please login to view your progress.');
      return;
    }

    setLoading(true);
    setError('');
    const res = await fetchProgressStats(user.id);
    if (res.error) {
      setError(res.error);
    } else {
      setStats(res.data);
    }
    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadProgress();
    }, [loadProgress])
  );

  const renderRecentItem = ({ item }: { item: RecentWorkout }) => (
    <Pressable
      style={[
        styles.recentCard,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
      onPress={() => router.push(`/(app)/progress/session/${item.id}`)}
    >
      <Text style={[styles.recentTitle, { color: theme.text }]}>{item.planName}</Text>
      <Text style={[styles.recentSubtitle, { color: theme.secondaryText }]}>
        {item.dayName}
      </Text>
      <Text style={[styles.recentMeta, { color: theme.secondaryText }]}>
        {dayjs(item.startedAt).format('MMMM D, YYYY')} •{' '}
        {formatDuration(item.durationSeconds)}
      </Text>
    </Pressable>
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.text} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text>
        <AppButton title="Retry" onPress={loadProgress} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.header, { color: theme.text }]}>Progress</Text>

      <View style={styles.metricsRow}>
        <MetricBox label="Completed Workouts" value={String(stats.totalWorkouts)} theme={theme} />
        <MetricBox label="Current Streak (days)" value={String(stats.currentStreakDays)} theme={theme} />
        <MetricBox
          label="Total Volume"
          value={`${stats.totalVolumeKg.toLocaleString()} kg`}
          theme={theme}
        />
        <MetricBox
          label="Total Duration"
          value={formatDuration(stats.totalDurationSeconds)}
          theme={theme}
        />
        <MetricBox label="Completed Sets" value={String(stats.totalSets)} theme={theme} />
      </View>

      <Text style={[styles.subHeader, { color: theme.text }]}>Recent Workouts</Text>
      <FlatList
        scrollEnabled={false}
        data={stats.recentWorkouts}
        keyExtractor={(item) => item.id}
        renderItem={renderRecentItem}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>
            No completed workouts yet.
          </Text>
        }
        contentContainerStyle={styles.listContainer}
      />
    </ScrollView>
  );
}

function MetricBox({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  return (
    <View
      style={[
        styles.metricBox,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <Text style={[styles.metricValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: theme.secondaryText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: { fontSize: 28, fontWeight: '700', marginBottom: 20 },
  subHeader: { fontSize: 20, fontWeight: '700', marginTop: 12, marginBottom: 12 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 12 },
  metricBox: { width: '48%', borderWidth: 1, padding: 14, borderRadius: 12, marginBottom: 12, alignItems: 'center' },
  metricValue: { fontSize: 20, fontWeight: '700' },
  metricLabel: { fontSize: 12, marginTop: 4, textAlign: 'center' },
  recentCard: { padding: 14, borderRadius: 12, borderWidth: 1 },
  recentTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  recentSubtitle: { fontSize: 14, marginBottom: 4 },
  recentMeta: { fontSize: 12 },
  separator: { height: 10 },
  listContainer: { paddingBottom: 20 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', paddingVertical: 16 },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 16 },
});
