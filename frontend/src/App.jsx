import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/protect/ProtectedRoute.jsx";
import ProtectAuthRoute from "./components/protect/ProtectAuthRoute.jsx";
import AppSidebar from "./components/layout/AppSidebar.jsx";
import { useIsMobile } from "./hooks/use-mobile";
import { BottomNavbar } from "./components/layout/bottomNavbar.jsx";
import MainSpinnerPages from "./components/spinner/MainSpinnerPages.jsx";
import { useSocket } from "./hooks/useSocket";
import CallModal from "./components/chat/CallModal.jsx";

const Login = lazy(() => import("./pages/auth/Login.jsx"));
const Signup = lazy(() => import("./pages/auth/Signup.jsx"));
const VerifyAccount = lazy(() => import("./pages/auth/VerifyAccount.jsx"));
const Feed = lazy(() => import("./pages/posts/Feed.jsx"));
const SearchPosts = lazy(() => import("./pages/posts/SearchPosts.jsx"));
const PostById = lazy(() => import("./pages/posts/PostById.jsx"));
const CreatePost = lazy(() => import("./pages/posts/CreatePost.jsx"));
const UpdatePost = lazy(() => import("./pages/posts/UpdatePost.jsx"));
const CreateStory = lazy(() => import("./pages/stories/CreateStory.jsx"));
const UpdateStory = lazy(() => import("./pages/stories/UpdateStory.jsx"));
const Profile = lazy(() => import("./pages/user/Profile.jsx"));
const DiscoverUser = lazy(() => import("./pages/user/DiscoverUser.jsx"));
const FollowRequests = lazy(() => import("./pages/follow/FollowRequests.jsx"));
const Chat = lazy(() => import("./pages/chat/Chat.jsx"));
const AccountSettings = lazy(
    () => import("./pages/settings/AccountSettings.jsx"),
);
const ErrorPage = lazy(() => import("./pages/ErrorPage.jsx"));

function ResponsiveLayout() {
    return useIsMobile() ? <BottomNavbar /> : <AppSidebar />;
}

function App() {
    useSocket();

    return (
        <Suspense fallback={<MainSpinnerPages />}>
            <Routes>
                <Route element={<ProtectAuthRoute />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/verify-account" element={<VerifyAccount />} />
                </Route>
                <Route element={<ProtectedRoute />}>
                    <Route element={<ResponsiveLayout />}>
                        <Route path="/" element={<Feed />} />
                        <Route path="/feed" element={<Feed />} />

                        <Route path="/posts/search" element={<SearchPosts />} />
                        <Route path="/posts/create" element={<CreatePost />} />
                        <Route
                            path="/posts/:postId/edit"
                            element={<UpdatePost />}
                        />
                        <Route path="/posts/:postId" element={<PostById />} />

                        <Route
                            path="/stories/create"
                            element={<CreateStory />}
                        />
                        <Route
                            path="/stories/:storyId/edit"
                            element={<UpdateStory />}
                        />

                        <Route
                            path="/users/discover"
                            element={<DiscoverUser />}
                        />
                        <Route path="/users/:userId" element={<Profile />} />
                        <Route
                            path="/follow/requests"
                            element={<FollowRequests />}
                        />
                        <Route path="/chat" element={<Chat />} />

                        <Route
                            path="/settings/account"
                            element={<AccountSettings />}
                        />
                    </Route>
                </Route>

                <Route path="*" element={<ErrorPage />} />
            </Routes>
            <CallModal />
        </Suspense>
    );
}

export default App;
