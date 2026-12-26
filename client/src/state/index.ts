import {createSlice, PayloadAction} from "@reduxjs/toolkit"
import {Chat, FriendType, Post, User} from "../../types";

interface mainState {
    mode: string,
    currentUser: User | null
    token: string | null
    selectedChat: Chat | null
    posts: Post[]
}

const initialState: mainState = {
    mode: "light",
    currentUser: null,
    token: null,
    selectedChat: null,
    posts: [],
}

export const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setMode: (state) => {
            state.mode = state.mode === "light" ? "dark" : "light";
        },
        setLogin: (state, action: PayloadAction<{ user: User; token: string }>) => {
            state.currentUser = action.payload.user;
            state.token = action.payload.token;
        },
        setLogout: (state) => {
            state.currentUser = null;
            state.token = null;
        },
        // Updates friends of the LOGGED-IN user only. Data of visited profiles must never be stored here.
        setFriends: (state, action: PayloadAction<{ friends: FriendType[] }>) => {
            if(state.currentUser){
                state.currentUser.friends = action.payload.friends
            } else {
                console.error("user friends non-existent")
            }
        },
        setPosts: (state, action: PayloadAction<{ posts: Post[] }>) => {
            state.posts = action.payload.posts
        },
        setPost: (state, action: PayloadAction<{ post: Post }>) => {
            const updatedPosts = state.posts.map(post => {
                if(post._id === action.payload.post._id) return action.payload.post
                return post
            })
            state.posts = updatedPosts
        },
        setSelectedChat: (state, action: PayloadAction<{ chat: Chat | null }>) => {
            state.selectedChat = action.payload.chat
        }
    }
})

export const {
    setMode,
    setLogin,
    setLogout,
    setFriends,
    setPosts,
    setPost,
    setSelectedChat,
} = authSlice.actions;
export default authSlice.reducer;