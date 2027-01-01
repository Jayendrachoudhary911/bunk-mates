# BunkMate: Comprehensive Features, Architecture & Design Specification

> **Scope**: Chats Ecosystem, Trips Ecosystem, Notes Ecosystem, and the Universal Integrated Common Share Drawer System.  
> **Workspace**: `D:/BunkMate/bunk-mates`  
> **Last Updated**: November 2026  

---

## 1. Executive Summary & Design System Foundation

BunkMate is an all-in-one group travel, communication, and productivity application. The application bridges real-time messaging, trip logistical orchestration, collaborative note-taking, and universal content sharing through a unified glassmorphic design language.

### 1.1 Signature Glassmorphic Design System (`src/theme/designSystem.js`)
All pages and drawers adhere to a cohesive design system defined in [`designSystem.js`](file:///d:/BunkMate/bunk-mates/src/theme/designSystem.js):

- **Glassmorphic Tokens**:
  - **Dark Mode Surface**: Deep Obsidian background (`#060606`), ultra-translucent surfaces (`rgba(20, 20, 20, 0.65)` to `rgba(30, 30, 30, 0.22)`), specular linear gradients (`linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.01) 100%)`).
  - **Light Mode Surface**: Soft Frost background (`#F0F2F5`), translucent card backgrounds (`rgba(255, 255, 255, 0.55)` to `rgba(255, 255, 255, 0.4)`), inner specular glow (`rgba(255, 255, 255, 0.8)`).
  - **Depth & Lighting**: Dual inset lighting (`inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`).
  - **Backdrop Blurs**: Multi-tiered blur levels: standard frosted glass (`blur(22px)`), deep ambient (`blur(30px) saturate(160%)`), and ambient backlight glow (`blur(80px)`).
- **Drawer Ergonomics**:
  - Bottom-sheet sheets on mobile (`SwipeableDrawer` anchoring bottom, top radius `32px` / `radii.drawer: 8`).
  - Tactile grab handle (`DrawerHandle` pill: `width: 48px`, `height: 5px`, rounded pill `999px`).
  - Backdrop blur filter (`rgba(0, 0, 0, 0.6)` with backdrop blur `8px`).
  - Centered or slide-in dock panels on desktop viewports (`>= 900px`).
- **Signature Accents**:
  - Sky Blue (`#38BDF8` / `#00B7FF`) for primary actions, sharing, and navigation highlights.
  - Emerald Green (`#4ADE80`) for completion status, budgets, and confirmations.
  - Amber Gold (`#F59E0B`) for reminders, warnings, and pending items.
  - Coral Rose (`#FF7043` / `#F87171`) for expenses, alert badges, and removal triggers.
  - Neon Purple (`#A855F7`) for group actions and AI copilot interactions.

---

## 2. Chats Ecosystem (`src/pages/Chats.js` & `src/components/chats_components`)

The messaging engine supports direct (1-on-1) chats and multi-user group conversations with real-time Firebase synchronization, rich interactive embedded cards, WebRTC calling, and comprehensive media support.

### 2.1 Chat Inbox & Discovery (`src/pages/Chats.js`)
*File Reference*: [`src/pages/Chats.js`](file:///d:/BunkMate/bunk-mates/src/pages/Chats.js)
- **Multi-Tab Filtering**:
  - `All`: Unified feed of direct chats and group channels.
  - `Direct`: Filtered feed of 1-on-1 conversations with online status and avatars.
  - `Groups`: Collaborative trip groups and standalone group chats.
  - `Unread`: Quick-filter showing only chats with unread messages (`unreadCounts > 0`).
  - `Favorites`: Starred/favorited chats pinned to quick access.
  - `Calls`: Complete VoIP/video call history (missed, incoming, outgoing badges with durations).
  - `Custom Lists`: User-created custom folder tabs (e.g., "Family", "College Crew", "Trip Leads").
- **Chat Management & Context Menus**:
  - **Pin to Top**: Pinned conversation ordering at the top of the list.
  - **Favorite/Star**: Toggle favorite status synced with local state and Firestore.
  - **Mute Notifications**: Custom mute duration for noisy chats.
  - **Mark as Read/Unread**: Manual toggle for message triage.
  - **Broadcast Engine**: Built-in broadcast drawer allowing the user to select multiple friends and groups to broadcast an announcement or message simultaneously without creating a permanent group.
  - **Add Friend / Create Group**: Rapid-action bottom-sheet drawers to start new conversations or assemble groups with members from connections.

### 2.2 Chatroom Engine (`src/components/chats_components/Chatroom.jsx`)
*File Reference*: [`src/components/chats_components/Chatroom.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/Chatroom.jsx)
- **Real-Time Communication**:
  - Dual-mode synchronization via `useChatSync` (IndexedDB offline cache + Firestore real-time snapshots).
  - Typing indicator indicators ("*User is typing...*").
  - Delivered and read receipt status checkmarks (`DoneAllIcon`).
- **Pinned Message Banner (`PinnedMessageBanner.jsx`)**:
  - Allows pinning any message, trip card, or media.
  - `PinDurationDialog.jsx`: Configure pin expiration (24 Hours, 7 Days, 30 Days, or Permanent).
- **Reactions & Interactions**:
  - Long-press / hover floating reaction popup (`ChatReactionPopup.jsx`) with quick emojis (❤️, 😂, 😮, 😢, 🙏, 👍).
  - Detailed reactions drawer (`MessageReactionsDrawer.jsx`) showing who reacted with which emoji and timestamps.
- **Embedded Interactive Message Cards**:
  Instead of plain links, shared entities render as fully interactive glassmorphic cards:
  1. **Trip Preview Card (`ChatTripPreviewCard.jsx`)**: Displays destination cover photo, start/end dates, estimated budget, member count, and a direct "View Trip" button.
  2. **Place Preview Card (`ChatPlacePreviewCard.jsx`)**: Displays photo, star rating, city/state, category badge ("Must Visit"), description, and Google Maps direct link.
  3. **Note Preview Card (`ChatNotePreviewCard.jsx`)**: Displays note title, associated trip badge, markdown text snippet, creation date, and click-to-open workspace.
  4. **User Profile Card (`ChatUserProfileCard.jsx`)**: Displays avatar, display name, handle (`@username`), bio snippet, and "Add Friend" / "View Profile" action.
  5. **Budget Card (`ChatBudgetCard.jsx`)**: Renders total trip budget, allocated spend, and progress bar directly inside the chat flow.
  6. **Expenses Card (`ChatExpensesCard.jsx`)**: Renders recent expense log, who paid, and amount breakdown.
  7. **Timeline Card (`ChatTimelineCard.jsx`)**: Shows daily itinerary snapshot, time stamps, and activity tags.
  8. **Checklist Card (`ChatChecklistCard.jsx`)**: Real-time interactive packing/task checklist where users can toggle items directly in the message thread.
- **Input Bar & Command Systems (`ChatInput.jsx`)**:
  - **Slash Commands (`SlashCommandPalette.jsx`)**: Typing `/` reveals rapid insert shortcuts (`/trip`, `/place`, `/budget`, `/expense`, `/checklist`, `/note`).
  - **Emoji Autocomplete (`EmojiCommandPalette.jsx`)**: Contextual emoji suggestions on `:`.
  - **Audio Recording**: Instant microphone recording with waveform visualizer and voice note transmission.
  - **Image Cropper & Multi-Upload (`ImageUploadCropperModal.jsx`, `StackedImageGroup.jsx`)**: Multi-photo upload with aspect-ratio cropping and gallery viewer (`MediaViewerModal.jsx`).
- **Side Drawers & Info Suite**:
  - **Profile Drawer (`ProfileDrawer.jsx`)**: Drawer displaying contact info, media gallery, shared links, and settings.
  - **Shared Media & Links Tabs (`SharedMediaLinksWidgetsTabs.jsx`)**: Tabbed gallery of all photos, documents, links, and widgets shared in the conversation history.
  - **Search in Chat (`SearchInChatDrawer.jsx`)**: Full-text client search across message history with jump-to-message navigation.
  - **Mutual Friends Drawer (`MutualFriendsDrawer.jsx`)**: Inspect common social connections between both users.
  - **Common Groups Drawer (`CommonGroupsDrawer.jsx`)**: Lists all shared group chats between participants.
  - **Common Trips Drawer (`CommonTripsDrawer.jsx`)**: Lists all shared travel itineraries both users are collaborating on.
  - **Add Nickname Drawer (`AddNicknameDrawer.jsx`)**: Assign custom personal aliases to chat contacts.

### 2.3 Group Chat System (`src/components/groupchats_components/GroupChat.jsx`)
*File Reference*: [`src/components/groupchats_components/GroupChat.jsx`](file:///d:/BunkMate/bunk-mates/src/components/groupchats_components/GroupChat.jsx)
- **Collaborative Group Features**:
  - **Mentions Drawer (`GroupMentionDrawer.jsx`)**: `@mention` group members with autocomplete.
  - **Group Info Drawer (`GroupInfoDrawer.jsx`)**: Manage group avatar, member roles (Admin / Member), add/remove members, and exit group.
  - **Group Polls (`GroupPollDialog.jsx`)**: Create multi-choice real-time polls with vote percentages and voter transparency.
  - **Group Checklists (`GroupChecklistDialog.jsx`)**: Shared group task assignments.
  - **Synchronized Group Trips**: Automatically links to its associated travel itinerary when created through a trip.

---

## 3. Trips Ecosystem (`src/pages/Trips.js` & `src/components/TripDetails.js`)

The Trips module is the core logistics hub for planning, organizing, and executing group travel.

### 3.1 Trip Dashboard & Discovery (`src/pages/Trips.js`)
*File Reference*: [`src/pages/Trips.js`](file:///d:/BunkMate/bunk-mates/src/pages/Trips.js)
- **Status Categories & Tabs**:
  - Filter itineraries by `Active` (currently ongoing), `Upcoming`, `Past/Completed`, and `Saved/Bookmarked`.
  - Ongoing and upcoming trip urgency alert banners with countdown timers (`OngoingTripsAlerts.js`, `UpcomingTripsAlerts.js`).
- **Trip Card Features (`TripCard.js`)**:
  - Cover photo with location badge, dynamic color-hash accents (`getTripColor`).
  - Start and end date range display with formatted duration.
  - Collaborative member avatars stack (`AvatarGroup`) showing active participants.
  - Quick actions popover: Pin trip, Export to Calendar (`.ics`), Share Trip, and Delete Trip.
- **Calendar Export (.ICS)**:
  - Built-in `exportToICS` generator producing standard iCalendar RFC-5545 format files compatible with Apple Calendar, Google Calendar, and Microsoft Outlook.

### 3.2 Trip Creation Wizard (`src/components/trips_components/CreateDrawer.js`)
*File Reference*: [`src/components/trips_components/CreateDrawer.js`](file:///d:/BunkMate/bunk-mates/src/components/trips_components/CreateDrawer.js)
- **Interactive Multi-Step Creation Drawer**:
  - **Origin & Destination Auto-complete**: Geocoding search with latitude/longitude resolution.
  - **Integrated Leaflet Route Map (`MapContainer`, `TileLayer`, `Marker`)**: Visualizes origin and destination points with interactive polyline routing.
  - **Date Pickers & Budget Estimate**: Dates validation with automatic duration calculation.
  - **AI Trip Planner Integration (`AutoAwesomeIcon`)**: One-tap generative AI that crafts an initial itinerary and packing list based on destination and length of stay.
  - **Instant Group Chat Generation**: Automatically provisions a companion Firestore `groupChat` matching trip members.

### 3.3 Trip Details Command Center (`src/components/TripDetails.js`)
*File Reference*: [`src/components/TripDetails.js`](file:///d:/BunkMate/bunk-mates/src/components/TripDetails.js)
The single-trip view orchestrates all operational modules:
1. **Interactive Route Map (`RouteMap.js`)**: Real-time map displaying destination hotspots, hotels, and route markers.
2. **Budget & Expense Management (`BudgetDrawer.js`, `ExpenseDrawer.js`, `BudgetExpensesSection.jsx`)**:
   - Total budget allocation vs actual spending tracking.
   - Categorized expenses (Accommodation, Food & Dining, Travel & Transit, Activities, Miscellaneous).
   - "Who Paid What" split-bill calculation with settlement recommendations.
3. **Collaborative Checklists (`ChecklistDrawer.js`, `ChecklistViewAllDrawer.js`)**:
   - Packing checklists, pre-trip preparations, document verifications.
   - Multi-user item assignment, check-off states, and progress percentage rings.
   - AI Checklist Generator to auto-fill packing essentials based on climate and trip duration.
4. **Day-by-Day Timeline (`TimelineDrawer.js`, `TimelineAllDrawer.js`)**:
   - Time-indexed daily itinerary with activity cards, scheduled times, location addresses, and notes.
   - Drag-and-drop or step-based event reordering.
   - AI Timeline Generator creating comprehensive day-by-day sightseeing plans.
5. **Trip Resources Vault (`TripResourcesVault.jsx`)**:
   - Cloud storage vault for travel documents: flight tickets, hotel reservations, booking confirmations, PDF passes, and emergency contact numbers.
6. **External Links Drawer (`LinkDrawer.js`)**:
   - Central repository for shared travel blogs, Airbnbs, guides, and reservation URLs.
7. **Trip Members Section (`MembersSection.jsx`)**:
   - Active collaborator management with roles (Organizer / Co-Planner / Attendee).
   - Direct button triggering the integrated `ShareDrawer.js`.
8. **Direct Companion Group Chat**:
   - Floating and header button opening the dedicated group chat channel for instant group communication.
9. **Trip Notes Integration**:
   - Dedicated button (`StickyNote2OutlinedIcon`) that filters or launches collaborative notes linked directly to this trip.

---

## 4. Notes Ecosystem (`src/pages/Notes.js` & `src/notes_components`)

A rich, collaborative note-taking and knowledge base integrated directly into trips and chats.

### 4.1 Notes Dashboard (`src/pages/Notes.js`)
*File Reference*: [`src/pages/Notes.js`](file:///d:/BunkMate/bunk-mates/src/pages/Notes.js)
- **Organization & Filtering**:
  - Filter notes by Trip Association (`note.tripTitle`), Pinned status, or custom color labels/tags.
  - Grid View (`GridViewIcon`) vs List View (`ViewListIcon`) toggle.
  - Multi-criteria sorting menu (Newest, Oldest, Title A-Z, Title Z-A, Recently Edited) with fluid spring physics transition.
  - Instant live full-text search across titles and markdown body content.
- **Card Preview Features**:
  - Markdown syntax cleaner (`cleanMarkdownSnippet`) to present a clean reading preview.
  - Pinned badge (`PushPinIcon`), trip badge chip, word count badge, and relative timestamp.
  - Quick action menu: Pin/Unpin, Share to Chats, Copy content, or Delete.

### 4.2 Workspace & TipTap Rich Text Dual-Engine (`src/notes_components/NoteWorkspace.js` & `BunkTipTapEditor.jsx`)
*File References*: [`src/notes_components/NoteWorkspace.js`](file:///d:/BunkMate/bunk-mates/src/notes_components/NoteWorkspace.js) and [`src/notes_components/BunkTipTapEditor.jsx`](file:///d:/BunkMate/bunk-mates/src/notes_components/BunkTipTapEditor.jsx)
- **Dual-Mode Writing Engine**:
  - **WYSIWYG Mode**: Rich interactive editor powered by TipTap with floating bubble toolbars and block formatting.
  - **Markdown Mode**: Raw markdown editor with live syntax highlighting and code block rendering.
- **Advanced Content Capabilities**:
  - Full typography controls: Headings (H1, H2, H3), Bold, Italic, Strikethrough, Underline, Quotes, and Horizontal Dividers.
  - Custom Font Families (Monospace, Sans-Serif, Serif, System, Dyslexic-Friendly).
  - Multi-Column Tables (Add row, add column, table headers).
  - Interactive Task Lists / Checklists (`[ ]` / `[x]`).
  - Syntax-highlighted code blocks with copy snippet button.
  - Inline Math Formulas using KaTeX / LaTeX syntax (`FunctionsIcon`).
  - Image Uploads with automatic compression to Base64 and direct upload to Firebase Storage (`storageRef`).
- **Outline & Table of Contents (`NoteTableOfContents.jsx`)**:
  - Automatically parses document heading hierarchy (`extractOutline`).
  - Interactive clickable drawer sidebar that smooth-scrolls directly to sections.

### 4.3 AI Copilot & Generative Editing (`src/notes_components/AiChatInput.jsx`)
*File Reference*: [`src/notes_components/AiChatInput.jsx`](file:///d:/BunkMate/bunk-mates/src/notes_components/AiChatInput.jsx)
- **Integrated Multi-Model LLMs**:
  - Connects to Groq-hosted open-weights models (Llama 3.3 70B, Llama 3.1 8B, Mixtral 8x7B, Gemma 2 9B).
- **Targeted Document Manipulation (`applyTargetedAiUpdate`)**:
  - Users can highlight specific sections or prompt the assistant for global edits.
  - Quick suggestion chips: *"Summarize main points"*, *"Fix grammar and flow"*, *"Turn itinerary into packing list"*, *"Format as markdown table"*.
  - Inline diff viewer with Undo (`UndoIcon`) and Accept (`CheckIcon`) controls.

### 4.4 Deep Cross-System Integration with Trips:
Notes are not isolated documents—they directly feed the trip planning pipeline:
- **Push to Trip Checklist (`ChecklistRtlRoundedIcon`)**: Detects bullet points and task lists within the note and pushes them directly into the trip's packing checklist.
- **Push to Trip Timeline (`TimelineRoundedIcon`)**: Extracts day schedules or time-stamped bullet points and publishes them directly into the trip's daily itinerary.
- **Push to Trip Budget (`AccountBalanceWalletOutlinedIcon`)**: Extracts estimated expenses and writes them into the trip's budget ledger.

### 4.5 Persistent Floating Note Editor (`src/contexts/FloatingNoteContext.jsx` & `FloatingNoteEditor.jsx`)
*File References*: [`src/contexts/FloatingNoteContext.jsx`](file:///d:/BunkMate/bunk-mates/src/contexts/FloatingNoteContext.jsx) and [`src/notes_components/FloatingNoteEditor.jsx`](file:///d:/BunkMate/bunk-mates/src/notes_components/FloatingNoteEditor.jsx)
- **Picture-in-Picture Floating Scratchpad**:
  - Minimizes a note into a draggable, resizable floating window that persists across the application.
  - Users can browse places, view trips, or message in chats while keeping their note open on-screen.
  - Real-time autosave timer with sync status indicator.
  - One-tap expand back into the full-screen `NoteWorkspace`.

---

## 5. The Universal Integrated Common Share Drawer System

The sharing architecture is a multi-tier, omni-channel system that allows any entity (trips, notes, places, profiles, messages, budgets, timelines) to be shared seamlessly across internal chats, groups, and external social networks.

### 5.1 Architecture Overview

```
                               ┌────────────────────────────────────────────────────────┐
                               │                    SHAREABLE ENTITIES                  │
                               │  Trips • Notes • Places • Profiles • Forward Messages  │
                               │  Budgets • Expenses • Timelines • Checklists • Polls   │
                               └──────────────────────────┬─────────────────────────────┘
                                                          │
                              ┌───────────────────────────┴───────────────────────────┐
                              ▼                                                       ▼
            ┌───────────────────────────────────┐                   ┌───────────────────────────────────┐
            │   UniversalShareToChatDialog.jsx  │                   │          ShareDrawer.js           │
            │   (Internal Chats & Group Sharing)│                   │      (Trips Collaboration Hub)    │
            └─────────────────┬─────────────────┘                   └─────────────────┬─────────────────┘
                              │                                                       │
              ┌───────────────┴───────────────┐                       ┌───────────────┴───────────────┐
              ▼                               ▼                       ▼                               ▼
    ┌──────────────────┐            ┌──────────────────┐    ┌──────────────────┐            ┌──────────────────┐
    │ Direct Friends   │            │ Group Chats      │    │ QR Code SVG &    │            │ Collaborators    │
    │ 1-on-1 Chats     │            │ Multi-member     │    │ Deep Invite Link │            │ Live Member Add/ │
    │ Realtime Preview │            │ Broadcast Sync   │    │ Social Networks  │            │ Remove (Trips &  │
    └──────────────────┘            └──────────────────┘    └────────┬─────────┘            │ GroupChats)      │
                                                                     │                      └──────────────────┘
                                                                     ▼
                                                    ┌───────────────────────────────────┐
                                                    │     ExternalShareDialog.jsx       │
                                                    │  • HTML5 Canvas Image Generator   │
                                                    │  • Native Web Share API           │
                                                    │  • WhatsApp, Telegram, X, Email   │
                                                    └───────────────────────────────────┘
```

---

### 5.2 Universal Share to Chat Drawer (`UniversalShareToChatDialog.jsx`)
*File Reference*: [`src/components/chats_components/UniversalShareToChatDialog.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/UniversalShareToChatDialog.jsx)

The central routing engine for sharing any piece of data inside BunkMate:
- **Supported Entity Types (`itemType`)**:
  - `trip`: Shares trip title, destination, dates, cover photo, budget, and members count.
  - `place`: Shares location, cover photo, rating, category badge, and description snippet.
  - `note`: Shares note title, associated trip name, creation date, and text excerpt.
  - `user`: Shares user contact card (photo, display name, `@username`, and bio).
  - `forward` / `forward_messages`: Forwards 1 or more messages from direct or group chats.
  - `budget`, `expenses`, `timeline`, `checklist`, `poll`: Shares interactive structured widgets.
- **Smart Recipient Discovery**:
  - Simultaneously fetches both direct friends (from `users/{uid}/friends`) and active group chats (from `groupChats` where members include `currentUser`).
  - Search filter bar filtering by name, username, or group title.
  - Tabbed segmentation: `All`, `Groups ({count})`, and `Friends ({count})`.
- **Multi-Destination Selection**:
  - Checkbox selection allowing one item to be dispatched to multiple friends and groups simultaneously.
  - Real-time selected counter badge ("*X selected*").
- **Interactive Live Preview Header**:
  - Top preview card dynamically visualizes the entity being shared with appropriate icons (`✈️`, `📍`, `👤`, `📝`, `📊`, `↗️`).
- **Personalized Note Add-on**:
  - Integrated `TextField` to append an optional custom note or caption accompanying the shared card.
- **Spam Prevention & Forwarding Guard**:
  - Forward count tracking: messages maintain a `forwardCount` attribute.
  - Rate limit guard: messages forwarded 15 or more times are flagged with a warning banner and blocked from further mass forwarding to prevent spam.

---

### 5.3 Trips Collaboration & Share Drawer (`ShareDrawer.js`)
*File Reference*: [`src/components/trips_components/ShareDrawer.js`](file:///d:/BunkMate/bunk-mates/src/components/trips_components/ShareDrawer.js)

The specialized collaboration drawer for trips:
- **Dual-Tab Interface**:
  - **Tab 0: QR & Invite Link**:
    - High-density SVG QR Code (`QRCodeSVG`, 250px) for in-person camera scanning to join the trip.
    - Deep invite link with one-click clipboard copy (`navigator.clipboard.writeText`).
    - Dedicated primary action button: *"Share to BunkMate Chats & Groups"* (instantly triggers `UniversalShareToChatDialog`).
    - External Social Channels: Direct pre-formatted URL sharing to WhatsApp (`wa.me`), Telegram (`t.me`), and X / Twitter (`twitter.com/intent/tweet`).
  - **Tab 1: Add Friends & Manage Collaborators**:
    - Dynamic friend list filter with search input.
    - User grid cards showing profile picture, name, and `@username`.
    - Instant Add/Remove toggle updating both the `trips/{tripId}` members array and the synced `groupChats/{tripId}` member list in real time.

---

### 5.4 External Social & Image Card Generator (`ExternalShareDialog.jsx`)
*File Reference*: [`src/components/chats_components/ExternalShareDialog.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/ExternalShareDialog.jsx)

Enables sharing outside of the BunkMate application:
- **HTML5 Dynamic Canvas Card Rendering (`renderCard`)**:
  - Generates a 640x360 high-resolution branded preview card on the fly.
  - Custom linear gradients matching dark/light mode themes.
  - Renders BunkMate branding, entity thumbnails, verified badges, and typography.
  - One-tap PNG download button (`DownloadRoundedIcon`).
- **Native OS Web Share Integration (`IosShareRoundedIcon`)**:
  - Uses `navigator.share({ title, text, url })` on iOS and Android to trigger native system share sheets (AirDrop, Messages, Instagram Stories, etc.).
- **Social Deep Links**:
  - WhatsApp, Telegram, Twitter/X, and Email with pre-composed invitation text and destination URLs.

---

### 5.5 Contextual Trip & Contact Selectors
- **Select Trip Dialog (`SelectTripDialog.jsx`)**:
  - *File Reference*: [`src/components/chats_components/SelectTripDialog.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/SelectTripDialog.jsx)
  - When in a direct chat, allows users to choose among their common shared trips to immediately inject a real-time budget or expense breakdown card.
- **Share Contact Dialog (`ShareContactDialog.jsx`)**:
  - *File Reference*: [`src/components/chats_components/ShareContactDialog.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/ShareContactDialog.jsx)
  - Rapid contact picker allowing users to send mutual friends' contact cards into any conversation.

---

## 6. Comprehensive Summary Table

| Module | Primary File | Key Features & Capabilities | Interactive Drawers & Dialogs | Integrated Design Tokens |
| :--- | :--- | :--- | :--- | :--- |
| **Chats** | [`Chats.js`](file:///d:/BunkMate/bunk-mates/src/pages/Chats.js) & [`Chatroom.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/Chatroom.jsx) | 1-on-1 & Group Chats, Rich Interactive Cards (Trips, Places, Notes, Profiles, Budgets, Checklists, Timelines), WebRTC Voice/Video Calls, Audio Voice Notes, Slash Commands (`/trip`, `/note`), Pinning with Durations, Message Reactions, Multi-image crop/upload. | `ProfileDrawer`, `SearchInChatDrawer`, `MessageReactionsDrawer`, `PinDurationDialog`, `MutualFriendsDrawer`, `CommonGroupsDrawer`, `CommonTripsDrawer`, `AddNicknameDrawer`, `BroadcastDialog`. | Glassmorphic cards (`cardBg: 0.22`), Inset highlight shadows, `drawerPaperSx` (radius 32px), pill action chips. |
| **Trips** | [`Trips.js`](file:///d:/BunkMate/bunk-mates/src/pages/Trips.js) & [`TripDetails.js`](file:///d:/BunkMate/bunk-mates/src/components/TripDetails.js) | Lifecycle filters (Active/Upcoming/Saved), Leaflet Route Maps, AI Itinerary & Checklist Generation, Split-bill Expense Tracker, Packing Checklists, Document Vault, Calendar ICS Export, Auto-synced Companion Group Chat. | `CreateDrawer` (Wizard + Map), `BudgetDrawer`, `ExpenseDrawer`, `ChecklistDrawer`, `ChecklistViewAllDrawer`, `TimelineDrawer`, `TimelineAllDrawer`, `TripResourcesVault`, `LinkDrawer`, `SettingsDrawer`. | Dynamic color hashing (`getTripColor`), Sky Blue (`#38BDF8`), Emerald Green (`#4ADE80`), Framer Motion transitions. |
| **Notes** | [`Notes.js`](file:///d:/BunkMate/bunk-mates/src/pages/Notes.js) & [`NoteWorkspace.js`](file:///d:/BunkMate/bunk-mates/src/notes_components/NoteWorkspace.js) | WYSIWYG & Markdown Dual Engine, TipTap formatting, KaTeX Math formulas, Multi-column tables, AI Copilot inline editing (Groq LLMs), Table of Contents outline, Push to Trip (Checklist, Timeline, Budget), Persistent Floating Note Editor. | `NoteTableOfContents`, `FloatingNoteEditor`, `NotesDesktopSidebar`, `CollaboratorsDrawer`. | Monospace/Serif/Sans font selector, Spring physics menu transitions, Frosted floating PIP panel. |
| **Universal Share Drawer** | [`UniversalShareToChatDialog.jsx`](file:///d:/BunkMate/bunk-mates/src/components/chats_components/UniversalShareToChatDialog.jsx) & [`ShareDrawer.js`](file:///d:/BunkMate/bunk-mates/src/components/trips_components/ShareDrawer.js) | Omni-channel sharing for all entity types (trips, notes, places, profiles, widgets, forwards), Dual Friends/Groups destination tabs, Multi-select batch dispatch, Live entity preview, Forwarding limit guard (15x), SVG QR Code, Dynamic HTML5 Canvas card generator, Native Web Share API. | `UniversalShareToChatDialog`, `ShareDrawer`, `ExternalShareDialog`, `SelectTripDialog`, `ShareContactDialog`. | Full-bleed bottom sheet (`SwipeableDrawer`), `DrawerHandle` pill, Neon gradient highlights, Canvas export engine. |

---

*This document serves as the canonical technical and architectural specification for BunkMate's core social, travel, and productivity modules.*
