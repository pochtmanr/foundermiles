import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../utils/theme';

export default function TabLayout() {
  const { colors, isDark } = useAppTheme();

  const androidTabBarProps = Platform.OS === 'android' ? {
    rippleColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)',
    indicatorColor: colors.primary,
    labelVisibilityMode: 'labeled',
    backgroundColor: colors.surface,
    iconColor: {
      default: isDark ? '#CAC4D0' : '#49454F',
      selected: colors.surfaceElevated,
    },
    labelStyle: {
      default: {
        color: isDark ? '#CAC4D0' : '#49454F',
        fontSize: 12,
        fontWeight: '500',
      },
      selected: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: '600',
      },
    },
  } : {};

  return (
    <NativeTabs {...androidTabBarProps}>
      <NativeTabs.Trigger name="index">
        <Icon
          sf={{ default: 'calendar', selected: 'calendar.badge.clock' }}
          androidSrc={{
            default: <VectorIcon family={MaterialCommunityIcons} name="calendar-outline" />,
            selected: <VectorIcon family={MaterialCommunityIcons} name="calendar-check" />,
          }}
        />
        <Label>Events</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="run">
        <Icon
          sf={{ default: 'figure.run', selected: 'figure.run.circle.fill' }}
          androidSrc={{
            default: <VectorIcon family={MaterialCommunityIcons} name="run" />,
            selected: <VectorIcon family={MaterialCommunityIcons} name="run-fast" />,
          }}
        />
        <Label>Run</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <Icon
          sf={{ default: 'person', selected: 'person.fill' }}
          androidSrc={{
            default: <VectorIcon family={MaterialCommunityIcons} name="account-outline" />,
            selected: <VectorIcon family={MaterialCommunityIcons} name="account" />,
          }}
        />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
