import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export type SportType =
  | 'football'
  | 'cricket'
  | 'badminton'
  | 'tennis'
  | 'basketball'
  | 'table-tennis';

interface SportIconProps {
  sport: SportType | string;
  size?: number;
  focused?: boolean;
}

const SPORT_CONFIGS: Record<
  string,
  {
    iconName: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    bgColor?: string;
  }
> = {
  football: {
    iconName: 'soccer',
    color: '#0F172A',
  },
  cricket: {
    iconName: 'cricket',
    color: '#D97706',
  },
  badminton: {
    iconName: 'badminton',
    color: '#2563EB',
  },
  tennis: {
    iconName: 'tennis-ball',
    color: '#84CC16',
  },
  basketball: {
    iconName: 'basketball',
    color: '#EA580C',
  },
  'table-tennis': {
    iconName: 'table-tennis',
    color: '#3B82F6',
  },
};

export const SportIcon: React.FC<SportIconProps> = ({ sport, size = 32 }) => {
  const normalizedKey = sport.toLowerCase().replace(/\s+/g, '-');
  const config = SPORT_CONFIGS[normalizedKey] || {
    iconName: 'trophy',
    color: '#1E60F4',
  };

  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name={config.iconName}
        size={size}
        color={config.color}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
