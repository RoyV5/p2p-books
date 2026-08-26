# p2p-books

Scan the books you own, see what your friends own, and borrow the ones
you don't — a peer-to-peer lending app for people whose books are
scattered across everyone's shelf but their own.

<p align="center">
  <img src="docs/screenshots/mobile-demo.gif" width="200" alt="p2p-books demo" />
</p>

Scan a barcode to add a book in seconds. Build a shelf. Browse what
other readers have on theirs. Request to borrow, track it through to
return.

**[Backend Repo](https://github.com/RoyV5/backend-p2p-books)** · **[Android APK](https://github.com/RoyV5/mobile-p2p-books/releases/latest)**

## What can you actually do?

- Scan a book's barcode with the camera (or enter an ISBN manually) to
  add it to your shelf — metadata is fetched and filled in automatically
- Browse and search other readers' shelves, and discover active readers
  from the home screen
- Request to borrow a book; the owner accepts (with a due date) or
  declines
- Track every loan you're part of — as owner and as borrower — through
  to return, with overdue loans flagged automatically
- Get notified when a request comes in, gets answered, or a book comes
  back
- Manage your profile: display name, handle, profile picture, and a
  private-profile toggle that hides your shelf from search

## See it in action

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.jpeg" width="220" /><br /><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/scanning.jpeg" width="220" /><br /><sub>Scanning a book</sub></td>
    <td align="center"><img src="docs/screenshots/search.jpeg" width="220" /><br /><sub>Search</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/detailedmodal.jpeg" width="220" /><br /><sub>Book detail / request flow</sub></td>
    <td align="center"><img src="docs/screenshots/loans.jpeg" width="220" /><br /><sub>Incoming / outgoing loans</sub></td>
    <td align="center"><img src="docs/screenshots/settings.jpeg" width="220" /><br /><sub>Settings</sub></td>
  </tr>
</table>

## How it works

```mermaid
flowchart TB
    A[React Native / Expo\nthis repo] -->|REST + JWT| B[Express API\nbackend-p2p-books]
    B --> C[(PostgreSQL)]
    B --> D[Google Books + OpenLibrary]
```

## Built with

React Native · Expo · React Navigation · Axios

## Engineering highlights

- **Polling over WebSockets/push** for notifications — a deliberate
  call that real-time delivery wasn't worth a stateful connection layer
  for this app's update frequency, and that push is an additive delivery
  channel on top of the notification model, not a replacement for it
- **One canonical detail view per concept**, reused everywhere a book or
  a loan needs to be shown — a search result, your own shelf, and
  someone else's shelf all open the exact same modal rather than each
  screen growing its own variant
- **A UI rule against redundant state**: an availability badge and a
  request button never say the same thing twice — the pair only appears
  when they're communicating two different things (state vs. action)
- Session restoration distinguishes an actually-invalid token from a
  transient network failure, so a dead network connection on launch
  doesn't force a needless re-login

## Running locally

**Android** — grab the APK from [Releases](https://github.com/RoyV5/mobile-p2p-books/releases/latest)
and install directly, no setup required. It's pre-configured to talk to
the live backend on Render.

**iOS** — there's no App Store/TestFlight build (that needs a paid Apple
Developer account just to sign a build for an outside device), so it
runs via Expo Go instead — no need to run the backend yourself, this
points straight at the same live Render instance the APK uses:

```bash
git clone https://github.com/RoyV5/mobile-p2p-books.git
cd mobile-p2p-books
npm install
```

Create a `.env`:

```
EXPO_PUBLIC_API_URL=https://backend-p2p-books.onrender.com
```

```bash
npx expo start --tunnel
```

Scan the QR code with the Expo Go app on your iPhone. `--tunnel` means
it works over any network, not just the same Wi-Fi as your computer.

## The backend

Everything above talks to a real Express + PostgreSQL API — book
metadata reconciliation, the full loan state machine, race-condition-safe
concurrent writes. Worth a look on its own:
[backend-p2p-books](https://github.com/RoyV5/backend-p2p-books)
