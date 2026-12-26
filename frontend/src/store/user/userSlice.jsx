import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_BACK_END_URL ||
  "http://localhost:5000";

export const register = createAsyncThunk(
    "user/register",
    async ({ username, firstName, secondName, email, password, avatar }, { rejectWithValue }) => {
        try {

            const formData = new FormData();
            formData.append("username", username);
            formData.append("firstName", firstName);
            formData.append("secondName", secondName);
            formData.append("email", email);
            formData.append("password", password);

            if (avatar) {
                formData.append("avatar", avatar);
            }

            const res = await axios.post(`${API_URL}/api/users/register`, formData);
            return res.data.data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Registration failed"));
        }
    }
);

export const login = createAsyncThunk(
    "user/login",
    async ({ email, password }, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/login`, { email, password });
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Login failed"));
        }
    }
);

export const verifyAccount = createAsyncThunk(
    "user/verifyAccount",
    async ({ email, code }, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/verify-account`, { email, code });
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Account verification failed"));
        }
    }
);

export const resendVerification = createAsyncThunk(
    "user/resendVerification",
    async (email, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/resend-verification`, { email });
            return res.data.message;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to resend verification code"));
        }
    }
);

export const forgotPassword = createAsyncThunk(
    "user/forgotPassword",
    async (email, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/forgot-password`, { email });
            return res.data.message;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to request password reset code"));
        }
    }
);

export const verifyResetOtp = createAsyncThunk(
    "user/verifyResetOtp",
    async ({ email, otp }, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/verify-reset-otp`, { email, otp });
            return res.data.data.resetToken;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to verify reset code"));
        }
    }
);

export const resetPassword = createAsyncThunk(
    "user/resetPassword",
    async ({ resetToken, newPassword }, { rejectWithValue }) => {
        try {
            const res = await axios.post(`${API_URL}/api/users/reset-password`, { resetToken, newPassword });
            return res.data.message;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to reset password"));
        }
    }
);

export const getUserById = createAsyncThunk(
    "user/getUserById",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(
                `${API_URL}/api/users/get-user-data/${id}`,
                getAuthConfig(token)
            );
            return res.data.data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to get user"));
        }
    }
);

export const updateUserData = createAsyncThunk(
    "user/updateUserData",
    async (updates, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            let payload = updates;
            let config = getAuthConfig(token);

            if (updates.avatar) {
                const formData = new FormData();
                
                ["firstName", "secondName", "bio"].forEach((key) => {
                    if (updates[key] !== undefined) {
                        formData.append(key, updates[key] ?? "");
                    }
                });

                formData.append("avatar", updates.avatar);
                payload = formData;
                config = getAuthConfig(token);
            }

            const res = await axios.patch(
                `${API_URL}/api/users/update-user-data`,
                payload,
                config
            );
            return res.data.data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update user"));
        }
    }
);

export const updateUserCover = createAsyncThunk(
    "user/updateUserCover",
    async (cover, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const formData = new FormData();
            formData.append("cover", cover);

            const res = await axios.patch(
                `${API_URL}/api/users/update-cover-image`,
                formData,
                getAuthConfig(token)
            );
            return res.data.data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update cover image"));
        }
    }
);

export const updatePrivacy = createAsyncThunk(
    "user/updatePrivacy",
    async (isPrivate, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.patch(
                `${API_URL}/api/users/update-privacy`,
                { isPrivate },
                getAuthConfig(token)
            );
            return res.data.data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update privacy"));
        }
    }
);

export const searchUsers = createAsyncThunk(
    "user/searchUsers",
    async ({ username, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ username, page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/users/search-users?${params}`,
                getAuthConfig(token)
            );
            return res.data.data.users;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to search users"));
        }
    }
);

const userSlice = createSlice({
    name: "user",
    initialState: {
        user: null,
        viewedUser: null,
        token: null,
        searchedUsers: [],
        isLoading: false,
        error: null
    },
    reducers: {
        clearUserError: (state) => {
            state.error = null;
        },
        clearSearchedUsers: (state) => {
            state.searchedUsers = [];
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.searchedUsers = [];
            state.error = null;
            state.isLoading = false;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(register.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(register.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload;
            })
            .addCase(register.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(login.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(login.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
            })
            .addCase(login.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(verifyAccount.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(verifyAccount.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
            })
            .addCase(verifyAccount.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(resendVerification.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(resendVerification.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(resendVerification.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(forgotPassword.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(forgotPassword.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(forgotPassword.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(verifyResetOtp.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(verifyResetOtp.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(verifyResetOtp.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(resetPassword.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(resetPassword.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(resetPassword.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(getUserById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getUserById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.viewedUser = action.payload;
            })
            .addCase(getUserById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(updateUserData.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(updateUserData.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = { ...(state.user || {}), ...action.payload };
            })
            .addCase(updateUserData.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(updateUserCover.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(updateUserCover.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = { ...(state.user || {}), ...action.payload };
            })
            .addCase(updateUserCover.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(updatePrivacy.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(updatePrivacy.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = { ...(state.user || {}), ...action.payload };
            })
            .addCase(updatePrivacy.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(searchUsers.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(searchUsers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.searchedUsers = action.payload;
            })
            .addCase(searchUsers.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    }
});

export const { clearUserError, clearSearchedUsers, logout } = userSlice.actions;
export default userSlice.reducer;
