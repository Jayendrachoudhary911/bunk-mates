# BunkMate: Real-Time Architecture, Features & Operational Workflow
## Chats & Trips Ecosystems

> **Scope**: In-depth feature breakdown and real-time database synchronization architecture for the **Chats** and **Trips** pages.  
> **Database**: Google Cloud Firestore (Real-time NoSQL).  
> **State Architecture**: Reactive streaming via Firestore snapshots (`onSnapshot`) directly driving React state and UI re-renders — strictly operating without client-side `localStorage` data persistence.

---

## 1. Architectural Overview: Real-Time Database Streaming

In BunkMate, both the **Chats** and **Trips** ecosystems operate on a pure **Reactive Database Streaming Model**. Instead of storing entity lists, message histories, or trip details inside browser `localStorage`, all application state is derived directly from live Firestore subscriptions.

```mermaid
flowchart LR
    subgraph Cloud Firestore
        FS_CHATS[("chats / groupChats\nmessages")]
        FS_TRIPS[("trips\nsubcollections")]
        FS_USERS[("users\ncallHistory / profiles")]
    end

    subgraph Client Application
        subgraph Real-Time Listeners
            L1["onSnapshot() Messages & Typing"]
            L2["onSnapshot() Trips & Timeline"]
            L3["onSnapshot() Budgets & Members"]
        end

        subgraph React State
            S1["setMessages(), setUnreadCounts()"]
            S2["setTrips(), setTimeline()"]
            S3["setBudget(), setMemberProfiles()"]
        end

        subgraph View Layer
            UI1["Chats Page & Chatroom Screen"]
            UI2["Trips Page & Trip Details Screen"]
        end
    end

    FS_CHATS -->|Push Updates| L1 --> S1 --> UI1
    FS_TRIPS -->|Push Updates| L2 --> S2 --> UI2
    FS_USERS -->|Push Updates| L3 --> S3 --> UI1 & UI2

    UI1 -.->|addDoc / updateDoc| FS_CHATS
    UI2 -.->|setDoc / updateDoc| FS_TRIPS
```

### Key Principles:
1. **Zero Client Storage Persistence**: The application avoids holding local copies in `localStorage`. Every time a user opens a screen, changes a filter, or receives new messages/itinerary changes, the UI reacts immediately to Firestore snapshot diffs.
2. **Instant Live Synchronization**: Bi-directional data flow ensures that changes made by any collaborator (e.g., adding an expense, checking off a packing list item, sending a chat message, updating an arrival time) appear instantly on all participants' screens.
3. **Optimistic UI Feedback with Real-Time Reconciliation**: Transient local React states provide fluid typing feedback while the Firestore server timestamp and write confirmation stream back into the state tree.

---

## 2. Chats Ecosystem: Real-Time Features & Mechanics

