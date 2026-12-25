import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
    AudioConference,
    LiveKitRoom,
    VideoConference,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { Phone, PhoneOff, PhoneIncoming, PhoneMissed, Video } from "lucide-react";
import { getSocket } from "@/utils/socket";
import {
    clearActiveCall,
    clearCallError,
    clearIncomingCall,
    fetchCallToken,
} from "@/store/call/callSlice";

function EndCallButton({ onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex items-center gap-2 rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-600"
        >
            <PhoneOff className="size-4" aria-hidden="true" />
            End call
        </button>
    );
}

function ActiveCallModal({ call }) {
    const dispatch = useDispatch();
    const endedRef = useRef(false);
    const { roomId, callType, token, wsUrl } = call;

    useEffect(() => {
        endedRef.current = false;
    }, [roomId]);

    const handleEnd = (emitEnd = true) => {
        if (endedRef.current) return;
        endedRef.current = true;
        if (emitEnd) {
            getSocket()?.emit("call_end", { roomId });
        }
        dispatch(clearActiveCall());
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={callType === "video" ? "Video call" : "Audio call"}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-0 backdrop-blur-sm sm:p-4"
        >
            <div className="flex h-full w-full flex-col overflow-hidden bg-[#111318] text-white sm:h-[85vh] sm:max-w-5xl sm:rounded-2xl sm:border sm:border-white/10">
                <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                        {callType === "video" ? (
                            <Video className="size-4" aria-hidden="true" />
                        ) : (
                            <Phone className="size-4" aria-hidden="true" />
                        )}
                        {callType === "video" ? "Video call" : "Audio call"}
                    </div>
                    <EndCallButton onClick={() => handleEnd(true)} />
                </header>

                <div className="min-h-0 flex-1 bg-black">
                    <LiveKitRoom
                        token={token}
                        serverUrl={wsUrl}
                        connect
                        audio
                        video={callType === "video"}
                        onDisconnected={() => handleEnd(true)}
                        data-lk-theme="default"
                        className="h-full"
                        style={{ height: "100%" }}
                    >
                        {callType === "video" ? (
                            <VideoConference />
                        ) : (
                            <AudioConference />
                        )}
                    </LiveKitRoom>
                </div>
            </div>
        </div>
    );
}

function IncomingCallBanner({ call }) {
    const dispatch = useDispatch();
    const { roomId, callType, caller } = call;

    const handleAccept = () => {
        getSocket()?.emit("call_accept", { roomId });
        dispatch(clearIncomingCall());
        dispatch(fetchCallToken({ roomId, callType })).catch(() => {});
    };

    const handleDecline = () => {
        getSocket()?.emit("call_decline", { roomId });
        dispatch(clearIncomingCall());
    };

    return (
        <div
            role="alertdialog"
            aria-label={`Incoming ${callType} call`}
            className="fixed inset-x-0 top-4 z-50 mx-auto flex w-[min(92vw,24rem)] items-center gap-3 rounded-2xl border border-indigo-100 bg-card p-3 text-foreground shadow-xl"
        >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600">
                {callType === "video" ? (
                    <Video className="size-5" aria-hidden="true" />
                ) : (
                    <PhoneIncoming className="size-5" aria-hidden="true" />
                )}
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                    {caller?.username || "Someone"}
                </p>
                <p className="text-xs text-muted-foreground">
                    Incoming {callType === "video" ? "video" : "audio"} call
                </p>
            </div>
            <div className="flex shrink-0 gap-2">
                <button
                    type="button"
                    onClick={handleAccept}
                    aria-label="Accept call"
                    title="Accept call"
                    className="grid size-9 place-items-center rounded-full bg-emerald-500 text-white transition-colors hover:bg-emerald-600"
                >
                    <Phone className="size-4" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={handleDecline}
                    aria-label="Decline call"
                    title="Decline call"
                    className="grid size-9 place-items-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600"
                >
                    <PhoneMissed className="size-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

export default function CallModal() {
    const dispatch = useDispatch();
    const { activeCall, incomingCall, error } = useSelector(
        (state) => state.call,
    );

    useEffect(() => {
        if (!error) return;
        toast.error(error);
        dispatch(clearCallError());
    }, [dispatch, error]);

    return (
        <>
            {incomingCall && <IncomingCallBanner call={incomingCall} />}
            {activeCall && (
                <ActiveCallModal key={activeCall.roomId} call={activeCall} />
            )}
        </>
    );
}
