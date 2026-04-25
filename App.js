import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import {
  ensureAnonymousUser,
  getPartnerToken,
  saveMemberPresence,
  syncRoomMembersMap
} from './src/firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    Alert.alert('Real device required', 'Push notifications need a physical device.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    Alert.alert('Permission required', 'Enable notifications to use check-ins.');
    return null;
  }

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId;
  if (!projectId) {
    Alert.alert('Missing project id', 'Set expo.extra.eas.projectId in app.json');
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

async function sendProductPing(toPushToken, senderName) {
  const message = {
    to: toPushToken,
    sound: 'default',
    title: 'New Deal Alert',
    body: `${senderName} spotted a product update in Deal Ping.`,
    data: { type: 'check_in' }
  };

  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(message)
  });

  if (!response.ok) {
    throw new Error('Unable to send push notification.');
  }
}

export default function App() {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [uid, setUid] = useState('');
  const [pushToken, setPushToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);

  const buttonDisabled = useMemo(() => !name.trim() || !roomCode.trim() || loading, [name, roomCode, loading]);

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(() => {});
    return () => subscription.remove();
  }, []);

  const joinRoom = async () => {
    setLoading(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (!token) return;

      const user = await ensureAnonymousUser();
      setUid(user.uid);
      setPushToken(token);

      await saveMemberPresence({
        roomCode: roomCode.trim(),
        uid: user.uid,
        name: name.trim(),
        expoPushToken: token
      });

      await syncRoomMembersMap({
        roomCode: roomCode.trim(),
        uid: user.uid,
        name: name.trim(),
        expoPushToken: token
      });

      setJoined(true);
      Alert.alert('Connected', 'You can now send check-in deal alerts.');
    } catch (error) {
      Alert.alert('Setup failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const sendCheckIn = async () => {
    setLoading(true);
    try {
      await syncRoomMembersMap({
        roomCode: roomCode.trim(),
        uid,
        name: name.trim(),
        expoPushToken: pushToken
      });

      const partnerToken = await getPartnerToken({ roomCode: roomCode.trim(), uid });

      if (!partnerToken) {
        Alert.alert('Waiting for partner', 'Partner is not connected yet.');
        return;
      }

      await sendProductPing(partnerToken, name.trim());
      Alert.alert('Sent', 'Deal alert sent to your partner.');
    } catch (error) {
      Alert.alert('Send failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>Deal Ping</Text>
        <Text style={styles.subtitle}>Shopping app + partner check-in notifications</Text>

        {!joined ? (
          <>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
            />
            <TextInput
              style={styles.input}
              value={roomCode}
              onChangeText={setRoomCode}
              placeholder="Shared room code"
              autoCapitalize="none"
            />
            <Pressable
              onPress={joinRoom}
              style={[styles.button, buttonDisabled && styles.buttonDisabled]}
              disabled={buttonDisabled}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Join</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>Connected as {name.trim()}</Text>
              <Text style={styles.infoText}>Room: {roomCode.trim()}</Text>
            </View>
            <Pressable onPress={sendCheckIn} style={[styles.button, loading && styles.buttonDisabled]} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Send product notification</Text>
              )}
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f3f7ff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1f4db8'
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#506080',
    marginBottom: 22
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccd8f5',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12
  },
  button: {
    marginTop: 8,
    backgroundColor: '#1f4db8',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center'
  },
  buttonDisabled: {
    opacity: 0.65
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16
  },
  infoBox: {
    backgroundColor: '#eef3ff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12
  },
  infoText: {
    color: '#324162',
    fontSize: 14,
    marginBottom: 4
  }
});
