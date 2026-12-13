import { configureStore, combineReducers } from "@reduxjs/toolkit";
import {
    persistStore,
    persistReducer,
    FLUSH,
    REHYDRATE,
    PAUSE,
    PERSIST,
    PURGE,
    REGISTER
} from 'redux-persist'
import userReducer from "./user/userSlice";
import followReducer from "./follow/followSlice";
import blockReducer from "./block/blockSlice";
import postReducer from "./post/postSlice";
import commentReducer from "./comment/commentSlice";
import storyReducer from "./storys/storySlice";
import chatReducer from "./chat/chatSlice";

const storage = {
    getItem: (key) => Promise.resolve(localStorage.getItem(key)),
    setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
    removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
};

const rootReducer = combineReducers(
    {
        user: userReducer,
        follow: followReducer,
        block: blockReducer,
        post:postReducer,
        comment: commentReducer,
        story: storyReducer,
        chat: chatReducer
    }
)


const persistConfig = {
    key: 'root',
    storage,
    whitelist: ["user"]
}


const persistedReducer = persistReducer(persistConfig, rootReducer);

export const Store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                ignoredActions: [
                    FLUSH,
                    REHYDRATE,
                    PAUSE,
                    PERSIST,
                    PURGE,
                    REGISTER,
                ],
            },
        }),
});

export const persister = persistStore(Store);