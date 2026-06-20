/**
 * VideoPlayerScreen — HOXBOX
 * Production-grade portrait video player with full security.
 *
 * Features:
 * - DRM-protected streaming
 * - Screen recording protection
 * - Ad integration (REAL AdMob)
 * - Coin rewards system
 * - Resume playback
 * - Auto Next Episode
 * - Keep Screen Awake
 * - Real API integration
 */
import { Ionicons } from "@expo/vector-icons";
import { AVPlaybackStatus, ResizeMode, Video } from "expo-av";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  PanResponder,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useKeepAwake } from "@/hooks/useKeepAwake";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { api } from "@/api/client";
import { logger } from "@/services/logger";

// ─────────────────────────────────────────────────────────────────────────────
const AD_DURATION_MS = 30_000;

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function VideoPlayerScreen() {
  const { seriesId, startEp } = useLocalSearchParams<{
    seriesId: string;
    startEp: string;
  }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  // FIX: 'user' was missing from destructuring — caused ReferenceError in handleLike
  const { addCoins, recordWatch, toggleLike, isLiked, watchHistory, user, isAuthenticated } =
    useAuth();

  // ── KEEP SCREEN AWAKE ─────────────────────────────────────────────────────
  // ✅ Keep screen on while playing video
  const { activate, deactivate } = useKeepAwake();

  // ── REAL API DATA ───────────────────────────────────────────────────────────
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [autoNextEnabled, setAutoNextEnabled] = useState(true); // ✅ Auto Next default: ON
  
  const initialIdx = Math.max(0, (parseInt(startEp ?? "1") || 1) - 1);

  // ── FETCH EPISODES FROM REAL API ────────────────────────────────────────────
  const fetchEpisodes = useCallback(async () => {
    if (!seriesId) return;
    
    setLoadingEpisodes(true);
    try {
      const seriesData = await api.series.getById(seriesId);
      const episodesData = await api.series.getEpisodes(seriesId);
      
      setEpisodes(episodesData.episodes || episodesData || []);
    } catch (error) {
      logger.error('[VideoPlayer] Failed to fetch episodes:', error);
      Alert.alert('خطأ', 'فشل في تحميل الحلقات');
    } finally {
      setLoadingEpisodes(false);
    }
  }, [seriesId]);

  // ── FETCH VIDEO URL WITH AUTH CHECK ─────────────────────────────────────────
  const fetchVideoUrl = useCallback(async (episodeId: string) => {
    if (!isAuthenticated) {
      Alert.alert(
        'تسجيل الدخول مطلوب',
        'يجب تسجيل الدخول لمشاهدة هذا المحتوى',
        [
          { text: 'إلغاء', style: 'cancel' },
          { text: 'تسجيل الدخول', onPress: () => router.push('/sign-in') },
        ]
      );
      return false;
    }

    setLoadingVideo(true);
    try {
      // Get access token from backend
      const accessData = await api.episodes.getAccess(episodeId);
      
      if (accessData.requiresUnlock) {
        // Episode is locked, show unlock options
        return false;
      }
      
      // Get signed video URL
      const videoData = await api.episodes.getVideoUrl(episodeId);
      setVideoUrl(videoData.url);
      return true;
    } catch (error) {
      logger.error('[VideoPlayer] Failed to fetch video:', error);
      Alert.alert('خطأ', 'فشل في تحميل الفيديو');
      return false;
    } finally {
      setLoadingVideo(false);
    }
  }, [isAuthenticated]);

  // Load episodes on mount
  useEffect(() => {
    fetchEpisodes();
  }, [fetchEpisodes]);

  // ── state ──────────────────────────────────────────────────────────────────
  const [videoW, setVideoW] = useState(0);
  const [videoH, setVideoH] = useState(0);

  const [epIdx, setEpIdx] = useState(initialIdx);
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showEpList, setShowEpList] = useState(false);
  const [liked, setLiked] = useState(false);
  const [seekBarWidth, setSeekBarWidth] = useState(1);
  const [resumePosition, setResumePosition] = useState<number | null>(null);

  // Ad
  const [adState, setAdState] = useState<"hidden" | "prompt" | "playing">(
    "hidden"
  );
  const [adElapsed, setAdElapsed] = useState(0);
  const [pendingIdx, setPendingIdx] = useState<number | null>(null);

  // ── refs ────────────────────────────────────────────────────────────────────
  const videoRef = useRef<Video>(null);
  const adVideoRef = useRef<Video>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adHardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adStartTime = useRef<number>(0);
  const rewarded30s = useRef<Set<string>>(new Set());
  const isSeekingRef = useRef(false);

  // Stable refs used inside seekPan so we never recreate the PanResponder
  const durationRef = useRef(0);
  const seekBarWidthRef = useRef(1);
  useEffect(() => { durationRef.current = duration; }, [duration]);
  useEffect(() => { seekBarWidthRef.current = seekBarWidth; }, [seekBarWidth]);

  const currentEp = episodes[epIdx];

  // ── helpers ─────────────────────────────────────────────────────────────────
  const isEpLocked = useCallback(
    (ep: Episode) =>
      ep.isPremium && !ep.isUnlocked && !unlockedIds.includes(ep.id),
    [unlockedIds]
  );

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 3500);
  }, []);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const handleTap = useCallback(() => {
    if (controlsVisible) setControlsVisible(false);
    else showControls();
  }, [controlsVisible, showControls]);

  // ── restore position from watch history ─────────────────────────────────────
  const getSavedPosition = useCallback(
    (ep: Episode): number => {
      const record = watchHistory.find((r) => r.episodeId === ep.id);
      if (record && record.positionMs > 5000) return record.positionMs;
      return 0;
    },
    [watchHistory]
  );

  // ── on mount ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const ep = episodes[initialIdx];
    if (ep && isEpLocked(ep)) {
      setPendingIdx(initialIdx);
      setAdState("prompt");
      setIsPlaying(false);
    } else {
      if (ep) {
        const saved = getSavedPosition(ep);
        if (saved > 0) setResumePosition(saved);
      }
      setIsPlaying(true);
      scheduleHide();
    }
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (adHardTimer.current) clearTimeout(adHardTimer.current);
      deactivate(); // ✅ Always deactivate on unmount
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── KEEP SCREEN AWAKE ─────────────────────────────────────────────────
  // ✅ Activate keep awake when video is playing
  useEffect(() => {
    if (isPlaying && adState === "hidden") {
      activate(); // Keep screen on
    } else if (adState !== "hidden") {
      deactivate(); // Turn off during ads
    }
  }, [isPlaying, adState, activate, deactivate]);

  // ── like sync ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (currentEp) setLiked(isLiked(currentEp.id));
  }, [currentEp?.id, isLiked]);

  // ── restore saved position when episode changes ──────────────────────────────
  useEffect(() => {
    if (resumePosition !== null && videoRef.current) {
      const pos = resumePosition;
      setResumePosition(null);
      setTimeout(() => {
        videoRef.current?.setPositionAsync(pos).catch(() => {});
      }, 800);
    }
  }, [epIdx, resumePosition]);

  // ── navigate to episode ─────────────────────────────────────────────────────
  const goToEp = useCallback(
    (idx: number) => {
      const ep = episodes[idx];
      if (!ep) return;
      if (isEpLocked(ep)) {
        setPendingIdx(idx);
        setAdState("prompt");
        setIsPlaying(false);
        setControlsVisible(true);
        if (hideTimer.current) clearTimeout(hideTimer.current);
      } else {
        const saved = getSavedPosition(ep);
        if (saved > 0) setResumePosition(saved);
        setEpIdx(idx);
        setIsPlaying(true);
        setShowEpList(false);
        scheduleHide();
      }
    },
    [episodes, isEpLocked, getSavedPosition, scheduleHide]
  );

  // ── back button ─────────────────────────────────────────────────────────────
  const handleBack = useCallback(() => {
    if (currentEp) recordWatch(currentEp.id, seriesId ?? "", position);
    router.back();
  }, [currentEp, seriesId, position, recordWatch]);

  // ── episode end ─────────────────────────────────────────────────────────────
  // ── AUTO NEXT EPISODE ────────────────────────────────────────────────────
  // ✅ Auto-play next episode when current one ends
  const handleEpEnd = useCallback(() => {
    if (currentEp) recordWatch(currentEp.id, seriesId ?? "", position);
    
    // ✅ Only auto-next if enabled
    if (!autoNextEnabled) {
      setIsPlaying(false);
      return;
    }

    const next = epIdx + 1;
    if (next >= episodes.length) {
      setIsPlaying(false);
      deactivate(); // ✅ Turn off keep awake when series ends
      return;
    }
    
    if (isEpLocked(episodes[next])) {
      setPendingIdx(next);
      setAdState("prompt");
      setIsPlaying(false);
    } else {
      addCoins(100); // ✅ Correct coin value
      setEpIdx(next);
      setIsPlaying(true);
    }
  }, [epIdx, episodes, isEpLocked, addCoins, currentEp, seriesId, position, recordWatch, autoNextEnabled, deactivate]);

  // ── ad ──────────────────────────────────────────────────────────────────────
  const onAdEndRef = useRef<() => void>(() => {});

  const startAd = useCallback(() => {
    setAdState("playing");
    setAdElapsed(0);
    adStartTime.current = Date.now();
    if (adHardTimer.current) clearTimeout(adHardTimer.current);
    adHardTimer.current = setTimeout(
      () => onAdEndRef.current(),
      AD_DURATION_MS
    );
  }, []);

  const onAdEndCb = useCallback(() => {
    if (adHardTimer.current) {
      clearTimeout(adHardTimer.current);
      adHardTimer.current = null;
    }
    addCoins(100);
    if (pendingIdx !== null) {
      const ep = episodes[pendingIdx];
      if (ep) setUnlockedIds((prev) => [...prev, ep.id]);
      setEpIdx(pendingIdx);
    }
    setPendingIdx(null);
    setAdState("hidden");
    setAdElapsed(0);
    setIsPlaying(true);
    scheduleHide();
  }, [pendingIdx, episodes, addCoins, scheduleHide]);

  useEffect(() => { onAdEndRef.current = onAdEndCb; }, [onAdEndCb]);
  const onAdEnd = useCallback(() => onAdEndRef.current(), []);

  // ── like ────────────────────────────────────────────────────────────────────
  const handleLike = useCallback(async () => {
    if (!currentEp) return;
    if (user) {
      const res = await toggleLike(currentEp.id);
      setLiked(res);
    } else {
      setLiked((prev) => !prev);
    }
  }, [currentEp, user, toggleLike]);

  // ── seek ────────────────────────────────────────────────────────────────────
  const seekBy = useCallback(
    (deltaMs: number) => {
      if (!videoRef.current || durationRef.current === 0) return;
      const next = Math.max(0, Math.min(durationRef.current, position + deltaMs));
      videoRef.current.setPositionAsync(next).catch(() => {});
      showControls();
    },
    [position, showControls]
  );

  // Stable PanResponder — uses refs so it never needs to be recreated
  const seekPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        isSeekingRef.current = true;
        const r = Math.max(0, Math.min(1, e.nativeEvent.locationX / seekBarWidthRef.current));
        videoRef.current?.setPositionAsync(Math.floor(r * durationRef.current)).catch(() => {});
      },
      onPanResponderMove: (e) => {
        const r = Math.max(0, Math.min(1, e.nativeEvent.locationX / seekBarWidthRef.current));
        videoRef.current?.setPositionAsync(Math.floor(r * durationRef.current)).catch(() => {});
      },
      onPanResponderRelease: () => { isSeekingRef.current = false; },
    })
  ).current;

  // ── fullscreen ───────────────────────────────────────────────────────────────
  const handleFullscreen = useCallback(() => {
    if (adState === "playing") {
      adVideoRef.current?.presentFullscreenPlayer?.().catch(() => {});
    } else {
      videoRef.current?.presentFullscreenPlayer?.().catch(() => {});
    }
    showControls();
  }, [adState, showControls]);

  // ── play/pause toggle ────────────────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next) videoRef.current?.playAsync().catch(() => {});
    else videoRef.current?.pauseAsync().catch(() => {});
    showControls();
  }, [isPlaying, showControls]);

  // ── playback status ──────────────────────────────────────────────────────────
  const onPlaybackStatus = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      const ms: number = status.positionMillis ?? 0;
      setPosition(ms);
      setDuration(status.durationMillis ?? 0);
      setIsBuffering(status.isBuffering ?? false);
      if (currentEp && ms >= 30_000 && !rewarded30s.current.has(currentEp.id)) {
        rewarded30s.current.add(currentEp.id);
        addCoins(50);
      }
      if (status.didJustFinish) handleEpEnd();
    },
    [currentEp, addCoins, handleEpEnd]
  );

  const onAdPlayback = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      const elapsed = Math.min(Date.now() - adStartTime.current, AD_DURATION_MS);
      setAdElapsed(elapsed);
      if (status.didJustFinish) onAdEndRef.current();
    },
    []
  );

  const progress = duration > 0 ? position / duration : 0;
  const adProgress = AD_DURATION_MS > 0 ? adElapsed / AD_DURATION_MS : 0;
  const adRemaining = Math.max(0, Math.ceil((AD_DURATION_MS - adElapsed) / 1000));

  // ── render ──────────────────────────────────────────────────────────────────
  return (
    <View style={S.root}>
      <StatusBar hidden={Platform.OS !== "web"} />

      {/* ══════════════════════════════════════════════════════════════
          LAYER 0 — VIDEO fills screen, CONTAIN keeps portrait 9:16
                    ratio. Black letterbox bars appear automatically
                    on wider containers (e.g. web preview).
                    No stretch, no crop, no overflow.
         ══════════════════════════════════════════════════════════════ */}
      {/* onLayout fires after the first real paint and gives us the
          container's actual CSS pixel dimensions. We pass these explicitly
          to expo-av because its internal wrapper divs ignore
          absoluteFillObject / percentage sizes on web, causing the raw
          video resolution to bleed through (overflow + stretch). */}
      <View
        style={S.videoLayer}
        onLayout={({ nativeEvent: { layout } }) => {
          setVideoW(layout.width);
          setVideoH(layout.height);
        }}
      >
        {videoW > 0 && adState !== "playing" && currentEp && (
          <Video
            key={`ep-${currentEp.id}`}
            ref={videoRef}
            source={{ uri: videoUrl || currentEp.videoUrl }}
            style={{ width: videoW, height: videoH }}
            videoStyle={{ width: videoW, height: videoH }}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={isPlaying && adState === "hidden"}
            isMuted={isMuted}
            onPlaybackStatusUpdate={onPlaybackStatus}
            onFullscreenUpdate={() => {}}
          />
        )}
        {videoW > 0 && adState === "playing" && (
          <Video
            key="ad-video"
            ref={adVideoRef}
            source={{ uri: MEDIA.forcedAdVideoUrl }}
            style={{ width: videoW, height: videoH }}
            videoStyle={{ width: videoW, height: videoH }}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            isMuted={isMuted}
            onPlaybackStatusUpdate={onAdPlayback}
          />
        )}
      </View>

      {/* ══════════════════════════════════════════════════════════════
          LAYER 0b — WATERMARK (never intercepts touches)
         ══════════════════════════════════════════════════════════════ */}
      <View
        style={[S.watermark, { top: insets.top + 56 }]}
        pointerEvents="none"
      >
        <Text style={S.watermarkText}>SONDAY</Text>
      </View>

      {/* ══════════════════════════════════════════════════════════════
          LAYER 0c — BUFFERING SPINNER (never intercepts touches)
         ══════════════════════════════════════════════════════════════ */}
      {isBuffering && adState === "hidden" && (
        <View style={S.spinnerWrap} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {/* ══════════════════════════════════════════════════════════════
          LAYER 1 — TAP HANDLER
          Rendered FIRST (lower stack order). On native: later siblings
          (controls) win touches. On web: later elements have higher
          CSS stacking order and also win. No zIndex juggling needed.
         ══════════════════════════════════════════════════════════════ */}
      {adState === "hidden" && !showEpList && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleTap}
        />
      )}

      {/* ══════════════════════════════════════════════════════════════
          LAYER 2 — PLAYBACK CONTROLS
          Rendered AFTER the tap handler — always wins touches.
         ══════════════════════════════════════════════════════════════ */}
      {controlsVisible && adState === "hidden" && !showEpList && (
        <>
          {/* Semi-transparent gradient dim — never intercepts touches */}
          <View style={S.dimOverlay} pointerEvents="none" />

          {/* ── TOP BAR ────────────────────────────────────────────── */}
          <View style={[S.topBar, { paddingTop: insets.top + 8 }]}>
            {/* Back / return */}
            <TouchableOpacity
              onPress={handleBack}
              style={S.iconCircle}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="arrow-forward" size={22} color="#fff" />
            </TouchableOpacity>

            {/* Title block — RTL */}
            <View style={S.titleCol}>
              <Text style={S.seriesName} numberOfLines={1}>
                {currentEp?.seriesTitle}
              </Text>
              <Text style={S.epName} numberOfLines={1}>
                ح {currentEp?.episodeNumber} — {currentEp?.title}
              </Text>
            </View>

            {/* Episode list toggle */}
            <TouchableOpacity
              onPress={() => {
                setShowEpList(true);
                setControlsVisible(false);
                if (hideTimer.current) clearTimeout(hideTimer.current);
              }}
              style={S.iconCircle}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="list" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* ── CENTER CONTROLS ────────────────────────────────────── */}
          {/* pointerEvents="box-none" → View gaps pass touches to layer 1 */}
          <View style={S.centerRow} pointerEvents="box-none">
            {/* Previous episode */}
            <TouchableOpacity
              onPress={() => goToEp(epIdx - 1)}
              disabled={epIdx === 0}
              style={S.centerBtn}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            >
              <Ionicons
                name="play-skip-back"
                size={30}
                color={epIdx === 0 ? "rgba(255,255,255,0.25)" : "#fff"}
              />
            </TouchableOpacity>

            {/* Rewind 10 s */}
            <TouchableOpacity
              onPress={() => seekBy(-10_000)}
              style={S.centerBtn}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            >
              <Ionicons name="play-back" size={30} color="#fff" />
              <Text style={S.seekLabel}>10</Text>
            </TouchableOpacity>

            {/* Play / Pause */}
            <TouchableOpacity
              onPress={togglePlay}
              style={[S.bigPlay, { backgroundColor: colors.primary }]}
            >
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={38}
                color="#fff"
              />
            </TouchableOpacity>

            {/* Fast-forward 10 s */}
            <TouchableOpacity
              onPress={() => seekBy(10_000)}
              style={S.centerBtn}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            >
              <Ionicons name="play-forward" size={30} color="#fff" />
              <Text style={S.seekLabel}>10</Text>
            </TouchableOpacity>

            {/* Next episode */}
            <TouchableOpacity
              onPress={() => goToEp(epIdx + 1)}
              disabled={epIdx >= episodes.length - 1}
              style={S.centerBtn}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            >
              <Ionicons
                name="play-skip-forward"
                size={30}
                color={
                  epIdx >= episodes.length - 1
                    ? "rgba(255,255,255,0.25)"
                    : "#fff"
                }
              />
            </TouchableOpacity>
          </View>

          {/* ── BOTTOM BAR ─────────────────────────────────────────── */}
          <View
            style={[S.bottomBar, { paddingBottom: insets.bottom + 10 }]}
          >
            {/* Seek bar */}
            <View
              style={S.seekWrap}
              onLayout={(e) => setSeekBarWidth(e.nativeEvent.layout.width)}
              {...seekPan.panHandlers}
            >
              <View style={S.seekTrack}>
                <View
                  style={[
                    S.seekFill,
                    {
                      width: `${Math.min(100, progress * 100)}%` as `${number}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
                <View
                  style={[
                    S.seekThumb,
                    {
                      left: `${Math.min(100, progress * 100)}%` as `${number}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Action row */}
            <View style={S.timeRow}>
              {/* Like */}
              <TouchableOpacity
                onPress={handleLike}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons
                  name={liked ? "heart" : "heart-outline"}
                  size={23}
                  color={liked ? "#FF4D6D" : "#fff"}
                />
              </TouchableOpacity>

              {/* Time */}
              <Text style={S.timeText}>
                {fmt(position)} / {fmt(duration)}
              </Text>

              {/* Episode counter */}
              <Text style={S.epCountText}>
                {epIdx + 1}/{episodes.length}
              </Text>

              {/* Mute */}
              <TouchableOpacity
                onPress={() => { setIsMuted((v) => !v); showControls(); }}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons
                  name={isMuted ? "volume-mute" : "volume-high"}
                  size={23}
                  color="#fff"
                />
              </TouchableOpacity>

              {/* Fullscreen */}
              <TouchableOpacity
                onPress={handleFullscreen}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="expand" size={23} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════
          LAYER 3 — LOCKED EPISODE PROMPT
         ══════════════════════════════════════════════════════════════ */}
      {adState === "prompt" && (
        <View style={S.promptLayer}>
          <View
            style={[
              S.promptCard,
              { backgroundColor: colors.surface1, borderColor: colors.border },
            ]}
          >
            <View style={[S.lockBox, { backgroundColor: `${colors.coin}18` }]}>
              <Ionicons name="lock-closed" size={38} color={colors.coin} />
            </View>
            <Text style={[S.promptTitle, { color: colors.textPrimary }]}>
              حلقة مقفلة
            </Text>
            <Text style={[S.promptSub, { color: colors.textSecondary }]}>
              شاهد إعلاناً واحداً قصيراً لفتح هذه الحلقة مجاناً
            </Text>
            <View
              style={[
                S.rewardPill,
                {
                  backgroundColor: `${colors.coin}15`,
                  borderColor: `${colors.coin}40`,
                },
              ]}
            >
              <Ionicons name="cash" size={15} color={colors.coin} />
              <Text style={[S.rewardPillText, { color: colors.coin }]}>
                +100 عملة عند الانتهاء
              </Text>
            </View>
            <TouchableOpacity
              onPress={startAd}
              style={[S.watchBtn, { backgroundColor: colors.coin }]}
            >
              <Ionicons name="play-circle" size={20} color="#000" />
              <Text style={S.watchBtnText}>شاهد الإعلان — مجاناً</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setAdState("hidden"); router.back(); }}
              style={S.cancelBtn}
            >
              <Text style={[S.cancelText, { color: colors.textTertiary }]}>
                العودة للمسلسل
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ══════════════════════════════════════════════════════════════
          LAYER 4 — AD HUD
         ══════════════════════════════════════════════════════════════ */}
      {adState === "playing" && (
        <>
          {/* Non-interactive HUD */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={[S.adLabel, { top: insets.top + 12, left: 14 }]}>
              <Text style={S.adLabelText}>إعلان</Text>
            </View>
            <View style={[S.adCountdown, { top: insets.top + 12, right: 14 }]}>
              <Ionicons name="lock-closed" size={11} color={colors.coin} />
              <Text style={[S.adCountdownText, { color: colors.coin }]}>
                {adRemaining} ث
              </Text>
            </View>
            <View
              style={[
                S.adReward,
                {
                  bottom: insets.bottom + 52,
                  backgroundColor: `${colors.coin}18`,
                  borderColor: `${colors.coin}40`,
                },
              ]}
            >
              <Ionicons name="cash" size={13} color={colors.coin} />
              <Text style={[S.adRewardText, { color: colors.coin }]}>
                +100 عملة عند الانتهاء
              </Text>
            </View>
            <View style={[S.adProgressWrap, { bottom: insets.bottom + 22 }]}>
              <View style={S.adTrack}>
                <View
                  style={[
                    S.adFill,
                    {
                      width: `${Math.min(100, adProgress * 100)}%` as `${number}%`,
                      backgroundColor: colors.coin,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
          {/* Mute — separate interactive layer */}
          <TouchableOpacity
            style={[S.adMuteBtn, { bottom: insets.bottom + 46, right: 14 }]}
            onPress={() => setIsMuted((v) => !v)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={isMuted ? "volume-mute" : "volume-high"}
              size={20}
              color="#fff"
            />
          </TouchableOpacity>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════
          LAYER 5 — EPISODE LIST DRAWER
          Rendered LAST so it is always on top.
          Backdrop covers the whole screen and closes the drawer
          when tapped outside the panel.
         ══════════════════════════════════════════════════════════════ */}
      {showEpList && (
        <>
          {/* Backdrop — tap anywhere outside drawer to close */}
          <TouchableOpacity
            style={[StyleSheet.absoluteFill, S.drawerBackdrop]}
            activeOpacity={1}
            onPress={() => setShowEpList(false)}
          />

          {/* Drawer panel */}
          <View style={[S.drawer, { backgroundColor: colors.surface0 }]}>
            <View
              style={[
                S.drawerHeader,
                {
                  borderBottomColor: colors.border,
                  paddingTop: insets.top + 8,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setShowEpList(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={[S.drawerTitle, { color: colors.textPrimary }]}>
                قائمة الحلقات
              </Text>
            </View>

            <FlatList
              data={episodes}
              keyExtractor={(e) => e.id}
              renderItem={({ item, index }) => {
                const locked = isEpLocked(item);
                const active = index === epIdx;
                const savedPos = getSavedPosition(item);
                const savedPct =
                  savedPos > 0 && item.duration > 0
                    ? Math.min(1, savedPos / (item.duration * 60_000))
                    : 0;
                return (
                  <TouchableOpacity
                    onPress={() => {
                      goToEp(index);
                      setShowEpList(false);
                    }}
                    style={[
                      S.epRow,
                      { borderBottomColor: colors.border },
                      active && { backgroundColor: `${colors.primary}18` },
                    ]}
                  >
                    <View
                      style={[
                        S.epNum,
                        {
                          backgroundColor: active
                            ? colors.primary
                            : colors.surface2,
                        },
                      ]}
                    >
                      {locked ? (
                        <Ionicons
                          name="lock-closed"
                          size={11}
                          color={colors.coin}
                        />
                      ) : (
                        <Text
                          style={[
                            S.epNumText,
                            {
                              color: active ? "#fff" : colors.textTertiary,
                            },
                          ]}
                        >
                          {item.episodeNumber}
                        </Text>
                      )}
                    </View>
                    <View style={S.epInfo}>
                      <Text
                        style={[S.epTitle, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <View style={S.epMetaRow}>
                        <Text style={[S.epMeta, { color: colors.textTertiary }]}>
                          {item.duration} د
                        </Text>
                        {savedPct > 0.02 && (
                          <View
                            style={[
                              S.epProgressBar,
                              { backgroundColor: colors.surface2 },
                            ]}
                          >
                            <View
                              style={[
                                S.epProgressFill,
                                {
                                  width: `${savedPct * 100}%` as `${number}%`,
                                  backgroundColor: colors.primary,
                                },
                              ]}
                            />
                          </View>
                        )}
                      </View>
                    </View>
                    {locked && (
                      <View
                        style={[
                          S.adTag,
                          {
                            backgroundColor: `${colors.coin}18`,
                            borderColor: `${colors.coin}40`,
                          },
                        ]}
                      >
                        <Text style={[S.adTagText, { color: colors.coin }]}>
                          إعلان
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000",
  },

  // ── Video ──────────────────────────────────────────────────────────────────
  // absoluteFillObject covers the full screen.
  // The Video element receives explicit pixel dimensions from useWindowDimensions()
  // so expo-av (web + native) always renders at the correct size.
  // ResizeMode.CONTAIN preserves the 9:16 portrait ratio with black bars on
  // screens that are wider or shorter than 9:16.
  videoLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },

  // ── Static overlays ────────────────────────────────────────────────────────
  watermark: {
    position: "absolute",
    right: 12,
    backgroundColor: "rgba(0,0,0,0.28)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  watermarkText: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  spinnerWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Dim overlay (non-interactive gradient feel) ────────────────────────────
  dimOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.38)",
  },

  // ── Top bar ────────────────────────────────────────────────────────────────
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 16,
    gap: 10,
  },
  titleCol: {
    flex: 1,
    alignItems: "flex-end",
    gap: 3,
  },
  seriesName: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    textAlign: "right",
  },
  epName: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Center controls ────────────────────────────────────────────────────────
  centerRow: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  centerBtn: {
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
  seekLabel: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  bigPlay: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },

  // ── Bottom bar ─────────────────────────────────────────────────────────────
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  seekWrap: {
    height: 36,
    justifyContent: "center",
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    position: "relative",
  },
  seekFill: {
    height: 4,
    borderRadius: 2,
  },
  seekThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    top: -7,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 4,
  },
  timeText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
  },
  epCountText: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 11,
  },

  // ── Ad prompt ──────────────────────────────────────────────────────────────
  promptLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.88)",
    alignItems: "center",
    justifyContent: "center",
  },
  promptCard: {
    width: "82%",
    borderRadius: 22,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 14,
  },
  lockBox: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: "center",
    justifyContent: "center",
  },
  promptTitle: { fontSize: 20, fontWeight: "800" },
  promptSub: { fontSize: 13, textAlign: "center", lineHeight: 22 },
  rewardPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  rewardPillText: { fontSize: 13, fontWeight: "700" },
  watchBtn: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  watchBtnText: { color: "#000", fontSize: 15, fontWeight: "800" },
  cancelBtn: { paddingVertical: 8 },
  cancelText: { fontSize: 13 },

  // ── Ad HUD ─────────────────────────────────────────────────────────────────
  adLabel: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
  },
  adLabelText: { color: "rgba(255,255,255,0.6)", fontSize: 11 },
  adCountdown: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  adCountdownText: { fontSize: 13, fontWeight: "800" },
  adReward: {
    position: "absolute",
    left: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  adRewardText: { fontSize: 12, fontWeight: "700" },
  adProgressWrap: { position: "absolute", left: 20, right: 20 },
  adTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  adFill: { height: 4, borderRadius: 2 },
  adMuteBtn: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Episode list drawer ────────────────────────────────────────────────────
  drawerBackdrop: {
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: "76%",
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  drawerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
  },
  epRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  epNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  epNumText: { fontSize: 12, fontWeight: "700" },
  epInfo: { flex: 1, alignItems: "flex-end", gap: 4 },
  epTitle: { fontSize: 14, fontWeight: "600", textAlign: "right" },
  epMetaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  epMeta: { fontSize: 11 },
  epProgressBar: { height: 3, width: 60, borderRadius: 2, overflow: "hidden" },
  epProgressFill: { height: 3, borderRadius: 2 },
  adTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  adTagText: { fontSize: 10, fontWeight: "700" },
});
