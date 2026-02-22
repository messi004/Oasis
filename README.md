# Oasis — Premium Music Player 🎵

Oasis is a sleek, modern, and high-performance web-based music player. Designed with a **Premium Glassmorphic UI**, it offers a native-app experience directly in your browser, featuring seamless YouTube integration and advanced playlist management.


## ✨ Features

- **💎 Premium Design:** A polished dark-mode interface with glassmorphism effects, smooth gradients, and elegant typography (using the *Outfit* font).
- **🔍 YouTube Search:** Search for any song, artist, or album directly within the app using the YouTube Data API v3.
- **📱 Mobile-First Experience:** Native-style bottom navigation and a floating mini-player optimized for mobile devices.
- **📂 Playlist Management:** Create, rename, delete, and organize your favorite tracks into custom playlists.
- **🎧 Seamless Playback:**
  - Integrated YouTube IFrame Player.
  - Seekable progress bar with glowing effects.
  - Vinyl-style spinning thumbnail animation.
  - Background playback support via the Media Session API.
- **🔔 Smart Notifications:** Non-intrusive, premium toast notifications for app feedback (adding songs, errors, etc.).

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- A [YouTube Data API v3 Key](https://console.cloud.google.com/apis/library/youtube.googleapis.com)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd music-player
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory and add your YouTube API key:
   ```env
   VITE_YOUTUBE_API_KEY=your_api_key_here
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```

---

## 🛠️ Tech Stack

- **Framework:** [React](https://reactjs.org/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **API:** [YouTube Data API v3](https://developers.google.com/youtube/v3)
- **Styling:** Custom CSS with Glassmorphism and CSS Animations.


---

Developed with ❤️ by Oasis Team.
