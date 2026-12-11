import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, FileText, Star } from "lucide-react-native";
import { useAppTheme } from "../theme/ThemeProvider";

export function NotesList({
  notes,
  empty = "No notes yet",
  onOpen,
  selectedIds = [],
  onToggleSelection,
}) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  return (
    <FlatList
      data={notes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={notes.length ? styles.list : styles.empty}
      ListEmptyComponent={
        <View style={{ alignItems: "center", paddingHorizontal: 24 }}>
          <FileText color={colors.muted} size={34} />
          <Text style={styles.emptyText}>{empty}</Text>
        </View>
      }
      renderItem={({ item }) => {
        const selected = selectedIds.includes(item.id);
        const selecting = selectedIds.length > 0;
        const tags = (item.tags ?? []).slice(0, 2);
        return (
          <Pressable
            onLongPress={() => !item.is_system && onToggleSelection?.(item)}
            onPress={() =>
              selecting && !item.is_system
                ? onToggleSelection?.(item)
                : onOpen?.(item)
            }
            style={[styles.card, selected && styles.selectedCard]}
          >
            {selecting && (
              <View
                style={[
                  styles.selectionCircle,
                  selected && styles.selectionCircleActive,
                ]}
              >
                {selected && <Check size={13} color={colors.primaryText} />}
              </View>
            )}
            <View style={{ flex: 1 }}>
              <View style={styles.titleLine}>
                <Text numberOfLines={1} style={styles.title}>
                  {item.title || "Untitled Note"}
                </Text>
                {item.is_welcome ? (
                  <Text style={styles.guideLabel}>GUIDE</Text>
                ) : (
                  item.is_favorite && (
                    <Star size={15} color={colors.primary} fill={colors.primary} />
                  )
                )}
              </View>
              <Text numberOfLines={2} style={styles.preview}>
                {item.content || "Start writing…"}
              </Text>
              <Text numberOfLines={1} style={styles.meta}>
                {item.is_welcome
                  ? "Always here"
                  : new Date(item.updated_at).toLocaleDateString()}
                {tags.length > 0 && (
                  <Text style={styles.tags}>
                    {" · "}
                    {tags.map((tag) => `#${tag}`).join(" ")}
                  </Text>
                )}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    list: { padding: 16, paddingBottom: 112, gap: 10 },
    empty: { flexGrow: 1, justifyContent: "center" },
    emptyText: { color: colors.muted, marginTop: 12, fontSize: 14 },
    card: {
      flexDirection: "row",
      gap: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 15,
    },
    selectedCard: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    selectionCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 2,
    },
    selectionCircleActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    titleLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    title: {
      flex: 1,
      color: colors.text,
      fontWeight: "700",
      fontSize: 15.5,
    },
    guideLabel: {
      color: colors.brown,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.8,
    },
    preview: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 19,
      marginTop: 5,
    },
    meta: {
      color: colors.muted,
      fontSize: 11.5,
      marginTop: 9,
      fontVariant: ["tabular-nums"],
    },
    tags: {
      color: colors.accentText,
      fontWeight: "600",
    },
  });
