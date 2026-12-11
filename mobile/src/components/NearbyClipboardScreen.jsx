import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Check,
  ClipboardCopy,
  Copy,
  Crown,
  Laptop,
  Link,
  LockKeyhole,
  QrCode,
  Radio,
  ScanLine,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wifi,
  X,
} from "lucide-react-native";
import { useNearbyClipboard } from "../clipboard/NearbyClipboardProvider";
import { useAppTheme } from "../theme/ThemeProvider";
import { useAuthStore } from "../store/auth";

const ago = (value) => {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(value).toLocaleDateString();
};

export function NearbyClipboardScreen({ navigation }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const bridge = useNearbyClipboard();
  const session = useAuthStore((state) => state.session);
  const [scanner, setScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [notice, setNotice] = useState(null);
  const [permission, requestPermission] = useCameraPermissions();

  const run = async (action, success) => {
    try {
      await action();
      if (success) setNotice({ title: success, message: "The action completed successfully." });
    } catch (error) {
      setNotice({
        title: "Could not complete that action",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };
  const openScanner = async () => {
    const current = permission?.granted ? permission : await requestPermission();
    if (!current.granted) {
      return setNotice({
        title: "Camera permission needed",
        message: "Allow camera access so EchoNotes can scan the pairing QR displayed by the Windows bridge.",
      });
    }
    setScanned(false);
    setScanner(true);
  };
  const onScan = ({ data }) => {
    if (scanned) return;
    setScanned(true);
    setScanner(false);
    void run(() => bridge.pairFromQr(data));
  };

  const connected = bridge.status.state === "connected";
  const activePeer = bridge.peers.find((peer) => bridge.status.message.includes(peer.name));
  if (!bridge.entitlement.ready) {
    return (
      <SafeAreaView style={styles.page}>
        <ClipboardHeader navigation={navigation} styles={styles} colors={colors} connected={false} />
        <View style={styles.gateLoading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.dialogText}>Checking your plan…</Text>
        </View>
      </SafeAreaView>
    );
  }
  if (!bridge.entitlement.isPro) {
    return (
      <SafeAreaView style={styles.page}>
        <ClipboardHeader navigation={navigation} styles={styles} colors={colors} connected={false} />
        <ScrollView contentContainerStyle={styles.gateContent}>
          <View style={styles.gateHero}>
            <View style={styles.gateLock}>
              <LockKeyhole color={colors.accentText} size={30} />
            </View>
            <View style={styles.proBadge}>
              <Crown color={colors.accentText} size={13} />
              <Text style={styles.proBadgeText}>ECHONOTES PRO</Text>
            </View>
            <Text style={styles.gateTitle}>Clipboard Sync is a Pro feature</Text>
            <Text style={styles.gateLead}>
              Copy text, links and code on your phone and paste them on your Windows PC through local Wi-Fi or hotspot—without using the internet.
            </Text>
            <View style={styles.gateFeatures}>
              <GateFeature styles={styles} colors={colors} text="Encrypted phone-to-PC clipboard transfer" />
              <GateFeature styles={styles} colors={colors} text="Works locally without Supabase or mobile data" />
              <GateFeature styles={styles} colors={colors} text="Trusted devices and local clipboard history" />
            </View>
            <Pressable style={styles.primaryButton} onPress={() => navigation.navigate(session ? "Billing" : "Login")}>
              <Text style={styles.primaryText}>{session ? "Upgrade to Pro" : "Sign in to upgrade"}</Text>
            </Pressable>
            <Text style={styles.gateNote}>
              The Clipboard Sync screen remains available on Basic, but connecting and transferring require Pro.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.page}>
      <ClipboardHeader navigation={navigation} styles={styles} colors={colors} connected={connected} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Copy color={colors.accentText} size={27} />
          </View>
          <View style={styles.badge}>
            <Radio color={colors.info} size={12} />
            <Text style={styles.badgeText}>LOCAL · ENCRYPTED</Text>
          </View>
          <Text style={styles.title}>Copy here. Paste there.</Text>
          <Text style={styles.lead}>
            Share text, links and code with your Windows PC through the same Wi-Fi or hotspot. Internet and Supabase are not involved.
          </Text>
        </View>

        <View style={styles.statusCard}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: connected
                  ? colors.success
                  : bridge.status.state === "error"
                    ? colors.danger
                    : colors.muted,
              },
            ]}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.value}>{connected ? "Nearby clipboard connected" : "Nearby clipboard not connected"}</Text>
            <Text style={styles.small}>{bridge.status.message}</Text>
          </View>
          {bridge.status.state === "connecting" && <ActivityIndicator color={colors.primary} size="small" />}
          <Text style={[styles.local, connected && { color: colors.success }]}>
            {connected ? "LOCAL" : bridge.status.state.toUpperCase()}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Pair or reconnect</Text>
        <View style={styles.actions}>
          <Pressable style={styles.action} onPress={openScanner}>
            <View style={styles.actionIcon}>
              <ScanLine color={colors.accentText} size={22} />
            </View>
            <Text style={styles.actionTitle}>Scan PC QR</Text>
            <Text style={styles.actionText}>Open Pair a device in the Windows bridge, then scan its code.</Text>
          </Pressable>
          <Pressable
            style={[styles.action, !connected && styles.disabledAction]}
            disabled={!connected}
            onPress={() => run(bridge.sendCurrentClipboard, "Clipboard sent")}
          >
            <View style={styles.actionIcon}>
              <Send color={connected ? colors.accentText : colors.muted} size={22} />
            </View>
            <Text style={styles.actionTitle}>Send clipboard</Text>
            <Text style={styles.actionText}>Send the text currently copied on this phone to the connected PC.</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Nearby settings</Text>
        <View style={styles.group}>
          <Setting
            styles={styles}
            title="Enable nearby clipboard"
            text="Maintain a local connection with your trusted PC."
            value={bridge.settings.enabled}
            onChange={(enabled) => bridge.updateSettings({ enabled })}
            colors={colors}
          />
          <Setting
            styles={styles}
            title="Send copied text automatically"
            text="While EchoNotes is open, new copied text is sent to the connected PC."
            value={bridge.settings.autoSend}
            onChange={(autoSend) => bridge.updateSettings({ autoSend })}
            colors={colors}
          />
          <Setting
            styles={styles}
            title="Auto-copy received text"
            text="Otherwise received items wait below until you tap Copy."
            value={bridge.settings.autoCopy}
            onChange={(autoCopy) => bridge.updateSettings({ autoCopy })}
            colors={colors}
            last
          />
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Trusted PCs</Text>
          {connected && (
            <Pressable onPress={bridge.disconnect}>
              <Text style={styles.disconnect}>Disconnect</Text>
            </Pressable>
          )}
        </View>
        {bridge.peers.length ? (
          <View style={styles.devices}>
            {bridge.peers.map((peer) => (
              <View style={styles.device} key={peer.id}>
                <View style={styles.deviceIcon}>
                  <Laptop color={colors.accentText} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.value}>{peer.name}</Text>
                  <Text style={styles.small}>
                    {peer.endpoint}
                    {activePeer?.id === peer.id && connected ? " · Connected" : " · Trusted"}
                  </Text>
                </View>
                <Pressable style={styles.smallButton} onPress={() => bridge.connectPeer(peer)}>
                  <Link color={colors.info} size={17} />
                </Pressable>
                <Pressable style={styles.smallButton} onPress={() => run(() => bridge.removePeer(peer.id))}>
                  <Trash2 color={colors.danger} size={17} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Empty
            styles={styles}
            colors={colors}
            icon={Laptop}
            title="No trusted PC yet"
            text="Install and open EchoNotes Desktop Bridge, choose Pair a device, then scan its QR here."
          />
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent clipboard</Text>
          {bridge.history.length > 0 && (
            <Pressable onPress={() => run(bridge.clearHistory)}>
              <Text style={styles.clear}>Clear</Text>
            </Pressable>
          )}
        </View>
        {bridge.history.length ? (
          <View style={styles.history}>
            {bridge.history.map((item) => (
              <View style={styles.historyItem} key={item.id}>
                <View style={styles.historyIcon}>
                  {item.direction === "received" ? (
                    <Smartphone color={colors.accentText} size={17} />
                  ) : (
                    <Send color={colors.accentText} size={17} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.clipText} numberOfLines={3}>
                    {item.content}
                  </Text>
                  <Text style={styles.small}>
                    {item.direction === "received" ? `From ${item.sourceName}` : "Sent from this phone"} · {ago(item.createdAt)}
                  </Text>
                </View>
                <Pressable style={styles.smallButton} onPress={() => run(() => bridge.copyItem(item), "Copied")}>
                  <ClipboardCopy color={colors.accentText} size={17} />
                </Pressable>
                <Pressable style={styles.smallButton} onPress={() => run(() => bridge.removeHistory(item.id))}>
                  <X color={colors.muted} size={17} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Empty
            styles={styles}
            colors={colors}
            icon={Copy}
            title="Nothing transferred yet"
            text="Recent clipboard text from trusted devices will remain locally on this phone."
          />
        )}

        <View style={styles.privacy}>
          <ShieldCheck color={colors.success} size={21} />
          <View style={{ flex: 1 }}>
            <Text style={styles.value}>Private by design</Text>
            <Text style={styles.small}>
              Pairing keys are stored in Android secure storage. Clipboard content is encrypted before it leaves either device.
            </Text>
          </View>
        </View>
        <Text style={styles.limitNote}>
          Android allows automatic clipboard monitoring while EchoNotes is active. Reopen the app to reconnect after Android suspends it in the background.
        </Text>
      </ScrollView>

      <Modal visible={scanner} animationType="slide" onRequestClose={() => setScanner(false)}>
        <View style={styles.scannerPage}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={scanned ? undefined : onScan}
          />
          <SafeAreaView style={styles.scannerOverlay}>
            <View style={styles.scannerTop}>
              <View>
                <Text style={styles.scannerTitle}>Scan Windows bridge</Text>
                <Text style={styles.scannerLead}>Keep the QR inside the frame</Text>
              </View>
              <Pressable style={styles.scannerClose} onPress={() => setScanner(false)}>
                <X color="#f5f2eb" />
              </Pressable>
            </View>
            <View style={styles.scanFrame} />
            <Text style={styles.scannerHelp}>Both devices must use the same Wi-Fi or hotspot.</Text>
          </SafeAreaView>
        </View>
      </Modal>
      <PairingModal pairing={bridge.pairing} close={() => bridge.setPairing(null)} styles={styles} colors={colors} />
      <Notice notice={notice} close={() => setNotice(null)} styles={styles} colors={colors} />
    </SafeAreaView>
  );
}

function ClipboardHeader({ navigation, styles, colors, connected }) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.iconButton} onPress={() => navigation.goBack()}>
        <ArrowLeft color={colors.text} size={22} />
      </Pressable>
      <View style={styles.headerCopy}>
        <Text style={styles.headerTitle}>Clipboard sync</Text>
        <Text style={styles.headerLead}>Private nearby sharing</Text>
      </View>
      <View style={[styles.liveDot, { backgroundColor: connected ? colors.success : colors.muted }]} />
    </View>
  );
}

function GateFeature({ styles, colors, text }) {
  return (
    <View style={styles.gateFeature}>
      <View style={styles.gateCheck}>
        <Check color={colors.success} size={14} />
      </View>
      <Text style={styles.gateFeatureText}>{text}</Text>
    </View>
  );
}

function Setting({ styles, colors, title, text, value, onChange, last }) {
  return (
    <View style={[styles.setting, last && { borderBottomWidth: 0 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.value}>{title}</Text>
        <Text style={styles.small}>{text}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={value ? colors.primaryText : colors.surface}
      />
    </View>
  );
}

function Empty({ styles, colors, icon: Icon, title, text }) {
  return (
    <View style={styles.empty}>
      <Icon color={colors.muted} size={26} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.smallCenter}>{text}</Text>
    </View>
  );
}

function PairingModal({ pairing, close, styles, colors }) {
  if (!pairing) return null;
  const done = pairing.state === "approved";
  const failed = pairing.state === "error";
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View style={styles.shade}>
        <View style={styles.dialog}>
          <View style={[styles.dialogIcon, done && { backgroundColor: colors.success + "20" }]}>
            {done ? <Check color={colors.success} /> : failed ? <X color={colors.danger} /> : <QrCode color={colors.accentText} />}
          </View>
          <Text style={styles.dialogTitle}>
            {pairing.state === "confirm"
              ? "Compare the pairing code"
              : done
                ? "PC connected"
                : failed
                  ? "Pairing failed"
                  : "Connecting to your PC"}
          </Text>
          {pairing.state === "confirm" && (
            <>
              <Text style={styles.dialogText}>Confirm this same code in EchoNotes Desktop Bridge.</Text>
              <Text style={styles.code}>{pairing.code}</Text>
              <View style={styles.waiting}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.small}>Waiting for approval on {pairing.peer.name}…</Text>
              </View>
            </>
          )}
          {pairing.state === "connecting" && (
            <View style={styles.waiting}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.dialogText}>Opening a private local connection…</Text>
            </View>
          )}
          {done && <Text style={styles.dialogText}>{pairing.peer.name} is now trusted. Clipboard sync is active while EchoNotes is open.</Text>}
          {failed && <Text style={styles.dialogText}>{pairing.error}</Text>}
          {(done || failed) && (
            <Pressable style={styles.primaryButton} onPress={close}>
              <Text style={styles.primaryText}>{failed ? "Try again" : "Done"}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Notice({ notice, close, styles, colors }) {
  if (!notice) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View style={styles.shade}>
        <View style={styles.dialog}>
          <View style={styles.dialogIcon}>
            <Radio color={colors.accentText} />
          </View>
          <Text style={styles.dialogTitle}>{notice.title}</Text>
          <Text style={styles.dialogText}>{notice.message}</Text>
          <Pressable style={styles.primaryButton} onPress={close}>
            <Text style={styles.primaryText}>Got it</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(c) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: c.background },
    header: {
      minHeight: 62,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      borderBottomWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    headerCopy: { flex: 1, marginLeft: 12 },
    headerTitle: { color: c.text, fontSize: 18, fontWeight: "700" },
    headerLead: { color: c.muted, fontSize: 11, marginTop: 2 },
    liveDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
    content: { padding: 18, paddingBottom: 90 },
    hero: {
      alignItems: "center",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      paddingHorizontal: 20,
      paddingVertical: 24,
    },
    heroIcon: {
      width: 60,
      height: 60,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.raised,
      marginBottom: 12,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: 8,
      backgroundColor: c.raised,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    badgeText: { color: c.info, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
    title: {
      color: c.text,
      fontSize: 22,
      fontWeight: "800",
      letterSpacing: -0.4,
      textAlign: "center",
      marginTop: 12,
    },
    lead: { color: c.muted, fontSize: 13.5, lineHeight: 20, textAlign: "center", marginTop: 8 },
    statusCard: {
      minHeight: 74,
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      paddingHorizontal: 14,
      marginTop: 14,
    },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    value: { color: c.text, fontSize: 14, fontWeight: "700" },
    small: { color: c.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
    local: { color: c.muted, fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
    sectionTitle: {
      color: c.text,
      fontSize: 13,
      fontWeight: "700",
      letterSpacing: 0.4,
      marginTop: 22,
      marginBottom: 10,
    },
    sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    disconnect: { color: c.warning, fontSize: 12, fontWeight: "700", marginTop: 14 },
    clear: { color: c.danger, fontSize: 12, fontWeight: "700", marginTop: 14 },
    actions: { flexDirection: "row", gap: 10 },
    action: {
      flex: 1,
      minHeight: 156,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 15,
    },
    disabledAction: { opacity: 0.55 },
    actionIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
      marginBottom: 12,
    },
    actionTitle: { color: c.text, fontSize: 15, fontWeight: "700" },
    actionText: { color: c.muted, fontSize: 12, lineHeight: 17, marginTop: 6 },
    group: {
      overflow: "hidden",
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    setting: {
      minHeight: 80,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    devices: { gap: 9 },
    device: {
      minHeight: 72,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 12,
    },
    deviceIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    smallButton: {
      width: 40,
      height: 40,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.raised,
    },
    history: { gap: 8 },
    historyItem: {
      minHeight: 78,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 12,
    },
    historyIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    clipText: { color: c.text, fontSize: 13, lineHeight: 18 },
    empty: {
      alignItems: "center",
      borderRadius: 14,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 20,
    },
    emptyTitle: { color: c.text, fontSize: 15, fontWeight: "700", marginTop: 10, marginBottom: 4 },
    smallCenter: { color: c.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    privacy: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 11,
      borderRadius: 14,
      backgroundColor: c.success + "14",
      borderWidth: 1,
      borderColor: c.success + "35",
      padding: 14,
      marginTop: 20,
    },
    limitNote: {
      color: c.muted,
      fontSize: 11,
      lineHeight: 16,
      textAlign: "center",
      marginTop: 14,
      paddingHorizontal: 8,
    },
    scannerPage: { flex: 1, backgroundColor: "#000" },
    scannerOverlay: { flex: 1, justifyContent: "space-between", padding: 20, backgroundColor: "rgba(0,0,0,.28)" },
    scannerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    scannerTitle: { color: "#f5f2eb", fontSize: 20, fontWeight: "800" },
    scannerLead: { color: "rgba(245,242,235,.75)", fontSize: 12, marginTop: 4 },
    scannerClose: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(37,37,34,.8)",
    },
    scanFrame: {
      width: 245,
      height: 245,
      alignSelf: "center",
      borderRadius: 24,
      borderWidth: 2,
      borderColor: c.primary,
      backgroundColor: "transparent",
    },
    scannerHelp: {
      color: "#f5f2eb",
      fontSize: 12,
      lineHeight: 18,
      textAlign: "center",
      backgroundColor: "rgba(37,37,34,.82)",
      borderRadius: 12,
      padding: 12,
      marginBottom: 15,
    },
    shade: { flex: 1, alignItems: "center", justifyContent: "center", padding: 22, backgroundColor: "rgba(0,0,0,.68)" },
    dialog: {
      width: "100%",
      maxWidth: 420,
      alignItems: "center",
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 22,
    },
    dialogIcon: {
      width: 52,
      height: 52,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    dialogTitle: { color: c.text, fontSize: 20, fontWeight: "800", textAlign: "center", marginTop: 13 },
    dialogText: { color: c.muted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 8 },
    code: {
      color: c.text,
      fontSize: 36,
      fontWeight: "800",
      letterSpacing: 7,
      marginVertical: 18,
      fontVariant: ["tabular-nums"],
    },
    waiting: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 13 },
    primaryButton: {
      width: "100%",
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: c.primary,
      marginTop: 20,
    },
    primaryText: { color: c.primaryText, fontSize: 14, fontWeight: "700" },
    gateLoading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 24 },
    gateContent: { flexGrow: 1, justifyContent: "center", padding: 20, paddingBottom: 60 },
    gateHero: {
      alignItems: "center",
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 24,
    },
    gateLock: {
      width: 64,
      height: 64,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
      borderWidth: 1,
      borderColor: c.border,
    },
    proBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: 8,
      backgroundColor: c.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      marginTop: 16,
    },
    proBadgeText: { color: c.accentText, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
    gateTitle: { color: c.text, fontSize: 22, fontWeight: "800", textAlign: "center", marginTop: 14 },
    gateLead: { color: c.muted, fontSize: 13.5, lineHeight: 20, textAlign: "center", marginTop: 9 },
    gateFeatures: { alignSelf: "stretch", gap: 11, marginTop: 22 },
    gateFeature: { flexDirection: "row", alignItems: "center", gap: 10 },
    gateCheck: {
      width: 24,
      height: 24,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.success + "18",
    },
    gateFeatureText: { flex: 1, color: c.text, fontSize: 13, lineHeight: 19, fontWeight: "600" },
    gateNote: { color: c.muted, fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: 13 },
  });
}
