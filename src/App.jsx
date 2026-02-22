import React, { useState, useEffect, useRef, useMemo } from 'react';
import YouTube from 'react-youtube';
import { Play, Pause, SkipForward, SkipBack, Plus, FolderPlus, Trash2, Edit2, PlayCircle, Music, X, Menu, Search, ListMusic, Key, Disc3, Volume2 } from 'lucide-react';
import './index.css';

// --- API Key ---
const VITE_YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

// --- Helper: Extract ID ---
function extractYouTubeID(url) {
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return match[2];
  }
  if (url.length === 11) {
    return url;
  }
  return null;
}

export default function App() {
  // --- State Management ---
  const [playlists, setPlaylists] = useState(() => {
    const stored = localStorage.getItem('playlists_v2');
    if (stored) return JSON.parse(stored);

    // Try old version state migration if v2 doesn't exist
    const oldStored = localStorage.getItem('playlists');
    if (oldStored) return JSON.parse(oldStored);

    return { "My Mix": [], "Hindi Hits": [] };
  });

  const [titleCache, setTitleCache] = useState(() => {
    const cached = localStorage.getItem('titleCache');
    return cached ? JSON.parse(cached) : {};
  });

  const [activePlaylist, setActivePlaylist] = useState("All Songs");
  const [currentVideoId, setCurrentVideoId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [currentTimeDisplay, setCurrentTimeDisplay] = useState("0:00");
  const [durationDisplay, setDurationDisplay] = useState("0:00");

  // UI State
  const [videoInput, setVideoInput] = useState('');
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [modalInput, setModalInput] = useState('');
  const [editingPlaylistName, setEditingPlaylistName] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- New Tabs & Search State ---
  const [activeTab, setActiveTab] = useState('library'); // 'library', 'playlists', 'search'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // --- Toast State ---
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => current === msg ? '' : current);
    }, 3000);
  };


  const playerRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const progressBarRef = useRef(null);

  // --- Derived Data: "All Songs" ---
  const allSongs = useMemo(() => {
    const set = new Set();
    Object.values(playlists).forEach(arr => {
      arr.forEach(id => set.add(id));
    });
    return Array.from(set);
  }, [playlists]);

  const activeVideos = activePlaylist === "All Songs" ? allSongs : (playlists[activePlaylist] || []);

  // --- Persistence ---
  useEffect(() => {
    localStorage.setItem('playlists_v2', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem('titleCache', JSON.stringify(titleCache));
  }, [titleCache]);

  // --- Title Fetcher ---
  const fetchVideoTitle = async (vid) => {
    if (titleCache[vid]) return; // Already cached
    try {
      const res = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${vid}`);
      const data = await res.json();
      if (data.title) {
        setTitleCache(prev => ({ ...prev, [vid]: data.title }));
      }
    } catch (e) {
      console.warn("Title fetch failed for", vid);
    }
  };

  // --- Playback Logic ---
  const playVideo = (vid) => {
    setCurrentVideoId(vid);
    // Ensure title is fetched
    if (!titleCache[vid]) {
      fetchVideoTitle(vid);
    }
  };

  const getNextVideo = (forward = true) => {
    if (!currentVideoId || activeVideos.length === 0) return null;
    let index = activeVideos.indexOf(currentVideoId);
    if (index === -1) index = 0; // fallback

    if (forward) {
      index = (index + 1) >= activeVideos.length ? 0 : index + 1;
    } else {
      index = (index - 1) < 0 ? activeVideos.length - 1 : index - 1;
    }
    return activeVideos[index];
  };

  const playNext = () => {
    const next = getNextVideo(true);
    if (next) playVideo(next);
  };

  const playPrev = () => {
    const prev = getNextVideo(false);
    if (prev) playVideo(prev);
  };

  const togglePlayPause = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      if (!currentVideoId && activeVideos.length > 0) {
        playVideo(activeVideos[0]);
      } else {
        playerRef.current.playVideo();
      }
    }
  };

  // --- Progress & Seeking Logic ---
  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const updateProgressBar = () => {
    if (playerRef.current && isPlaying) {
      const dur = playerRef.current.getDuration();
      const curr = playerRef.current.getCurrentTime();
      if (dur > 0) {
        setProgress((curr / dur) * 100);
        setCurrentTimeDisplay(formatTime(curr));
        setDurationDisplay(formatTime(dur));
      }
    }
  };

  useEffect(() => {
    if (isPlaying) {
      progressIntervalRef.current = setInterval(updateProgressBar, 500);
    } else {
      clearInterval(progressIntervalRef.current);
    }
    return () => clearInterval(progressIntervalRef.current);
  }, [isPlaying]);

  const handleSeek = (e) => {
    if (!playerRef.current || !progressBarRef.current || !currentVideoId) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;

    const percentage = clickX / width;
    const duration = playerRef.current.getDuration();
    const seekTime = duration * percentage;

    playerRef.current.seekTo(seekTime, true);
    setProgress(percentage * 100);
    setCurrentTimeDisplay(formatTime(seekTime));
  };

  // --- YouTube Player Events ---
  const onPlayerReady = (event) => {
    playerRef.current = event.target;
  };

  const onPlayerStateChange = (event) => {
    if (event.data === window.YT.PlayerState.PLAYING) {
      setIsPlaying(true);
    } else if (event.data === window.YT.PlayerState.PAUSED || event.data === window.YT.PlayerState.CUED) {
      setIsPlaying(false);
    } else if (event.data === window.YT.PlayerState.ENDED) {
      playNext();
    }
  };

  const onPlayerError = () => {
    console.error("YouTube Player Error. Skipping track...");
    setTimeout(playNext, 1000);
  };

  // --- MediaSession Integration ---
  useEffect(() => {
    if ('mediaSession' in navigator && currentVideoId) {
      const title = titleCache[currentVideoId] || `Track ${currentVideoId}`;

      navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: activePlaylist,
        album: 'Oasis Player',
        artwork: [
          { src: `https://img.youtube.com/vi/${currentVideoId}/hqdefault.jpg`, sizes: '512x512', type: 'image/jpeg' }
        ]
      });

      navigator.mediaSession.setActionHandler('previoustrack', playPrev);
      navigator.mediaSession.setActionHandler('nexttrack', playNext);
      navigator.mediaSession.setActionHandler('play', togglePlayPause);
      navigator.mediaSession.setActionHandler('pause', togglePlayPause);
    }
  }, [currentVideoId, titleCache, activePlaylist, isPlaying]); // added dependencies to ensure fresh handler closure context theoretically, though standard references usually work


  // --- Playlist & Video Management ---
  const handleAddVideo = (e) => {
    e.preventDefault();
    const vid = extractYouTubeID(videoInput.trim());
    if (!vid) {
      showToast("Invalid YouTube URL.");
      return;
    }

    if (activePlaylist === "All Songs") {
      // Pick the first actual playlist to drop it in, or just alert them to pick a playlist
      const realPlaylists = Object.keys(playlists);
      if (realPlaylists.length === 0) {
        showToast("Please create a playlist first.");
        return;
      }
      // Add to first playlist
      const p = realPlaylists[0];
      if (!playlists[p].includes(vid)) {
        setPlaylists(prev => ({ ...prev, [p]: [...prev[p], vid] }));
        fetchVideoTitle(vid);
        showToast("Song added successfully!");
      } else {
        showToast("Song already exists in playlist.");
      }
    } else {
      if (!playlists[activePlaylist].includes(vid)) {
        setPlaylists(prev => ({ ...prev, [activePlaylist]: [...prev[activePlaylist], vid] }));
        fetchVideoTitle(vid);
        showToast("Song added successfully!");
      } else {
        showToast("Song already exists in playlist.");
      }
    }
    setVideoInput('');
  };

  const removeVideo = (vid, e) => {
    e.stopPropagation();
    if (activePlaylist === "All Songs") {
      // Removing from All Songs means deleting from ALL playlists it belongs to
      setPlaylists(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(p => {
          next[p] = next[p].filter(v => v !== vid);
        });
        return next;
      });
    } else {
      setPlaylists(prev => {
        const nextList = prev[activePlaylist].filter(v => v !== vid);
        return { ...prev, [activePlaylist]: nextList };
      });
    }

    if (currentVideoId === vid && playerRef.current) {
      playerRef.current.stopVideo();
      setCurrentVideoId(null);
      setIsPlaying(false);
      setProgress(0);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (!VITE_YOUTUBE_API_KEY) {
      showToast("API Key is missing in .env file.");
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=20&q=${encodeURIComponent(searchQuery)}&type=video&key=${VITE_YOUTUBE_API_KEY}`);
      const data = await res.json();
      if (data.error) {
        showToast("YouTube API Error: " + data.error.message);
        setSearchResults([]);
      } else {
        setSearchResults(data.items || []);
        // Cache titles
        const newTitles = {};
        data.items.forEach(item => {
          if (item.id.videoId) {
            newTitles[item.id.videoId] = item.snippet.title;
          }
        });
        setTitleCache(prev => ({ ...prev, ...newTitles }));
      }
    } catch (e) {
      showToast("Failed to search YouTube.");
    } finally {
      setIsSearching(false);
    }
  };

  const addFromSearch = (vid) => {
    if (activePlaylist === "All Songs") {
      const realPlaylists = Object.keys(playlists);
      if (realPlaylists.length === 0) {
        showToast("Please create a playlist first from the Playlists tab.");
        return;
      }
      const p = realPlaylists[0];
      if (!playlists[p].includes(vid)) {
        setPlaylists(prev => ({ ...prev, [p]: [...prev[p], vid] }));
        showToast("Added successfully!");
      } else {
        showToast("Song already in playlist.");
      }
    } else {
      if (!playlists[activePlaylist].includes(vid)) {
        setPlaylists(prev => ({ ...prev, [activePlaylist]: [...prev[activePlaylist], vid] }));
        showToast("Added successfully!");
      } else {
        showToast("Song already in playlist.");
      }
    }
  };

  const createPlaylist = () => {
    const name = modalInput.trim();
    if (name && name !== "All Songs" && !playlists[name]) {
      setPlaylists(prev => ({ ...prev, [name]: [] }));
      setActivePlaylist(name);
    }
    setIsPlaylistModalOpen(false);
    setModalInput('');
  };

  const renamePlaylist = () => {
    const name = modalInput.trim();
    if (name && name !== "All Songs" && !playlists[name]) {
      setPlaylists(prev => {
        const updated = { ...prev };
        updated[name] = updated[editingPlaylistName];
        delete updated[editingPlaylistName];
        return updated;
      });
      if (activePlaylist === editingPlaylistName) {
        setActivePlaylist(name);
      }
    }
    setIsEditModalOpen(false);
    setModalInput('');
    setEditingPlaylistName('');
  };

  const deletePlaylist = (pName, e) => {
    e.stopPropagation();
    if (window.confirm(`Delete playlist '${pName}'?`)) {
      setPlaylists(prev => {
        const next = { ...prev };
        delete next[pName];
        return next;
      });
      if (activePlaylist === pName) {
        setActivePlaylist("All Songs");
      }
    }
  };


  // --- UI Render ---
  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notification slide-up-toast">
          {toastMessage}
        </div>
      )}

      {/* Hidden Engine */}
      <div className="visually-hidden">
        <YouTube
          videoId={currentVideoId || ''}
          opts={{
            height: '1',
            width: '1',
            playerVars: {
              autoplay: 1,
              controls: 0,
              disablekb: 1,
              origin: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
            },
          }}
          onReady={onPlayerReady}
          onStateChange={onPlayerStateChange}
          onError={onPlayerError}
          onEnd={() => playNext()}
        />
      </div>

      {/* Sidebar Overlay on Mobile */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`sidebar glassmorphism ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h1 className="logo">Oasis</h1>
          <button className="close-sidebar-btn" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>

        <div className="playlist-nav">
          <div className="nav-section-title">Library</div>
          <div
            className={`playlist-item ${activeTab === "library" && activePlaylist === "All Songs" ? "active" : ""}`}
            onClick={() => { setActivePlaylist("All Songs"); setActiveTab('library'); }}
          >
            <Music size={18} />
            <span className="playlist-name">All Songs</span>
          </div>

          <div
            className={`playlist-item ${activeTab === "search" ? "active" : ""}`}
            onClick={() => setActiveTab("search")}
          >
            <Search size={18} />
            <span className="playlist-name">Search YouTube</span>
          </div>

          <div className="nav-section-title">
            Playlists
            <button className="icon-btn" onClick={() => setIsPlaylistModalOpen(true)} title="New Playlist">
              <Plus size={16} />
            </button>
          </div>

          <div className="playlist-items custom-scroll">
            {Object.keys(playlists).map(pName => (
              <div
                key={pName}
                className={`playlist-item ${activeTab === "library" && activePlaylist === pName ? "active" : ""}`}
                onClick={() => { setActivePlaylist(pName); setActiveTab('library'); }}
              >
                <span className="playlist-name">{pName}</span>
                <div className="playlist-actions">
                  <button
                    className="playlist-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPlaylistName(pName);
                      setModalInput(pName);
                      setIsEditModalOpen(true);
                    }}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    className="playlist-action-btn delete"
                    onClick={(e) => deletePlaylist(pName, e)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="header backdrop-blur">
          <div className="header-top">
            <div className="logo-container">
              <Disc3 className="logo-icon" size={28} />
              <h1 className="mobile-logo logo">Oasis</h1>
            </div>
            <div className="mobile-header-actions">
              <button className="icon-btn search-trigger" onClick={() => setActiveTab('search')}>
                <Search size={22} />
              </button>
            </div>
          </div>
        </header>

        <div className="page-content">
          {activeTab === 'library' && (
            <div className="tab-pane fade-in">
              <div className="add-video-banner">
                <form className="add-video-form" onSubmit={handleAddVideo}>
                  <input
                    type="text"
                    placeholder={activePlaylist === "All Songs" ? "Paste YouTube Link (Adds to Library)..." : `Add video to ${activePlaylist}...`}
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                  />
                  <button type="submit" className="primary-btn">Add URL</button>
                </form>
              </div>
              <div className="playlist-header">
                <h2>{activePlaylist}</h2>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                  {activeVideos.length} {activeVideos.length === 1 ? 'song' : 'songs'}
                </p>
              </div>

              <div className="dynamic-list">
                {activeVideos.length === 0 ? (
                  <div className="empty-state">
                    <Music size={48} style={{ opacity: 0.5 }} />
                    <p>No tracks in this playlist.</p>
                  </div>
                ) : (
                  activeVideos.map(vid => (
                    <div
                      key={vid}
                      className={`video-item ${currentVideoId === vid ? 'playing' : ''}`}
                    >
                      <div className="video-item-left" onClick={() => playVideo(vid)}>
                        <img src={`https://img.youtube.com/vi/${vid}/mqdefault.jpg`} alt="thumbnail" className="video-thumb" />
                        <div className="video-info">
                          <div className="video-title">
                            {titleCache[vid] || `Fetching title...`}
                          </div>
                        </div>
                      </div>
                      <button className="delete-btn" onClick={(e) => removeVideo(vid, e)}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="search-view tab-pane fade-in">
              <div className="playlist-header">
                <h2>Discover</h2>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '0.9rem' }}>Find new music from YouTube</p>
              </div>

              <div className="search-container">
                <form className="add-video-form search-form-box" onSubmit={handleSearch}>
                  <div className="search-input-wrapper">
                    <Search className="search-icon-inside" size={20} />
                    <input
                      type="text"
                      className="search-input-premium"
                      placeholder="Search songs, artists, albums..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button type="submit" className="primary-btn premium-btn" disabled={isSearching}>
                    {isSearching ? 'Searching...' : 'Search'}
                  </button>
                </form>

                <div className="dynamic-list search-results">
                  {searchResults.map((item, index) => {
                    const vid = item.id?.videoId;
                    if (!vid) return null; // Skip channels/playlists
                    return (
                      <div key={vid + index} className="video-item premium-card">
                        <div className="video-item-left" onClick={() => playVideo(vid)}>
                          <div className="img-wrapper">
                            <img src={item.snippet.thumbnails.medium.url} alt="thumbnail" className="video-thumb" />
                            <div className="play-overlay"><Play fill="white" size={20} /></div>
                          </div>
                          <div className="video-info">
                            <div className="video-title" dangerouslySetInnerHTML={{ __html: item.snippet.title }} />
                            <div className="video-meta">{item.snippet.channelTitle}</div>
                          </div>
                        </div>
                        <button className="add-btn premium-add-btn" onClick={() => addFromSearch(vid)}>
                          <Plus size={18} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Only Playlists Tab */}
          {activeTab === 'playlists' && (
            <div className="mobile-playlists-view tab-pane fade-in">
              <div className="playlist-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Your Playlists</h2>
                <button className="icon-btn premium-icon-btn" onClick={() => setIsPlaylistModalOpen(true)}>
                  <Plus size={24} />
                </button>
              </div>
              <div className="dynamic-list">
                <div
                  className="video-item premium-card"
                  onClick={() => { setActivePlaylist("All Songs"); setActiveTab('library'); }}
                >
                  <div className="video-item-left">
                    <div className="video-thumb generic-thumb" style={{ background: 'var(--gradient-1)' }}>
                      <Music size={24} color="white" />
                    </div>
                    <div className="video-info">
                      <div className="video-title">All Songs</div>
                      <div className="video-meta">Library</div>
                    </div>
                  </div>
                </div>

                {Object.keys(playlists).map(pName => (
                  <div
                    key={pName}
                    className="video-item premium-card"
                    onClick={() => { setActivePlaylist(pName); setActiveTab('library'); }}
                  >
                    <div className="video-item-left">
                      <div className="video-thumb generic-thumb" style={{ background: 'var(--gradient-2)' }}>
                        <ListMusic size={24} color="white" />
                      </div>
                      <div className="video-info">
                        <div className="video-title">{pName}</div>
                        <div className="video-meta">{playlists[pName].length} songs</div>
                      </div>
                    </div>
                    <div className="playlist-actions show">
                      <button
                        className="playlist-action-btn edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingPlaylistName(pName);
                          setModalInput(pName);
                          setIsEditModalOpen(true);
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="playlist-action-btn delete"
                        onClick={(e) => deletePlaylist(pName, e)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Premium Mini Player */}
      <div className={`mini-player premium-glass ${!currentVideoId ? 'visually-hidden' : 'slide-up'}`}>
        <div
          className="progress-bar-container"
          ref={progressBarRef}
          onClick={handleSeek}
        >
          <div className="progress-bar premium-progress" style={{ width: `${progress}%` }}>
            <div className="progress-glow"></div>
          </div>
        </div>
        <div className="mini-player-content">
          <div className="song-info">
            {currentVideoId && (
              <div className="mini-thumb-wrapper">
                <img src={`https://img.youtube.com/vi/${currentVideoId}/default.jpg`} alt="Now Playing" className="thumbnail rotate-anim" style={{ animationPlayState: isPlaying ? 'running' : 'paused' }} />
                <div className="center-hole"></div>
              </div>
            )}
            <div className="text-info">
              <h4 className="marquee-text"><span>{currentVideoId ? (titleCache[currentVideoId] || "Loading...") : "No song playing"}</span></h4>
              <p>{activePlaylist}</p>
            </div>
          </div>
          <div className="controls">
            <button className="control-btn" onClick={playPrev}>
              <SkipBack size={20} fill="currentColor" />
            </button>
            <button className="control-btn main-control glow-btn" onClick={togglePlayPause}>
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />}
            </button>
            <button className="control-btn" onClick={playNext}>
              <SkipForward size={20} fill="currentColor" />
            </button>
          </div>
          <div className="time-info">
            {currentTimeDisplay} / {durationDisplay}
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {isPlaylistModalOpen && (
        <div className="modal-overlay" onClick={() => setIsPlaylistModalOpen(false)}>
          <div className="modal-content glassmorphism" onClick={e => e.stopPropagation()}>
            <h3>New Playlist</h3>
            <input
              autoFocus
              type="text"
              placeholder="Playlist name..."
              value={modalInput}
              onChange={(e) => setModalInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createPlaylist()}
            />
            <div className="modal-actions">
              <button className="secondary-btn" onClick={() => setIsPlaylistModalOpen(false)}>Cancel</button>
              <button className="primary-btn" onClick={createPlaylist}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-content glassmorphism" onClick={e => e.stopPropagation()}>
            <h3>Rename Playlist</h3>
            <input
              autoFocus
              type="text"
              placeholder="Playlist name..."
              value={modalInput}
              onChange={(e) => setModalInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && renamePlaylist()}
            />
            <div className="modal-actions">
              <button className="secondary-btn" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
              <button className="primary-btn" onClick={renamePlaylist}>Update</button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav glassmorphism">
        <button className={`nav-item ${activeTab === 'library' ? 'active' : ''}`} onClick={() => setActiveTab('library')}>
          <Music size={24} />
          <span>Library</span>
        </button>
        <button className={`nav-item ${activeTab === 'search' ? 'active' : ''}`} onClick={() => setActiveTab('search')}>
          <Search size={24} />
          <span>Search</span>
        </button>
        <button className={`nav-item ${activeTab === 'playlists' ? 'active' : ''}`} onClick={() => setActiveTab('playlists')}>
          <ListMusic size={24} />
          <span>Playlists</span>
        </button>
      </nav>

    </div>
  );
}
