import { useTheme } from '@/context/ThemeContext';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type AppButtonProps = {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
    variant?: 'primary' | 'outline';
};

export default function AppButton({
    title,
    onPress,
    disabled = false,
    loading = false,
    variant = 'primary',
}: AppButtonProps) {
    const { theme } = useTheme();
    const isDisabled = disabled || loading;
    const isOutline = variant === 'outline';

    return (
        <Pressable
            style={[
                styles.button,
                isOutline
                    ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border }
                    : { backgroundColor: theme.primaryButton },
                isDisabled && styles.disabled,
            ]}
            onPress={onPress}
            disabled={isDisabled}
        >
            {loading ? (
                <ActivityIndicator color={isOutline ? theme.text : theme.buttonText} />
            ) : (
                <Text
                    style={[
                        styles.text,
                        { color: isOutline ? theme.text : theme.buttonText },
                    ]}
                >
                    {title}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
    },
    disabled: {
        opacity: 0.5,
    },
    text: {
        fontWeight: '700',
        fontSize: 15,
    },
});
