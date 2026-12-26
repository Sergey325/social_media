import {useEffect, useState} from "react";
import {useParams} from "react-router-dom";
import {useSelector} from "react-redux";
import {RootState} from "../../index";
import axios from "axios";
import Navbar from "../navbar";
import UserWidget from "../widgets/UserWidget";
import {User} from "../../../types";
import FriendListWidget from "../widgets/FriendListWidget";
import PostsWidget from "../widgets/PostsWidgets";
import toast from "react-hot-toast";
import {ClipLoader} from "react-spinners";

const ProfilePage = () => {
    const [visitedUser, setVisitedUser] = useState<User | null>()
    const {userId} = useParams();
    const token = useSelector((state: RootState) => state.token);
    // changes when the logged-in user adds/removes a friend -> refresh visited profile (friends counter)
    const ownFriendsKey = useSelector((state: RootState) => (state.currentUser?.friends ?? []).map(f => f._id).join(","));

    // The visited profile is kept in local state only: redux holds just the logged-in user.
    useEffect(() => {
        let cancelled = false;

        const getUser = async () => {
            try {
                const response = await axios.get(`${process.env.REACT_APP_ENDPOINT}/users/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!cancelled) setVisitedUser(response.data as User)
            } catch (error) {
                if (!cancelled) toast.error(`Error fetching user: ${error}`)
            }
        };
        getUser();

        return () => {
            cancelled = true;
        };
    }, [token, userId, ownFriendsKey]);

    useEffect(() => {
        setVisitedUser(null)
    }, [userId]);

    if (!userId || !visitedUser) return null;

    return (
        <div>
            <Navbar/>
            {
                visitedUser._id === userId
                ?
                <div className="lg:flex w-full mt-16 py-8 px-[6%] justify-center gap-8">
                    <div className="lg:basis-1/4 flex flex-col gap-8 pb-8 lg:pb-0">
                        <UserWidget user={visitedUser}
                                    pictureUrl={visitedUser._id === userId ? visitedUser.pictureUrl : ""}/>
                        <FriendListWidget userId={userId} visited/>
                    </div>
                    <div className="lg:basis-5/12 flex flex-col -mt-8">
                        <PostsWidget userId={userId} isProfile/>
                    </div>
                </div>
                :
                <div className="flex justify-center items-center h-[100vh]">
                    <ClipLoader  color="#33DDFB" size={100}/>
                </div>
            }
        </div>
    );
};

export default ProfilePage;