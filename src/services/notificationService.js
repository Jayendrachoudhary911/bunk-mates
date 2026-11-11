// src/services/notificationService.js
import { db, auth } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

/**
 * Creates a generic notification in Firestore 'notifications' collection
 */
export const createNotification = async ({
  uid,
  title,
  message,
  type = "general",
  category = "general",
  link = "",
  metadata = {},
  senderId,
  senderName,
  senderPhoto,
}) => {
  if (!uid) return null;
  const currentUser = auth.currentUser;
  try {
    const docRef = await addDoc(collection(db, "notifications"), {
      uid,
      title: title || "Notification",
      message: message || "",
      content: message || "",
      type,
      category,
      link,
      seen: false,
      createdAt: serverTimestamp(),
      senderId: senderId || currentUser?.uid || "system",
      senderName: senderName || currentUser?.displayName || "BunkMate User",
      senderPhoto: senderPhoto || currentUser?.photoURL || "",
      ...metadata,
    });
    return docRef.id;
  } catch (err) {
    console.warn("Failed creating notification:", err);
    return null;
  }
};

// ==========================================
// TRIPS NOTIFICATIONS
// ==========================================

/**
 * Notify when a new trip is created
 */
export const notifyTripCreated = async (trip, currentUser) => {
  if (!trip) return;
  const tripId = trip.id;
  const tripName = trip.name || trip.title || trip.destination || trip.to || "New Trip";
  const members = Array.isArray(trip.members) ? trip.members : [];

  // 1. Notify creator confirmation
  if (currentUser?.uid) {
    await createNotification({
      uid: currentUser.uid,
      title: "Trip Created",
      message: `Your trip to "${tripName}" has been successfully created.`,
      type: "trip_created",
      category: "trips",
      link: `/trips/${tripId}`,
      metadata: { tripId, tripName },
      senderId: currentUser.uid,
      senderName: currentUser.displayName,
      senderPhoto: currentUser.photoURL,
    });
  }

  // 2. Notify added members
  for (const memberUid of members) {
    if (memberUid && memberUid !== currentUser?.uid) {
      await createNotification({
        uid: memberUid,
        title: "Added to Trip",
        message: `${currentUser?.displayName || "A user"} added you to trip "${tripName}".`,
        type: "trip_member_added",
        category: "trips",
        link: `/trips/${tripId}`,
        metadata: { tripId, tripName },
        senderId: currentUser?.uid,
        senderName: currentUser?.displayName,
        senderPhoto: currentUser?.photoURL,
      });
    }
  }
};

/**
 * Notify a user when they are added as a member
 */
export const notifyTripMemberAdded = async (trip, newMemberUid, currentUser) => {
  if (!trip || !newMemberUid) return;
  const tripId = trip.id;
  const tripName = trip.name || trip.title || trip.destination || trip.to || "Trip";

  await createNotification({
    uid: newMemberUid,
    title: "Added to Trip",
    message: `${currentUser?.displayName || "A user"} added you to trip "${tripName}".`,
    type: "trip_member_added",
    category: "trips",
    link: `/trips/${tripId}`,
    metadata: { tripId, tripName },
    senderId: currentUser?.uid,
    senderName: currentUser?.displayName,
    senderPhoto: currentUser?.photoURL,
  });
};

/**
 * Notify members when a trip checklist item is added or updated
 */
export const notifyTripChecklist = async (trip, itemText, currentUser, action = "added") => {
  if (!trip) return;
  const tripId = trip.id;
  const tripName = trip.name || trip.title || trip.destination || trip.to || "Trip";
  const members = Array.isArray(trip.members) ? trip.members : [currentUser?.uid].filter(Boolean);

  for (const mUid of members) {
    if (mUid && mUid !== currentUser?.uid) {
      await createNotification({
        uid: mUid,
        title: "Checklist Updated",
        message: `${currentUser?.displayName || "A member"} ${action} task: "${itemText}" in "${tripName}".`,
        type: "checklist",
        category: "trips",
        link: `/trips/${tripId}`,
        metadata: { tripId, tripName, itemText, action },
        senderId: currentUser?.uid,
        senderName: currentUser?.displayName,
        senderPhoto: currentUser?.photoURL,
      });
    }
  }
};

/**
 * Notify members when a trip timeline item is added or updated
 */
export const notifyTripTimeline = async (trip, eventTitle, currentUser, action = "added") => {
  if (!trip) return;
  const tripId = trip.id;
  const tripName = trip.name || trip.title || trip.destination || trip.to || "Trip";
  const members = Array.isArray(trip.members) ? trip.members : [currentUser?.uid].filter(Boolean);

  for (const mUid of members) {
    if (mUid && mUid !== currentUser?.uid) {
      await createNotification({
        uid: mUid,
        title: "Timeline Updated",
        message: `${currentUser?.displayName || "A member"} ${action} timeline event: "${eventTitle}" in "${tripName}".`,
        type: "timeline",
        category: "trips",
        link: `/trips/${tripId}`,
        metadata: { tripId, tripName, eventTitle, action },
        senderId: currentUser?.uid,
        senderName: currentUser?.displayName,
        senderPhoto: currentUser?.photoURL,
      });
    }
  }
};

