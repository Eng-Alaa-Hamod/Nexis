import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
    import.meta.env.VITE_BACK_END_URL ||
    "http://localhost:5000";

export const fetchCallToken = createAsyncThunk(
    "call/fetchCallToken",
    async ({ roomId, callType }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.post(
                `${API_URL}/api/calls/token`,
                { roomId },
                getAuthConfig(getState().user.token)
            );
            return { ...res.data.data, roomId, callType };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Could not start the call"));
        }
    }
);

const initialState = {
    activeCall: null,
    incomingCall: null,
    isStartingCall: false,
    error: null,
};

const callSlice = createSlice({
    name: "call",
    initialState,
    reducers: {
        setIncomingCall(state, action) {
            if (!state.activeCall) state.incomingCall = action.payload;
        },
        clearIncomingCall(state) {
            state.incomingCall = null;
        },
        clearIncomingCallForRoom(state, action) {
            if (state.incomingCall?.roomId === action.payload) {
                state.incomingCall = null;
            }
        },
        clearActiveCall(state) {
            state.activeCall = null;
        },
        clearCallForRoom(state, action) {
            const roomId = action.payload;
            if (state.activeCall?.roomId === roomId) state.activeCall = null;
            if (state.incomingCall?.roomId === roomId) state.incomingCall = null;
        },
        clearCallError(state) {
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCallToken.pending, (state) => {
                state.isStartingCall = true;
                state.error = null;
            })
            .addCase(fetchCallToken.fulfilled, (state, action) => {
                state.isStartingCall = false;
                state.error = null;
                state.incomingCall = null;
                state.activeCall = action.payload;
            })
            .addCase(fetchCallToken.rejected, (state, action) => {
                state.isStartingCall = false;
                state.error = action.payload || "Could not start the call";
            });
    },
});

export const {
    setIncomingCall,
    clearIncomingCall,
    clearIncomingCallForRoom,
    clearActiveCall,
    clearCallForRoom,
    clearCallError,
} = callSlice.actions;

export default callSlice.reducer;
