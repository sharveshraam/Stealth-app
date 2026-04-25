import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'REPLACE_ME',
  authDomain: 'REPLACE_ME.firebaseapp.com',
  projectId: 'REPLACE_ME',
  storageBucket: 'REPLACE_ME.appspot.com',
  messagingSenderId: 'REPLACE_ME',
  appId: 'REPLACE_ME'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export async function ensureAnonymousUser() {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  return auth.currentUser;
}

export async function saveMemberPresence({ roomCode, uid, name, expoPushToken }) {
  const memberRef = doc(db, 'rooms', roomCode, 'members', uid);
  await setDoc(
    memberRef,
    {
      name,
      expoPushToken,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function getPartnerToken({ roomCode, uid }) {
  const membersRef = doc(db, 'rooms', roomCode);
  const roomSnap = await getDoc(membersRef);
  if (!roomSnap.exists()) {
    return null;
  }

  const members = roomSnap.data().members || {};
  const partnerId = Object.keys(members).find((id) => id !== uid);
  if (!partnerId) {
    return null;
  }
  return members[partnerId].expoPushToken || null;
}

export async function syncRoomMembersMap({ roomCode, uid, name, expoPushToken }) {
  const roomRef = doc(db, 'rooms', roomCode);
  const roomSnap = await getDoc(roomRef);
  const members = roomSnap.exists() ? roomSnap.data().members || {} : {};

  members[uid] = {
    name,
    expoPushToken,
    updatedAt: new Date().toISOString()
  };

  await setDoc(
    roomRef,
    {
      members,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}