/**
 * Notify members when a trip status changes (started / completed)
 */
export const notifyTripStatus = async (trip, status, currentUser) => {
  if (!trip) return;
  const tripId = trip.id;
  const tripName = trip.name || trip.title || trip.destination || trip.to || "Trip";
  const members = Array.isArray(trip.members) ? trip.members : [currentUser?.uid].filter(Boolean);

  const isStarted = status === "started" || status === "ongoing";
  const isCompleted = status === "completed" || status === "past";
  const notifType = isStarted ? "trip_started" : isCompleted ? "trip_completed" : "trip";
  const statusTitle = isStarted ? "Trip Started" : isCompleted ? "Trip Completed" : "Trip Status Update";
  const statusMsg = `Trip "${tripName}" has ${isStarted ? "officially started!" : isCompleted ? "been completed!" : `been marked as ${status}.`}`;

  for (const mUid of members) {
    await createNotification({
      uid: mUid,
      title: statusTitle,
      message: statusMsg,
      type: notifType,
      category: "trips",
      link: `/trips/${tripId}`,
      metadata: { tripId, tripName, status },
      senderId: currentUser?.uid,
      senderName: currentUser?.displayName,
      senderPhoto: currentUser?.photoURL,
    });
  }
};

// ==========================================
// NOTES NOTIFICATIONS
// ==========================================

/**
 * Notify when a note is created
 */
export const notifyNoteCreated = async (note, currentUser) => {
  if (!note || !currentUser?.uid) return;
  const noteId = note.id;
  const noteTitle = note.title?.trim() || "Untitled Note";

  await createNotification({
    uid: currentUser.uid,
    title: "Note Created",
    message: `Note "${noteTitle}" created successfully.`,
    type: "note_created",
    category: "notes",
    link: `/notes/${noteId}`,
    metadata: { noteId, noteTitle },
    senderId: currentUser.uid,
    senderName: currentUser.displayName,
    senderPhoto: currentUser.photoURL,
  });
};

/**
 * Notify when a note is shared with a collaborator
 */
export const notifyNoteShared = async (note, recipientUid, currentUser) => {
  if (!note || !recipientUid) return;
  const noteId = note.id;
  const noteTitle = note.title?.trim() || "Untitled Note";

  await createNotification({
    uid: recipientUid,
    title: "Note Shared with You",
    message: `${currentUser?.displayName || "A user"} shared note "${noteTitle}" with you.`,
    type: "note_shared",
    category: "notes",
    link: `/notes/${noteId}`,
    metadata: { noteId, noteTitle },
    senderId: currentUser?.uid,
    senderName: currentUser?.displayName,
    senderPhoto: currentUser?.photoURL,
  });
};

/**
 * Notify note collaborators when a note is updated
 */
export const notifyNoteUpdated = async (note, currentUser) => {
  if (!note) return;
  const noteId = note.id;
  const noteTitle = note.title?.trim() || "Untitled Note";
  const collaborators = Array.isArray(note.sharedWith) ? note.sharedWith : [];

  for (const cUid of collaborators) {
    if (cUid && cUid !== currentUser?.uid) {
      await createNotification({
        uid: cUid,
        title: "Note Updated",
        message: `${currentUser?.displayName || "A collaborator"} updated note "${noteTitle}".`,
        type: "note_updated",
        category: "notes",
        link: `/notes/${noteId}`,
        metadata: { noteId, noteTitle },
        senderId: currentUser?.uid,
        senderName: currentUser?.displayName,
        senderPhoto: currentUser?.photoURL,
      });
    }
  }
};

/**
 * Notify when a note is pinned / unpinned
 */
export const notifyNotePinned = async (note, currentUser, isPinned) => {
  if (!note || !currentUser?.uid) return;
  const noteId = note.id;
  const noteTitle = note.title?.trim() || "Untitled Note";

  await createNotification({
    uid: currentUser.uid,
    title: isPinned ? "Note Pinned" : "Note Unpinned",
    message: `Note "${noteTitle}" was ${isPinned ? "pinned to top" : "unpinned"}.`,
    type: "note_pinned",
    category: "notes",
    link: `/notes/${noteId}`,
    metadata: { noteId, noteTitle, isPinned },
    senderId: currentUser.uid,
    senderName: currentUser.displayName,
    senderPhoto: currentUser.photoURL,
  });
};

const notificationService = {
  createNotification,
  notifyTripCreated,
  notifyTripMemberAdded,
  notifyTripChecklist,
  notifyTripTimeline,
  notifyTripStatus,
  notifyNoteCreated,
  notifyNoteShared,
  notifyNoteUpdated,
  notifyNotePinned,
};

export default notificationService;
