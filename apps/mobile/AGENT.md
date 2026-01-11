# FoundMiles Mobile App

> Running events app built with React Native + Expo

---

## Architecture

### Screen Ownership

| Screen | File | Owner | Description |
|--------|------|-------|-------------|
| Events List | `(tabs)/index.jsx` | Events | Home tab, event cards grid |
| Profile | `(tabs)/profile.jsx` | User | Auth, user info, menu |
| Run Tracking | `(tabs)/run.jsx` | Run | GPS tracking, stats |
| Event Detail | `event/[id].jsx` | Events | Event info, join/leave, map |
| Settings | `settings.jsx` | User | Theme, account, danger zone |
| Create Event | `create-event.jsx` | Admin | Event form (admin only) |
| Run Results | `run-results.jsx` | Run | Post-run summary |

### State Management

- **Zustand** for global state (`runStore.js`, `themeStore.js`, `auth/store.js`)
- **Supabase** for backend (auth, database, storage)
- **Local state** for UI-only concerns

---

## Design System

### Glass Styles (Primary Pattern)

```javascript
// Glass Button (header actions)
const glassButtonStyle = {
  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
  borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
  borderWidth: 1,
  borderRadius: 20,
  width: 40,
  height: 40,
};

// Glass Card (content containers)
const glassCardStyle = {
  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.8)',
  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
  borderWidth: 1,
  borderRadius: 16,
};

// Icon Container (neutral gray)
const iconContainerStyle = {
  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
  borderRadius: 12, // or 20 for circular
};
const iconColor = isDark ? colors.secondary : colors.icon;
```

### Avatar Component Pattern

```jsx
// Rounded avatar with Google image or fallback
const Avatar = ({ url, name, size = 40 }) => (
  url ? (
    <Image
      source={{ uri: url }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      contentFit="cover"
    />
  ) : (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: colors.surfaceVariant,
      justifyContent: "center", alignItems: "center",
    }}>
      <Text style={{ fontSize: size * 0.4, fontWeight: '600', color: colors.primary }}>
        {name?.charAt(0).toUpperCase() || "?"}
      </Text>
    </View>
  )
);

// Stacked avatars (participants preview)
{participants.map((p, i) => (
  <View key={i} style={{
    marginLeft: i > 0 ? -10 : 0,
    borderWidth: 2,
    borderColor: colors.background,
    borderRadius: 14,
  }}>
    <Avatar url={p.avatar_url} name={p.username} size={24} />
  </View>
))}
```

### Action Buttons

```jsx
// Primary CTA (Join, Save)
{ backgroundColor: colors.accent, color: colors.accentForeground }

// Secondary (Cancel, Leave)
{ backgroundColor: colors.default, borderColor: colors.border }

// Destructive (Delete)
{ backgroundColor: "transparent", borderColor: colors.danger, color: colors.danger }

// Link-style action
<Pressable onPress={onDelete}>
  <Text style={{ color: colors.danger, fontSize: 14 }}>Delete</Text>
</Pressable>
```

### Toast Notifications

```javascript
import { useToast } from "heroui-native";
const { toast } = useToast();

// Success
toast.show({
  variant: 'success',
  label: "Success",
  description: "Action completed",
  icon: <Check size={20} color="#22C55E" />,
});

// Error
toast.show({
  variant: 'danger',
  label: "Error",
  description: "Something went wrong",
  icon: <AlertCircle size={20} color="#EF4444" />,
});
```

---

## UX Conventions

### Layout Rules

1. **ScrollShadow** - Header inside ScrollView for top gradient
2. **Safe Areas** - Use `insets.top + 8` for header, `insets.bottom + 40` for footer
3. **Padding** - 16px horizontal for content, 20px for cards
4. **RTL Support** - Use `flexDirection: "row"` (auto-flips), avoid absolute positioning

### Actions Placement

| Action | Placement | Style |
|--------|-----------|-------|
| Back | Header left | Glass button |
| More/Options | Header right | Glass button with MoreVertical |
| Share | Inline with title | Icon button or text link |
| Delete | Bottom of section | Destructive link or button |
| Primary CTA | Bottom sticky or inline | Accent button |

### Social Features

- **Share Event**: Opens native share sheet with event URL
- **Copy Address**: Copies to clipboard, shows toast
- **Add to Calendar**: Creates calendar event with reminder

### Destructive Actions

1. Always confirm with Alert before delete
2. Show loading state during operation
3. Navigate away after successful delete
4. Use `colors.danger` for visual warning

---

## Component Patterns

### User Info Row (Profile/Settings)

```jsx
<View style={{ flexDirection: "row", alignItems: "center" }}>
  <Avatar url={user.avatar_url} name={user.name} size={56} />
  <View style={{ flex: 1, marginLeft: 16 }}>
    <Text style={styles.userName}>{user.name}</Text>
    <Text style={styles.userEmail}>{user.email}</Text>
  </View>
  {/* Optional: Edit button */}
</View>
```

### Event Author Row

```jsx
<View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
  <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
    <Avatar url={author.avatar_url} name={author.name} size={32} />
    <Text style={{ marginLeft: 10 }}>{author.name}</Text>
  </View>
  {isCreator && (
    <Pressable onPress={handleDelete}>
      <Text style={{ color: colors.danger }}>Delete</Text>
    </Pressable>
  )}
</View>
```

### Menu Item

```jsx
<Pressable style={[glassCardStyle, { flexDirection: "row", padding: 16 }]}>
  <View style={[iconContainerStyle, { width: 40, height: 40 }]}>
    <Icon size={20} color={iconColor} />
  </View>
  <View style={{ flex: 1, marginLeft: 12 }}>
    <Text style={styles.menuTitle}>{title}</Text>
    <Text style={styles.menuSubtitle}>{subtitle}</Text>
  </View>
  <ChevronRight size={18} color={colors.tertiary} />
</Pressable>
```

---

## Database Schema

### Tables

- `profiles` - id, username, avatar_url, role (user/admin)
- `events` - id, creator_id, title, description, start_time, location_*, image_url
- `event_participants` - event_id, user_id, joined_at
- `runs` - id, user_id, distance_km, duration_seconds, route_geojson

### Admin Check

```javascript
const isAdmin = profile?.role === "admin";
const isCreator = currentUserId === event.creator_id;
```

---

## Dependencies

| Package | Purpose |
|---------|---------|
| heroui-native | Cards, ScrollShadow, Toast |
| expo-image | Optimized images |
| lucide-react-native | Icons |
| @expo/vector-icons | MaterialCommunityIcons |
| react-native-maps | Maps |
| zustand | State management |
| expo-calendar | Calendar integration |
| expo-clipboard | Copy to clipboard |
| expo-sharing | Share functionality |

---

## File Structure

```
src/
├── app/
│   ├── (tabs)/          # Tab screens
│   ├── event/[id].jsx   # Event detail
│   ├── settings.jsx     # Settings
│   └── ...
├── components/
│   ├── Avatar.jsx       # Reusable avatar
│   ├── FixedHeader.jsx  # Sticky header
│   └── run/             # Run tracking components
├── stores/              # Zustand stores
├── utils/
│   ├── theme.js         # useAppTheme hook
│   └── auth/            # Auth utilities
└── lib/
    └── supabase.ts      # Supabase client
```
