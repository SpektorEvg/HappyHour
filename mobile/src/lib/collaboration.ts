import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type QuerySnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";

export type CollaborationRole = "artist" | "venue";

export interface CollaborationProfile {
  id?: string;
  uid: string;
  name: string;
  role: CollaborationRole;
  bio: string;
  genres: string[];
  portfolioUrl: string;
  venueName: string;
  district: string;
}

export interface Opportunity {
  id: string;
  venueUid: string;
  venueName: string;
  title: string;
  description: string;
  district: string;
  eventDate: string;
  createdAt: { toMillis?: () => number } | null;
}

export interface Conversation {
  id: string;
  artistUid: string;
  venueUid: string;
  artistName: string;
  venueName: string;
  subject: string;
  lastMessage: string;
  lastMessageAt: { toMillis?: () => number } | null;
}

export interface ConversationMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: { toMillis?: () => number } | null;
}

const requireDb = (): Firestore => {
  if (!db) throw new Error("Firebase is not configured.");
  return db;
};

const mapSnapshot = <T extends { id?: string }>(
  snapshot: QuerySnapshot<DocumentData>,
): T[] => snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }) as T);

export async function getProfile(uid: string): Promise<CollaborationProfile | null> {
  const snapshot = await getDoc(doc(requireDb(), "profiles", uid));
  return snapshot.exists()
    ? ({ uid: snapshot.id, ...snapshot.data() } as CollaborationProfile)
    : null;
}

export async function saveProfile(
  profile: Omit<CollaborationProfile, "uid">,
  uid: string,
): Promise<void> {
  const database = requireDb();
  const profileRef = doc(database, "profiles", uid);
  const existing = await getDoc(profileRef);
  await setDoc(
    profileRef,
    {
      ...profile,
      uid,
      ...(!existing.exists() ? { createdAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export function listenProfiles(
  role: CollaborationRole,
  onChange: (profiles: CollaborationProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const profilesQuery = query(
    collection(requireDb(), "profiles"),
    where("role", "==", role),
  );
  return onSnapshot(
    profilesQuery,
    (snapshot) => onChange(mapSnapshot<CollaborationProfile>(snapshot)),
    onError,
  );
}

export function listenOpportunities(
  onChange: (opportunities: Opportunity[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(requireDb(), "opportunities"),
    (snapshot) => {
      const opportunities = mapSnapshot<Opportunity>(snapshot);
      opportunities.sort(
        (a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
      );
      onChange(opportunities);
    },
    onError,
  );
}

export async function publishOpportunity(
  opportunity: Omit<Opportunity, "id" | "createdAt" | "venueUid">,
  venueUid: string,
): Promise<void> {
  await addDoc(collection(requireDb(), "opportunities"), {
    ...opportunity,
    venueUid,
    status: "open",
    createdAt: serverTimestamp(),
  });
}

export function listenConversations(
  uid: string,
  onChange: (conversations: Conversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(
      collection(requireDb(), "conversations"),
      where("participantIds", "array-contains", uid),
    ),
    (snapshot) => {
      const conversations = mapSnapshot<Conversation>(snapshot);
      conversations.sort(
        (a, b) =>
          (b.lastMessageAt?.toMillis?.() ?? 0) -
          (a.lastMessageAt?.toMillis?.() ?? 0),
      );
      onChange(conversations);
    },
    onError,
  );
}

export async function startConversation({
  artist,
  venue,
  subject,
}: {
  artist: CollaborationProfile;
  venue: CollaborationProfile;
  subject: string;
}): Promise<string> {
  if (artist.role !== "artist" || venue.role !== "venue") {
    throw new Error("A conversation must be between an artist and a venue.");
  }
  const conversationId = `${artist.uid}_${venue.uid}`;
  const conversationRef = doc(requireDb(), "conversations", conversationId);
  const existing = await getDoc(conversationRef);
  if (!existing.exists()) {
    await setDoc(conversationRef, {
      artistUid: artist.uid,
      venueUid: venue.uid,
      artistName: artist.name,
      venueName: venue.venueName || venue.name,
      subject: subject.trim().slice(0, 120),
      participantIds: [artist.uid, venue.uid],
      lastMessage: "",
      createdAt: serverTimestamp(),
      lastMessageAt: serverTimestamp(),
    });
  }
  return conversationId;
}

export function listenMessages(
  conversationId: string,
  onChange: (messages: ConversationMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(requireDb(), "conversations", conversationId, "messages"),
    (snapshot) => {
      const messages = mapSnapshot<ConversationMessage>(snapshot);
      messages.sort(
        (a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0),
      );
      onChange(messages);
    },
    onError,
  );
}

export async function sendConversationMessage({
  conversationId,
  senderId,
  senderName,
  text,
}: {
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText || cleanText.length > 2000) {
    throw new Error("Messages must contain between 1 and 2000 characters.");
  }

  const database = requireDb();
  const messageRef = doc(collection(database, "conversations", conversationId, "messages"));
  const conversationRef = doc(database, "conversations", conversationId);
  const batch = writeBatch(database);
  batch.set(messageRef, {
    senderId,
    senderName: senderName.slice(0, 100),
    text: cleanText,
    createdAt: serverTimestamp(),
  });
  batch.update(conversationRef, {
    lastMessage: cleanText.slice(0, 200),
    lastMessageAt: serverTimestamp(),
  });
  await batch.commit();
}
