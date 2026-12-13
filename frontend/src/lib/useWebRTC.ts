"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
  const rawList = process.env.NEXT_PUBLIC_ICE_SERVERS?.trim();
  if (rawList) {
    try {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as RTCIceServer[];
      }
    } catch {
      // Fall back to default STUN + optional TURN env vars when JSON is invalid.
    }
  }
  const turnUrl = process.env.NEXT_PUBLIC_TURN_URL?.trim();
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      ...(process.env.NEXT_PUBLIC_TURN_USERNAME
        ? { username: process.env.NEXT_PUBLIC_TURN_USERNAME }
        : {}),
      ...(process.env.NEXT_PUBLIC_TURN_CREDENTIAL
        ? { credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL }
        : {}),
    });
  }
  return servers;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: buildIceServers(),
};

function makePeerId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export interface RemotePeerStream {
  peerId: string;
  name: string;
  stream: MediaStream;
  videoOn: boolean;
  micOn: boolean;
  sharingScreen: boolean;
}

export function useWebRTC(
  wsRef: React.RefObject<WebSocket | null>,
  localVideoStream: MediaStream | null,
  localAudioStream: MediaStream | null,
  active: boolean,
  displayName: string,
  videoOn: boolean,
  micOn: boolean,
  sharingScreen = false
) {
  const peerIdRef = useRef<string>("");
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef(new Map<string, RTCIceCandidateInit[]>());
  const peerMetaRef = useRef<
    Map<
      string,
      {
        name: string;
        videoOn: boolean;
        micOn: boolean;
        sharingScreen: boolean;
        stream?: MediaStream;
      }
    >
  >(new Map());
  const videoStreamRef = useRef<MediaStream | null>(localVideoStream);
  const audioStreamRef = useRef<MediaStream | null>(localAudioStream);
  const displayNameRef = useRef<string>(displayName);
  const videoOnRef = useRef<boolean>(videoOn);
  const micOnRef = useRef<boolean>(micOn);
  const sharingScreenRef = useRef<boolean>(sharingScreen);

  useEffect(() => {
    if (!peerIdRef.current) {
      peerIdRef.current = makePeerId();
    }
  }, []);

  useEffect(() => {
    videoStreamRef.current = localVideoStream;
    audioStreamRef.current = localAudioStream;
    displayNameRef.current = displayName;
    videoOnRef.current = videoOn;
    micOnRef.current = micOn;
    sharingScreenRef.current = sharingScreen;
  }, [localVideoStream, localAudioStream, displayName, videoOn, micOn, sharingScreen]);

  const [remoteStreams, setRemoteStreams] = useState<RemotePeerStream[]>([]);

  const syncRemoteStreamsState = useCallback((peerId: string) => {
    const meta = peerMetaRef.current.get(peerId);
    if (!meta?.stream) return;
    const cloned = new MediaStream(meta.stream.getTracks());
    setRemoteStreams((prev) => {
      const entry: RemotePeerStream = {
        peerId,
        name: meta.name,
        stream: cloned,
        videoOn: meta.videoOn,
        micOn: meta.micOn,
        sharingScreen: meta.sharingScreen,
      };
      const idx = prev.findIndex((item) => item.peerId === peerId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = entry;
        return updated;
      }
      return [...prev, entry];
    });
  }, []);

  const removePeer = useCallback((remotePeerId: string) => {
    const pc = peersRef.current.get(remotePeerId);
    if (pc) {
      pc.close();
      peersRef.current.delete(remotePeerId);
    }
    peerMetaRef.current.delete(remotePeerId);
    pendingIceRef.current.delete(remotePeerId);
    setRemoteStreams((prev) => prev.filter((item) => item.peerId !== remotePeerId));
  }, []);

  const attachLocalTracksToTransceivers = useCallback(async (pc: RTCPeerConnection) => {
    const audioTrack = audioStreamRef.current?.getAudioTracks()[0] ?? null;
    const videoTrack = videoStreamRef.current?.getVideoTracks()[0] ?? null;

    await Promise.all(pc.getTransceivers().map(async (transceiver) => {
      const kind = transceiver.receiver.track?.kind;
      const track = kind === "audio" ? audioTrack : videoTrack;
      if (transceiver.sender.track !== track) await transceiver.sender.replaceTrack(track);
    }));
  }, []);

  const applyRemoteDescription = useCallback(async (peerId: string, pc: RTCPeerConnection, sdp: RTCSessionDescriptionInit) => {
    await pc.setRemoteDescription(sdp);
    const pending = pendingIceRef.current.get(peerId) ?? [];
    pendingIceRef.current.delete(peerId);
    for (const candidate of pending) await pc.addIceCandidate(candidate).catch(() => {});
  }, []);

  const createEmptyPeer = useCallback(
    (remotePeerId: string) => {
      const existing = peersRef.current.get(remotePeerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      const remoteMediaStream = new MediaStream();
      const currentMeta = peerMetaRef.current.get(remotePeerId) || {
        name: "Participant",
        videoOn: false,
        micOn: false,
        sharingScreen: false,
      };
      peerMetaRef.current.set(remotePeerId, { ...currentMeta, stream: remoteMediaStream });

      pc.ontrack = (e) => {
        if (e.track) {
          if (!remoteMediaStream.getTracks().some((t) => t.id === e.track.id)) {
            remoteMediaStream.addTrack(e.track);
          }
          syncRemoteStreamsState(remotePeerId);
          e.track.onunmute = e.track.onmute = () => syncRemoteStreamsState(remotePeerId);
        }
      };

      pc.onicecandidate = (e) => {
        if (e.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "webrtc-ice",
              from: peerIdRef.current,
              to: remotePeerId,
              candidate: e.candidate,
            })
          );
        }
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "failed" ||
          pc.connectionState === "closed"
        ) {
          removePeer(remotePeerId);
        }
      };

      peersRef.current.set(remotePeerId, pc);
      return pc;
    },
    [removePeer, syncRemoteStreamsState, wsRef]
  );

  const sendOffer = useCallback(
    async (remotePeerId: string) => {
      if (peersRef.current.has(remotePeerId) || wsRef.current?.readyState !== WebSocket.OPEN) return;
      const pc = createEmptyPeer(remotePeerId);
      if (pc.signalingState !== "stable") return;

      if (pc.getTransceivers().length === 0) {
        const audioTrack = audioStreamRef.current?.getAudioTracks()[0] ?? null;
        const videoTrack = videoStreamRef.current?.getVideoTracks()[0] ?? null;
        pc.addTransceiver(audioTrack || "audio", {
          direction: "sendrecv",
          streams: audioStreamRef.current ? [audioStreamRef.current] : [],
        });
        pc.addTransceiver(videoTrack || "video", {
          direction: "sendrecv",
          streams: videoStreamRef.current ? [videoStreamRef.current] : [],
        });
      }

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        wsRef.current?.send(
          JSON.stringify({
            type: "webrtc-offer",
            from: peerIdRef.current,
            to: remotePeerId,
            name: displayNameRef.current,
            videoOn: videoOnRef.current && Boolean(videoStreamRef.current),
            micOn: micOnRef.current && Boolean(audioStreamRef.current),
            sharingScreen: sharingScreenRef.current,
            sdp: offer,
          })
        );
      } catch {
        removePeer(remotePeerId);
      }
    },
    [createEmptyPeer, removePeer, wsRef]
  );

  const handleSignal = useCallback(
    async (msg: {
      type: string;
      from?: string;
      to?: string;
      name?: string;
      videoOn?: boolean;
      micOn?: boolean;
      sharingScreen?: boolean;
      sdp?: RTCSessionDescriptionInit;
      candidate?: RTCIceCandidateInit;
    }) => {
      const myId = peerIdRef.current;
      if (!active || !myId || !msg.from || msg.from === myId) return;
      if (msg.to && msg.to !== myId) return;

      const prevMeta = peerMetaRef.current.get(msg.from) || {
        name: "Participant",
        videoOn: false,
        micOn: false,
        sharingScreen: false,
      };
      peerMetaRef.current.set(msg.from, {
        ...prevMeta,
        name: msg.name ?? prevMeta.name,
        videoOn: typeof msg.videoOn === "boolean" ? msg.videoOn : prevMeta.videoOn,
        micOn: typeof msg.micOn === "boolean" ? msg.micOn : prevMeta.micOn,
        sharingScreen:
          typeof msg.sharingScreen === "boolean"
            ? msg.sharingScreen
            : prevMeta.sharingScreen,
      });

      if (msg.type === "webrtc-media-state") {
        syncRemoteStreamsState(msg.from);
        return;
      }

      if (msg.type === "webrtc-hello") {
        wsRef.current?.send(
          JSON.stringify({
            type: "webrtc-hello-reply",
            from: myId,
            to: msg.from,
            name: displayNameRef.current,
            videoOn: videoOnRef.current && Boolean(videoStreamRef.current),
            micOn: micOnRef.current && Boolean(audioStreamRef.current),
            sharingScreen: sharingScreenRef.current,
          })
        );
        if (myId > msg.from) {
          await sendOffer(msg.from);
        }
      } else if (msg.type === "webrtc-hello-reply") {
        if (myId > msg.from) {
          await sendOffer(msg.from);
        }
      } else if (msg.type === "webrtc-offer" && msg.sdp) {
        const pc = createEmptyPeer(msg.from);
        if (pc.signalingState !== "stable") return;
        try {
          await applyRemoteDescription(msg.from, pc, msg.sdp);
          for (const transceiver of pc.getTransceivers()) transceiver.direction = "sendrecv";
          await attachLocalTracksToTransceivers(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          wsRef.current?.send(
            JSON.stringify({
              type: "webrtc-answer",
              from: myId,
              to: msg.from,
              name: displayNameRef.current,
              videoOn: videoOnRef.current && Boolean(videoStreamRef.current),
              micOn: micOnRef.current && Boolean(audioStreamRef.current),
              sharingScreen: sharingScreenRef.current,
              sdp: answer,
            })
          );
        } catch {
          removePeer(msg.from);
        }
      } else if (msg.type === "webrtc-answer" && msg.sdp) {
        const pc = peersRef.current.get(msg.from);
        if (pc && pc.signalingState === "have-local-offer") {
          try {
            await applyRemoteDescription(msg.from, pc, msg.sdp);
          } catch {
            // ignore concurrent state errors
          }
        }
      } else if (msg.type === "webrtc-ice" && msg.candidate) {
        const pc = peersRef.current.get(msg.from);
        if (pc?.remoteDescription) {
          await pc.addIceCandidate(msg.candidate).catch(() => {});
        } else {
          const pending = pendingIceRef.current.get(msg.from) ?? [];
          if (pending.length < 64) pendingIceRef.current.set(msg.from, [...pending, msg.candidate]);
        }
      } else if (msg.type === "webrtc-bye") {
        removePeer(msg.from);
      }
    },
    [
      active,
      applyRemoteDescription,
      attachLocalTracksToTransceivers,
      createEmptyPeer,
      removePeer,
      sendOffer,
      syncRemoteStreamsState,
      wsRef,
    ]
  );

  const announceReady = useCallback(() => {
    if (active && peerIdRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "webrtc-hello",
          from: peerIdRef.current,
          name: displayNameRef.current,
          videoOn: videoOnRef.current && Boolean(videoStreamRef.current),
          micOn: micOnRef.current && Boolean(audioStreamRef.current),
          sharingScreen: sharingScreenRef.current,
        })
      );
    }
  }, [active, wsRef]);

  const sendBye = useCallback(() => {
    if (peerIdRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "webrtc-bye",
          from: peerIdRef.current,
        })
      );
    }
  }, [wsRef]);

  function reconnectMedia() {
    sendBye();
    const peerIds = [...peersRef.current.keys()];
    for (const peerId of peerIds) removePeer(peerId);
    peerMetaRef.current.clear();
    pendingIceRef.current.clear();
    peerIdRef.current = makePeerId();
    announceReady();
  }

  useEffect(() => {
    if (!active) return;
    peersRef.current.forEach((pc) => {
      void attachLocalTracksToTransceivers(pc).catch(() => {});
    });
    if (peerIdRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "webrtc-media-state",
          from: peerIdRef.current,
          name: displayNameRef.current,
          videoOn: videoOn && Boolean(localVideoStream),
          micOn: micOn && Boolean(localAudioStream),
          sharingScreen,
        })
      );
    }
  }, [active, displayName, localVideoStream, localAudioStream, videoOn, micOn, sharingScreen, attachLocalTracksToTransceivers, wsRef]);

  useEffect(() => {
    if (!active) return;
    const peers = peersRef.current;
    const meta = peerMetaRef.current;
    const pendingIce = pendingIceRef.current;
    return () => {
      peers.forEach((pc) => pc.close());
      peers.clear();
      meta.clear();
      pendingIce.clear();
      setRemoteStreams([]);
    };
  }, [active]);

  return {
    remoteStreams,
    handleSignal,
    announceReady,
    sendBye,
    reconnectMedia,
  };
}
