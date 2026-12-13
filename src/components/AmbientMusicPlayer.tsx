import React, { useEffect, useRef, useState } from 'react';
import {
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AMBIENT_TRACKS,
  AmbientMusicEngine,
  AmbientTrackId,
} from '../utils/ambientAudio';

const TRACK_STORAGE_KEY = 'studysprint_music_track_v1';
const VOLUME_STORAGE_KEY = 'studysprint_music_volume_v1';

export const AmbientMusicPlayer: React.FC = () => {
  const engineRef = useRef<AmbientMusicEngine | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [track, setTrack] = useState<AmbientTrackId>(() => {
    try {
      const saved = localStorage.getItem(TRACK_STORAGE_KEY);
      if (AMBIENT_TRACKS.some((t) => t.id === saved)) {
        return saved as AmbientTrackId;
      }
    } catch {
      // Ignore storage errors
    }
    return 'lofi-chords';
  });
  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(VOLUME_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) return saved;
    } catch {
      // Ignore storage errors
    }
    return 0.45;
  });

  useEffect(() => {
    const engine = new AmbientMusicEngine();
    engine.setVolume(volume);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage errors
    }
  }, [volume]);

  const handleTogglePlay = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      await engine.start(track);
      setIsPlaying(true);
    }
  };

  const handleTrackChange = async (nextTrack: AmbientTrackId) => {
    setTrack(nextTrack);
    try {
      localStorage.setItem(TRACK_STORAGE_KEY, nextTrack);
    } catch {
      // Ignore storage errors
    }
    if (engineRef.current && isPlaying) {
      await engineRef.current.switchTrack(nextTrack);
    }
  };

  const handleCycleTrack = (delta: -1 | 1) => {
    const currentIndex = AMBIENT_TRACKS.findIndex((t) => t.id === track);
    const nextIndex =
      (currentIndex + delta + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length;
    void handleTrackChange(AMBIENT_TRACKS[nextIndex].id);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleTogglePlay}
        aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
        className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
          isPlaying
            ? 'text-white border-transparent'
            : 'ss-surface-muted text-slate-700 dark:text-slate-200 hover:opacity-85'
        }`}
        style={
          isPlaying
            ? { backgroundColor: 'var(--ss-accent)' }
            : undefined
        }
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5" />
        ) : (
          <Play className="w-3.5 h-3.5" />
        )}
        <span>{isPlaying ? 'Music On' : 'Study Music'}</span>
      </button>

      <div className="inline-flex items-center min-h-[40px] ss-surface-muted border rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => handleCycleTrack(-1)}
          aria-label="Previous study track"
          className="min-h-[38px] px-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-1.5">
          <Music className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            aria-label="Select background music track"
            value={track}
            onChange={(e) => handleTrackChange(e.target.value as AmbientTrackId)}
            className="text-xs font-medium bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none py-1 pr-1 max-w-[165px]"
          >
            {AMBIENT_TRACKS.map((t, index) => (
              <option
                key={t.id}
                value={t.id}
                className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {index + 1}. {t.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => handleCycleTrack(1)}
          aria-label="Next study track"
          className="min-h-[38px] px-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="inline-flex items-center gap-2 min-h-[40px] px-2.5 ss-surface-muted border rounded-lg">
        <button
          type="button"
          onClick={() => setVolume((v) => (v > 0 ? 0 : 0.45))}
          aria-label={volume === 0 ? 'Unmute background music' : 'Mute background music'}
          className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          {volume === 0 ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          aria-label="Background music volume"
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-16 sm:w-20 cursor-pointer"
          style={{ accentColor: 'var(--ss-accent)' }}
        />
      </div>
    </div>
  );
};
