export type ThemeColors = {
  background: string;
  text: string;
  secondaryText: string;
  card: string;
  input: string;
  border: string;
  primaryButton: string;
  buttonText: string;
  danger: string;
};

export const themes: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    background: '#FFFFFF',
    text: '#000000',
    secondaryText: '#666666',
    card: '#FFFFFF',
    input: '#F5F5F5',
    border: '#E5E5E5',
    primaryButton: '#000000',
    buttonText: '#FFFFFF',
    danger: '#C62828',
  },
  dark: {
    background: '#121212',
    text: '#FFFFFF',
    secondaryText: '#AAAAAA',
    card: '#1E1E1E',
    input: '#2A2A2A',
    border: '#383838',
    primaryButton: '#FFFFFF',
    buttonText: '#000000',
    danger: '#EF5350',
  },
};

export const Colors = themes;
