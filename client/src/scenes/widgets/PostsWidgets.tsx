import {RootState} from "../../index";
import {useDispatch, useSelector} from "react-redux";
import {setPosts} from "../../state";
import {useCallback, useEffect, useRef} from "react";
import axios from "axios";
import PostWidget from "./PostWidget";
import toast from "react-hot-toast";

type Props = {
    userId: string;
    isProfile?: Boolean
};

const LIMIT = 5

const PostsWidget = ({ userId, isProfile = false }: Props) => {
    const posts = useSelector((state: RootState) => state.posts);
    const token = useSelector((state: RootState) => state.token);
    const dispatch = useDispatch()
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    // pagination state lives in refs: changing it must not re-render or re-create the observer
    const pageRef = useRef(1)
    const hasMoreRef = useRef(true)
    const isLoadingRef = useRef(false)
    const generationRef = useRef(0) // invalidates responses of a previous feed (userId / isProfile changed)

    const loadPosts = useCallback(async () => {
        if (isLoadingRef.current || !hasMoreRef.current) return

        const generation = generationRef.current
        const page = pageRef.current
        isLoadingRef.current = true
        try {
            const url = isProfile
                ? `${process.env.REACT_APP_ENDPOINT}/posts/${userId}/posts`
                : `${process.env.REACT_APP_ENDPOINT}/posts`
            // the server returns the first `page * limit` posts, so the response is the whole list
            const response = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` },
                params: { page, limit: LIMIT }
            });
            if (generation !== generationRef.current) return

            const newPosts = response.data
            hasMoreRef.current = newPosts.length >= page * LIMIT
            pageRef.current = page + 1
            dispatch(setPosts({ posts: newPosts }))
        } catch (error) {
            if (generation !== generationRef.current) return
            console.error('Error fetching posts:', error);
            toast.error('Error fetching posts')
        } finally {
            if (generation === generationRef.current) isLoadingRef.current = false
        }
    }, [dispatch, isProfile, token, userId])

    // (re)start the feed from the first page when it changes
    useEffect(() => {
        generationRef.current += 1
        pageRef.current = 1
        hasMoreRef.current = true
        isLoadingRef.current = false
        loadPosts()
    }, [loadPosts])

    useEffect(() => {
        return () => {
            generationRef.current += 1
            dispatch(setPosts({posts: []}))
        }
    }, [dispatch]);

    // One observer on a sentinel below the list. It is re-created only when the amount of posts changes,
    // (an observer fires right after observe(), so the feed keeps loading until the viewport is filled)
    // and starts loading before the user reaches the very end, so new posts appear off-screen.
    useEffect(() => {
        const node = sentinelRef.current
        if (!node) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) loadPosts()
            },
            { rootMargin: "0px 0px 600px 0px" }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [loadPosts, posts.length])

    return (
        <>
            {posts.map(
                ({ _id, userId, firstName, lastName, description, location, pictureUrl, userPictureUrl, likes, comments }) => (
                    <div key={_id} className="mt-8">
                        <PostWidget
                            postId={_id}
                            postUserId={userId}
                            name={`${firstName} ${lastName}`}
                            description={description}
                            location={location}
                            pictureUrl={pictureUrl}
                            userPictureUrl={userPictureUrl}
                            likes={likes}
                            comments={comments}
                        />
                    </div>
                )
            )}
            <div ref={sentinelRef} aria-hidden="true"/>
        </>
    );
};

export default PostsWidget;