The Chats system comprises the main inbox feed ([`src/pages/Chats.js`](file:///d:/BunkMate/bunk-mates/src/pages/Chats.js)), the direct 1-on-1 chat engine ([`src/components/chats_components/Chatroom.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/Chatroom.jsx) / [`useChatSync.js`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/useChatSync.js)), and group conversations ([`src/components/groupchats_components/GroupChat.jsx`](file:///d:/BunkMate/bunk-mates/src/components/groupchats_components/GroupChat.jsx)).

### 2.1 Database Structure & Real-Time Listeners

#### Direct Chats Collection (`chats/{chatId}`)
- **Document Path**: `chats/{user1_user2}` (deterministic sorted UID pairing).
- **Subcollection**: `chats/{chatId}/messages`.
- **Live Subscription**:
  ```javascript
  const q = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("timestamp", "asc")
  );
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setMessages(msgs);
  });
  ```
- **Real-Time Fields**:
  - `senderId` (string): UID of the sender.
  - `text` (string): Message content.
  - `timestamp` (serverTimestamp): Firestore server ordering.
  - `isRead` / `read` (boolean): Real-time read status.
  - `readAt` (string ISO): Timestamp when the recipient opened the message.
  - `reactions` (map): Live emoji reaction counts and member mappings (`{ "❤️": [uid1], "👍": [uid2] }`).
  - `dataUri` / `imageUrl` / `images` (string/array): Attached media.
  - `replyTo` (map): Quoted parent message data.
  - `type` (string): Identifies message payloads (`text`, `image`, `audio`, `trip_card`, `place_card`, `note_card`, `budget_card`, `checklist_card`, `call_log`).

#### Group Chats Collection (`groupChats/{groupId}`)
- **Document Path**: `groupChats/{groupId}`.
- **Subcollection**: `groupChat/{groupId}/messages` (or `groupChats/{groupId}/messages`).
- **Live Subscription**:
  ```javascript
  const groupQuery = query(
    collection(db, "groupChats"),
    where("members", "array-contains", currentUser.uid)
  );
  const unsubGroups = onSnapshot(groupQuery, (snapshot) => {
    const groups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setUserGroups(groups);
  });
  ```
- **Member-Aware Read Receipts**:
  - Evaluated in real-time via `data.readBy` array:
    ```javascript
    const isUnread = !data.readBy?.includes(currentUser.uid) && data.senderId !== currentUser.uid;
    ```

#### Real-Time Typing Indicators
- Typing status is stored in the database doc under a `drafts` map:
  - When a user types, `updateDoc(doc(db, "chats", chatId), { [`drafts.${currentUser.uid}`]: text.length > 0 })` runs.
  - The recipient's `onSnapshot(chatsQ)` detects changes instantly and sets `typingChats[otherUid] = true`, displaying animated typing dots on screen.

#### VoIP & Video Call History
- Subscribed in real-time from `users/{currentUser.uid}/callHistory`:
  ```javascript
  const historyCol = collection(db, "users", currentUser.uid, "callHistory");
  const q = query(historyCol, orderBy("createdAt", "desc"), limit(50));
  const unsubscribe = onSnapshot(q, (snapshot) => {
    setCallHistoryList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
  });
  ```
  - Displays missed calls with red indicator badges, outgoing calls with duration indicators, and one-tap re-dial buttons.

---

### 2.2 Chats Page Features & Screen Display

1. **Multi-Tab Filtering Engine**:
   - **All**: Aggregates all direct messages and group conversations sorted by the most recent message timestamp.
   - **Direct**: Filters exclusively for 1-on-1 conversations with individual profile avatars, status dots, and nicknames.
   - **Groups**: Shows group chats and companion trip channels with group icons, member counts, and admin tags.
   - **Unread**: Dynamically filters for threads where `unreadCounts > 0`, allowing instant triage of unread incoming communications.
   - **Favorites**: Pinned and starred chats prioritized via Firestore preference fields.
   - **Calls**: Displays the live WebRTC audio/video call log.
   - **Custom Lists**: User-created custom category tabs (e.g., "Travel Buddies", "Family", "Colleagues") created and managed on the fly.

2. **Real-Time Conversation Cards**:
   - **Avatar & Online Status**: Renders user/group avatars with fallback initials and real-time active indicators.
   - **Latest Message Snippet**: Formats snippets dynamically based on type (e.g., previewing photos as `"📷 Photo"`, audio notes as `"🎤 Voice note"`, trip cards as `"🗺️ Trip: [Title]"`).
   - **Unread Counter Badge**: Glassmorphic badge displaying unread count, automatically disappearing the second the chat is opened.
   - **Relative Timestamps**: Real-time relative date formatting (e.g., `10:45 AM`, `Yesterday`, `Nov 18`).

3. **Contextual Action Menus & Drawers**:
   - **Pin / Star**: Pins conversations to the top of the list.
   - **Mute Notifications**: Suppresses notifications for 8 hours, 1 week, or indefinitely.
   - **Mark as Read / Mark as Unread**: Real-time toggling of message status.
   - **Broadcast Drawer**: Allows sending announcements or itinerary alerts across multiple selected friends and groups simultaneously without creating a permanent group.
   - **Add Friend & Search Network**: Live search querying the `users` collection to add new contacts.
   - **Create Group Drawer**: Multi-step wizard to select members, configure a group name, choose an icon, and auto-provision the group chat channel.

---

### 2.3 Chatroom Interactive Components & Cards

Inside the active conversation screen, data fetched from Firestore renders specialized interactive cards instead of raw text:

| Interactive Card | Component | Real-Time Display & Behavior |
| :--- | :--- | :--- |
| **Trip Preview Card** | `ChatTripPreviewCard.jsx` | Shows trip title, cover photo, date span, budget goal, member avatars, and a direct "View Trip" button that navigates directly to the trip workspace. |
| **Place Preview Card** | `ChatPlacePreviewCard.jsx` | Renders place photograph, Google Maps rating, city/address, "Must Visit" tag, and direct external navigation link. |
| **Note Preview Card** | `ChatNotePreviewCard.jsx` | Displays note title, trip association badge, markdown content snippet, and click-to-open button that opens the collaborative TipTap workspace. |
| **Budget & Expense Card** | `ChatBudgetCard.jsx` / `ChatExpensesCard.jsx` | Live visualization of total allocated budget, money spent, and expense breakdowns with progress bars. |
| **Checklist Card** | `ChatChecklistCard.jsx` | Real-time packing/task list directly in the chat bubble. Tapping an item triggers `updateDoc` on Firestore and updates the checkmark for all users in real time. |
| **Timeline Card** | `ChatTimelineCard.jsx` | Previews daily itinerary activities, schedules, and location coordinates. |
| **User Profile Card** | `ChatUserProfileCard.jsx` | Displays user avatar, display name, `@username`, bio, and one-tap "Add Friend" / "View Profile" triggers. |

#### Additional Real-Time Chat Features:
- **Slash Commands (`SlashCommandPalette.jsx`)**: Typing `/` triggers rapid insertions (`/trip`, `/place`, `/budget`, `/expense`, `/checklist`, `/note`).
- **Emoji Reactions (`ChatReactionPopup.jsx`)**: Long-press/hover enables adding emoji reactions (`❤️`, `😂`, `😮`, `😢`, `🙏`, `👍`) updated in real time via Firestore `updateDoc` with `arrayUnion`.
- **Pinned Message Bar (`PinnedMessageBanner.jsx`)**: Displays pinned messages at the top of the chatroom with expiration timers.
- **Side Drawers Suite**: Profile information drawer, shared media and documents gallery, full-text in-chat search, mutual friends viewer, and common trips viewer.

---

## 3. Trips Ecosystem: Real-Time Features & Mechanics

The Trips ecosystem encompasses the primary trip dashboard ([`src/pages/Trips.js`](file:///d:/BunkMate/bunk-mates/src/pages/Trips.js)), the trip creation wizard ([`src/components/trips_components/CreateDrawer.js`](file:///d:/BunkMate/bunk-mates/src/components/trips_components/CreateDrawer.js)), and the detailed trip command center ([`src/components/TripDetails.js`](file:///d:/BunkMate/bunk-mates/src/components/TripDetails.js)).

### 3.1 Database Structure & Real-Time Listeners

#### Core Trips Collection (`trips/{tripId}`)
- **Live Dashboard Query**:
  ```javascript
  const q = query(
    collection(db, "trips"),
    where("members", "array-contains", user.uid)
  );
  const unsubscribe = onSnapshot(q, async (snapshot) => {
    const allTrips = await Promise.all(
      snapshot.docs.map(async (docSnap) => {
        const trip = { id: docSnap.id, ...docSnap.data() };
        // Hydrates budget, member avatars, and timeline progress in real time
        return trip;
      })
    );
    setTrips(allTrips);
  });
  ```

#### Trip Subcollections & Relational Data Stream
Inside each trip document (`trips/{tripId}`), independent real-time snapshot listeners maintain synchronization across all logistical modules:

```mermaid
graph TD
    TripDoc["trips/{tripId}\n(Root Trip Metadata)"]
    Places["trips/{tripId}/places\n(Places to Visit)"]
    Checklist["trips/{tripId}/checklist\n(Packing & Tasks)"]
    Photos["trips/{tripId}/photos\n(Shared Gallery)"]
    Timeline["trips/{tripId}/timeline\n(Day-by-Day Itinerary)"]
    Budgets["budgets/{tripId}\n(Total Spend & Expenses)"]
    GroupChat["groupChats/{tripId}\n(Companion Chat)"]
    Notes["notes (where tripId == tripId)\n(Collaborative Notes)"]

    TripDoc --> Places
    TripDoc --> Checklist
    TripDoc --> Photos
    TripDoc --> Timeline
    TripDoc --> Budgets
    TripDoc --> GroupChat
    TripDoc --> Notes
```

1. **Places Stream (`trips/{id}/places`)**:
   - Listens for newly bookmarked spots, coordinates, ratings, and visit statuses.
2. **Checklist Stream (`trips/{id}/checklist`)**:
   - Subscribes to packing items, document requirements, and member assignments.
   - Calculates progress percentage in real time.
3. **Photos Stream (`trips/{id}/photos`)**:
   - Live stream of uploaded photo URLs from Firebase Cloud Storage.
4. **Timeline Stream (`trips/{id}/timeline`)**:
   - Subscribes to chronological daily activities, departure times, and destination markers.
   - Handles **Time-Released Surprise Events**: automatically updates documents when `revealAt <= now`.
5. **Budgets Stream (`budgets/{id}`)**:
   - Real-time aggregation of total allocated budget, categorised expenses (Food, Stay, Transit, Activities), and split balances.
6. **Notes Stream (`notes` where `tripId == id`)**:
   - Real-time synchronization of shared itineraries, meeting points, and travel journals.

---

### 3.2 Trips Dashboard Features & Screen Display

1. **Categorized Trip Views & Status Filtering**:
   - **Active**: Highlights ongoing trips where the current date falls between `startDate` and `endDate`.
   - **Upcoming**: Trips scheduled for future dates, arranged chronologically.
   - **Past / Completed**: Finished journeys archived for reviewing memories, photos, and expense summaries.
   - **Saved / Bookmarked**: Dream destinations and itineraries saved for future reference.

2. **Real-Time Urgency & Countdown Banners**:
   - **Ongoing Trip Alert Banner (`OngoingTripsAlerts.js`)**: Displays active progress with dynamic badges.
   - **Upcoming Trip Countdown (`UpcomingTripsAlerts.js`)**: Displays days and hours remaining until departure.

3. **Interactive Trip Card (`TripCard.js`)**:
   - **Dynamic Cover Media & Color Accent**: Renders cover images with automatic fallbacks and dynamic color-hash accents (`getTripColor`).
   - **Date Range & Duration Tag**: Formatted date display (e.g., `Dec 15 - Dec 22, 2026 • 7 Days`).
   - **Collaborator Avatars Stack (`AvatarGroup`)**: Real-time rendering of all active trip members' profile photos.
   - **Live Timeline Progress Bar**: Real-time progress bar reflecting the percentage of completed checklist and timeline items.
   - **Quick Action Popovers**: Pin trip, export to calendar, share to chat, and delete trip.

4. **iCalendar (.ICS) Export Engine**:
   - Built-in RFC-5545 `.ics` generator converting Firestore trip start/end dates, location strings, and description into calendar files compatible with Apple Calendar, Google Calendar, and Microsoft Outlook.

---

### 3.3 Trip Creation Wizard (`CreateDrawer.js`)

A multi-step drawer guiding users through end-to-end trip creation:
- **Step 1: Destination & Routing**:
  - Origin and destination search inputs with geocoding autocomplete.
  - **Embedded Leaflet Map (`MapContainer`, `TileLayer`, `Marker`)**: Displays real-time interactive routing between origin and destination with polylines.
- **Step 2: Logistics & Budget**:
  - Date range pickers with automatic duration and conflict calculation.
  - Travel style selection (Adventure, Leisure, Roadtrip, Cultural).
  - Target budget allocation input.
- **Step 3: Member Collaboration**:
  - Network friend selector with instant search.
- **AI Itinerary Generator (`AutoAwesomeIcon`)**:
  - Generates recommended day-by-day sightseeing schedules and packing checklists tailored to the destination and trip duration.
- **Automatic Database Provisioning**:
  - Simultaneously creates the `trips/{newId}` document, initiates the `budgets/{newId}` document, and creates a companion `groupChats/{newId}` channel with all selected members.

---

### 3.4 Trip Details Command Center (`TripDetails.js`)

When a user taps into an individual trip, the command center presents a cohesive operational dashboard powered by parallel real-time Firestore listeners:

```
+-----------------------------------------------------------------------+
|  <- Back     Trip Title: "Bali Summer Expedition"     [Share] [Settings]
|  Dates: Jul 10 - Jul 20, 2026 | Budget: $2,400 ($1,650 Remaining)     |
+-----------------------------------------------------------------------+
|  [ Interactive Route Map: Leaflet Pins & Waypoints ]                  |
+-----------------------------------------------------------------------+
|  QUICK TABS:                                                          |
|  [ Itinerary ]  [ Budget & Expenses ]  [ Checklists ]  [ Vault ]     |
+-----------------------------------------------------------------------+
|  • Real-Time Day Timeline (Sightseeing, Flights, Hotels)              |
|  • Expense Breakdown: Who Paid What & Split Balances                  |
|  • Interactive Packing & Prep Checklist with Progress %               |
|  • Travel Resources Vault (PDF Boarding Passes, Booking Confirmations)|
|  • Shared Places to Visit with Google Maps navigation links          |
|  • Collaborators Stack with Role Management (Admin / Attendee)       |
|  • [ Open Companion Group Chat ] Button (Direct Live Messaging)      |
+-----------------------------------------------------------------------+
```

1. **Interactive Route Map (`RouteMap.js`)**: Real-time visual map plotting hotel check-ins, transit terminals, and points of interest.
2. **Budget & Expense Management (`BudgetDrawer.js`, `ExpenseDrawer.js`)**: Real-time expense tracker logging receipts, amounts, categories, and split calculations.
3. **Collaborative Checklists (`ChecklistDrawer.js`)**: Packing lists, document verification, and gear assignments updating across all devices the instant any item is checked.
4. **Day-by-Day Timeline (`TimelineDrawer.js`)**: Chronological event cards with time markers, surprise reveals, and location pins.
5. **Trip Resources Vault (`TripResourcesVault.jsx`)**: Cloud storage vault for travel documents: flight tickets, hotel reservations, booking confirmations, and emergency contacts.
6. **External Links Repository (`LinkDrawer.js`)**: Shared travel blogs, Airbnbs, guides, and reservation URLs.
7. **Member Management (`MembersSection.jsx`)**: Active collaborator management with roles (Organizer / Co-Planner / Attendee) and one-tap invite sharing.
8. **Direct Companion Group Chat**: One-tap trigger opening the dedicated group chat channel linked to this trip.

---

## 4. Real-Time Data Flow: Database to Screen

The following sequence illustrates how an action is performed, written to Firestore, and rendered across all connected clients without any intermediate `localStorage` layer:

```mermaid
sequenceDiagram
    autonumber
    actor UserA as Collaborator A
    participant UI_A as Client App A (React)
    participant FS as Cloud Firestore (DB)
    participant UI_B as Client App B (React)
    actor UserB as Collaborator B

    Note over UserA,UI_B: Real-time Snapshot Subscriptions Active
    UI_A->>FS: onSnapshot(query)
    UI_B->>FS: onSnapshot(query)

    UserA->>UI_A: Checks Checklist Item / Sends Message
    UI_A->>FS: updateDoc() / addDoc()
    Note over FS: Firestore updates document & notifies all subscribers

    FS-->>UI_A: Push updated DocumentSnapshot
    FS-->>UI_B: Push updated DocumentSnapshot

    UI_A->>UI_A: setState(newSnapshotData) -> Re-render
    UI_B->>UI_B: setState(newSnapshotData) -> Re-render

    UI_A->>UserA: UI displays checked item / new message
    UI_B->>UserB: UI instantly updates without page refresh
```

### Explanation of the Lifecycle:
1. **Initial Mount**:
   - The React component initializes empty state arrays (`trips = []`, `messages = []`).
   - A Firestore query is constructed with real-time constraints (e.g., `where("members", "array-contains", user.uid)`).
   - An `onSnapshot` listener is registered.
2. **Streaming Snapshot**:
   - Firestore immediately pushes the current server state to the client callback.
   - The React state setter updates the component state.
   - The component renders the updated data directly to the DOM.
3. **Write Operations**:
   - When a user performs an action (e.g., sending a message, checking off a packing item, adding an expense), the client calls Firestore write methods (`addDoc`, `updateDoc`, `setDoc`).
4. **Live Multicast**:
   - Firestore automatically triggers the `onSnapshot` callback on **every** subscribed client device (including the sender and all group members).
   - All connected UIs re-render simultaneously, guaranteeing real-time consistency across all participants.
5. **Component Unmount**:
   - When the user navigates away from the page, the returned unsubscribe function (`unsubscribe()`) is executed, cleanly closing the database listener and releasing memory.

---

## 5. Security & Access Control

All real-time reads and writes are guarded by Cloud Firestore Security Rules (`firestore.rules`):
- **Direct Chats**: Only authenticated users whose `request.auth.uid` matches one of the two participants in the sorted chat ID can read or write messages.
- **Group Chats & Trips**: Only authenticated users whose UID exists in the document's `members` array (`request.auth.uid in resource.data.members`) are permitted to subscribe to the snapshot listeners or write updates.
- **Budgets & Subcollections**: Access is strictly inheritance-checked against the parent trip's membership list, ensuring complete data isolation and privacy.
