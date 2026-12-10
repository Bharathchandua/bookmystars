import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Film,
} from "lucide-react";
import "./custom-video-player.css";

function formatMediaTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function getDefaultMutePreference(explicitMuted) {
  if (typeof explicitMuted === "boolean") return explicitMuted;
  try {
    const raw = localStorage.getItem("bms_user_preferences");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.autoMuteVideos === "boolean") {
        return parsed.autoMuteVideos;
      }
    }
  } catch {
    // ignore storage read errors
  }
  return false;
}

const SPEED_STEPS = [1, 1.25, 1.5, 2, 0.75];

export default function CustomVideoPlayer({
  src,
  poster,
  title = "Uploaded Video",
  autoPlay = false,
  muted,
  preload = "metadata",
  compact = false,
  maxHeight = "60vh",
  className = "",
  style = {},
}) {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);

  const initialMuted = getDefaultMutePreference(muted);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(initialMuted ? 0 : 1);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, [src]);

  useEffect(() => {
    const handleFsChange = () => {
      const activeEl = document.fullscreenElement || document.webkitFullscreenElement;
      setIsFullscreen(Boolean(wrapperRef.current && activeEl === wrapperRef.current));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
  }, [isMuted]);

  const togglePlay = async (e) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video || hasError) return;
    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        // ignore browser autoplay rejection
      }
    } else {
      video.pause();
    }
  };

  const skipSeconds = (delta, e) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const maxDur = Number.isFinite(video.duration) ? video.duration : duration;
    const next = Math.max(0, Math.min(maxDur || 0, video.currentTime + delta));
    video.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeek = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const next = Number(e.target.value);
    video.currentTime = next;
    setCurrentTime(next);
  };

  const toggleMute = (e) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.8;
      setVolume(0.8);
    }
  };

  const handleVolumeChange = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    const nextVol = Number(e.target.value);
    setVolume(nextVol);
    const shouldMute = nextVol === 0;
    setIsMuted(shouldMute);
    if (video) {
      video.volume = nextVol;
      video.muted = shouldMute;
    }
  };

  const cyclePlaybackRate = (e) => {
    if (e) e.stopPropagation();
    const currentIndex = SPEED_STEPS.indexOf(playbackRate);
    const nextRate = SPEED_STEPS[(currentIndex + 1) % SPEED_STEPS.length];
    setPlaybackRate(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
  };

  const toggleFullscreen = async (e) => {
    if (e) e.stopPropagation();
    const wrapper = wrapperRef.current;
    const video = videoRef.current;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else if (wrapper?.requestFullscreen) {
        await wrapper.requestFullscreen();
      } else if (wrapper?.webkitRequestFullscreen) {
        wrapper.webkitRequestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // ignore fullscreen denial in restricted iframes
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={wrapperRef}
      className={`bms-vp-wrapper ${compact ? "compact" : ""} ${className}`.trim()}
      style={style}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bms-vp-stage" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          title={title}
          autoPlay={autoPlay}
          muted={isMuted}
          playsInline
          preload={preload}
          className="bms-vp-video"
          style={{ maxHeight: isFullscreen ? "100%" : maxHeight }}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur)) setDuration(dur);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onError={() => setHasError(true)}
        />

        {!isPlaying && !hasError && (
          <button
            type="button"
            className="bms-vp-center-play"
            aria-label={`Play ${title}`}
            onClick={togglePlay}
          >
            <span className="bms-vp-center-circle">
              <Play size={compact ? 20 : 26} fill="currentColor" style={{ marginLeft: 2 }} />
            </span>
          </button>
        )}

        {hasError && (
          <div className="bms-vp-error">
            <Film size={26} color="#f472b6" />
            <span>Unable to load video stream. Check media URL or format.</span>
          </div>
        )}
      </div>

      {/* Custom Flex-Based Control Bar */}
      <div className="bms-vp-controls" role="group" aria-label="Custom Video Controls">
        <button
          type="button"
          className="bms-vp-btn bms-vp-btn-primary"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause video" : "Play video"}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" style={{ marginLeft: 1 }} />}
        </button>

        <button
          type="button"
          className="bms-vp-btn bms-vp-skip-btn"
          onClick={(e) => skipSeconds(-10, e)}
          aria-label="Rewind 10 seconds"
          title="Rewind 10s"
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className="bms-vp-btn bms-vp-skip-btn"
          onClick={(e) => skipSeconds(10, e)}
          aria-label="Forward 10 seconds"
          title="Forward 10s"
        >
          <RotateCw size={14} />
        </button>

        <span className="bms-vp-time">
          {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
        </span>

        <div className="bms-vp-seek-wrap">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            aria-label="Seek video progress"
            className="bms-vp-range"
            style={{ "--vp-progress": `${progressPct}%` }}
          />
        </div>

        <button
          type="button"
          className="bms-vp-speed-btn"
          onClick={cyclePlaybackRate}
          aria-label="Change playback speed"
          title="Playback speed"
        >
          {playbackRate}x
        </button>

        <div className="bms-vp-vol-wrap">
          <button
            type="button"
            className="bms-vp-btn"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute video" : "Mute video"}
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            aria-label="Volume level"
            className="bms-vp-range bms-vp-vol-slider"
            style={{ "--vp-progress": `${(isMuted ? 0 : volume) * 100}%` }}
          />
        </div>

        <button
          type="button"
          className="bms-vp-btn"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
      </div>
    </div>
  );
}
