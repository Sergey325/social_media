import User from "../models/User.js";

const formatFriend = ({ _id, firstName, lastName, occupation, location, pictureUrl }) => (
    { _id, firstName, lastName, occupation, location, pictureUrl }
);

// friends are stored as an array of id strings; resolve them to public profile data.
// Users that no longer exist are skipped.
const resolveFriends = async (friendIds = []) => {
    const friends = await Promise.all(friendIds.map((id) => User.findById(id)));
    return friends.filter(Boolean).map(formatFriend);
};

// READ
export const getUser = async (req, res) => {
    try {
        const { id } = req.params
        const user = await User.findById(id).select("-password")

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const friends = await resolveFriends(user.friends)

        res.status(200).json({ ...user.toObject(), friends })
    } catch (e) {
        res.status(404).json({ message: e.message })
    }
}

export const getUserFriends = async (req, res) => {
    try {
        const { id } = req.params
        const user = await User.findById(id)

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        res.status(200).json(await resolveFriends(user.friends));
    } catch (e) {
        res.status(404).json({ message: e.message })
    }
}

// UPDATE
// Toggles friendship between the authenticated user and :friendId.
// Responds with the updated friends list of the authenticated user.
export const addRemoveFriend = async (req, res) => {
    try {
        const { id: userId, friendId } = req.params

        // only the owner of the token may change their own friends
        if (req.user.id !== userId) {
            return res.status(403).json({ message: "Forbidden" })
        }
        if (userId === friendId) {
            return res.status(400).json({ message: "You cannot add yourself as a friend" })
        }

        const [user, friend] = await Promise.all([
            User.findById(userId),
            User.findById(friendId),
        ])
        if (!user || !friend) {
            return res.status(404).json({ message: "User not found" })
        }

        // atomic update of both sides, no read-modify-write of whole arrays
        const isFriend = user.friends.map(String).includes(friendId)
        const [userOp, friendOp] = isFriend
            ? [{ $pull: { friends: friendId } }, { $pull: { friends: userId } }]
            : [{ $addToSet: { friends: friendId } }, { $addToSet: { friends: userId } }]

        const [updatedUser] = await Promise.all([
            User.findByIdAndUpdate(userId, userOp, { new: true }),
            User.findByIdAndUpdate(friendId, friendOp),
        ])

        res.status(200).json(await resolveFriends(updatedUser.friends))
    } catch (e) {
        res.status(404).json({ message: e.message })
    }
}
