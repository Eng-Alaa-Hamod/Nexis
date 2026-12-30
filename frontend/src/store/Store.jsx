import { configureStore, combineReducers } from "@reduxjs/toolkit";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  createTransform,
} from "redux-persist";
import userReducer, { logout } from "./user/userSlice";
import followReducer from "./follow/followSlice";
import blockReducer from "./block/blockSlice";
import postReducer from "./post/postSlice";
import commentReducer from "./comment/commentSlice";
import storyReducer from "./storys/storySlice";
import chatReducer from "./chat/chatSlice";
import callReducer from "./call/callSlice";
import notificationReducer from "./notification/notificationSlice";

const storage = {
  getItem: (key) => Promise.resolve(localStorage.getItem(key)),
  setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
  removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
};

const appReducer = combineReducers({
  user: userReducer,
  follow: followReducer,
  block: blockReducer,
  post: postReducer,
  comment: commentReducer,
  story: storyReducer,
  chat: chatReducer,
  call: callReducer,
  notification: notificationReducer,
});

const rootReducer = (state, action) => {
  // اذا الاجراء الحالي هو تسجيل الخروج اعمل الحالة غير معروفة 
  // اذا الحالة غير معروفة المخزن لحالها برجعا للشكل الاساسي الاولي
  // هيك اذا اجا مستخدم جديد بنفس المتصفح مابصير اختلاط بالقيم المخزنة في ال local 
  if (action.type === logout.type) {
    state = undefined;
  }
  return appReducer(state, action);
};

// avoid infinity loading that may saved with user info in local storage
const userTransform = createTransform((state) => state, (state) => (state ? { ...state, isLoading: false } : state));

const persistConfig = {
  key: "root",
  storage,
  whitelist: ["user"],
  transforms: [userTransform],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const Store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persister = persistStore(Store);
