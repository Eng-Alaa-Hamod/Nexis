export const getAuthConfig = (token) => ({
    headers: {
        Authorization: `Bearer ${token}`
    }
});
