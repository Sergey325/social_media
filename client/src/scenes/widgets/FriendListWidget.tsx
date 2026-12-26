import {useDispatch, useSelector} from "react-redux";
import {RootState} from "../../index";
import {useEffect, useState} from "react";
import axios from "axios";
import {setFriends} from "../../state";
import WidgetWrapper from "../../components/UI/WidgetWrapper";
import Friend from "../../components/Friend";
import {FriendType} from "../../../types"
import toast from "react-hot-toast";

type Props = {
    userId: string
    visited?: boolean
};

/**
 * - own list (`visited` is false): friends live in redux (`currentUser.friends`)
 * - someone else's list (`visited`): friends live ONLY in local state, redux is never touched
 */
const FriendListWidget = ({userId, visited}: Props) => {
    const dispatch = useDispatch();
    const token = useSelector((state: RootState) => state.token);
    const ownFriends = useSelector((state: RootState) => state.currentUser?.friends) as FriendType[] | undefined;
    const [visitedFriends, setVisitedFriends] = useState<FriendType[]>([]);

    // Changes when the logged-in user adds/removes anybody, so the visited list
    // (which may contain the logged-in user) gets refreshed.
    const ownFriendsKey = (ownFriends ?? []).map(friend => friend._id).join(",");

    useEffect(() => {
        let cancelled = false;

        const getFriends = async () => {
            try {
                const response = await axios.get(`${process.env.REACT_APP_ENDPOINT}/users/${userId}/friends`, {
                    headers: {Authorization: `Bearer ${token}`},
                });
                if (cancelled) return;
                if (visited) {
                    setVisitedFriends(response.data);
                } else {
                    dispatch(setFriends({friends: response.data}));
                }
            } catch (error) {
                if (!cancelled) toast.error(`Error fetching friends: ${error}`);
            }
        };

        getFriends();

        return () => {
            cancelled = true;
        };
        // ownFriendsKey is intentionally a dependency only for the visited list;
        // for the own list the response itself updates redux, so it must not retrigger a fetch.
    }, [dispatch, token, userId, visited, visited ? ownFriendsKey : null]); // eslint-disable-line react-hooks/exhaustive-deps

    const friends = visited ? visitedFriends : ownFriends;

    if(!friends?.length){
        return null
    }
    return (
        <WidgetWrapper>
            <p className="text-neutral-dark text-base mb-3">
                Friend List
            </p>
            <div className="flex flex-col gap-6">
                {friends.map((friend) => (
                    <Friend
                        key={friend._id}
                        friendId={friend._id}
                        name={`${friend.firstName} ${friend.lastName}`}
                        subtitle={friend.occupation}
                        userPictureUrl={friend.pictureUrl}
                    />)
                )}
            </div>
        </WidgetWrapper>
    );
};

export default FriendListWidget;
