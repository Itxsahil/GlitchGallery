import { useState, useEffect, useRef } from "react";
import { imageService } from "../services/imageService";
import { voteService } from "../services/voteService";
import { getUser } from "../actions/auth";

const Gallery = () => {
  const [images, setImages] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [user, setUser] = useState(null);
  const [userVotes, setUserVotes] = useState({});
  const [sortBy, setSortBy] = useState("recent");
  const observerTarget = useRef(null);

  // Load user
  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const userData = await getUser();
    setUser(userData);
  };

  // Load images
  useEffect(() => {
    loadImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sortBy]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading]);

  const loadImages = async () => {
    if (loading) return;

    setLoading(true);
    try {
      const result = await imageService.getPublicImages(page, sortBy);
      
      if (page === 1) {
        setImages(result.documents);
      } else {
        setImages((prev) => [...prev, ...result.documents]);
      }

      setHasMore(result.documents.length === 20); // IMAGES_PER_PAGE

      // Load user votes if logged in
      if (user) {
        const votes = {};
        for (const img of result.documents) {
          const vote = await voteService.getUserVote(user.$id, img.$id);
          if (vote) votes[img.$id] = vote.voteType;
        }
        setUserVotes((prev) => ({ ...prev, ...votes }));
      }
    } catch (error) {
      console.error("Load images error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (imageId, voteType) => {
    if (!user) {
      alert("Please log in to vote");
      return;
    }

    try {
      const result = await voteService.vote(user.$id, "image", imageId, voteType);

      // Update local state
      if (result.action === "removed") {
        setUserVotes((prev) => {
          const newVotes = { ...prev };
          delete newVotes[imageId];
          return newVotes;
        });
      } else {
        setUserVotes((prev) => ({ ...prev, [imageId]: voteType }));
      }

      // Update image vote counts
      setImages((prev) =>
        prev.map((img) => {
          if (img.$id === imageId) {
            const upvotes = img.upvotes || 0;
            const downvotes = img.downvotes || 0;

            if (result.action === "removed") {
              return {
                ...img,
                upvotes: voteType === "upvote" ? upvotes - 1 : upvotes,
                downvotes: voteType === "downvote" ? downvotes - 1 : downvotes,
              };
            } else if (result.action === "updated") {
              return {
                ...img,
                upvotes: voteType === "upvote" ? upvotes + 1 : upvotes - 1,
                downvotes: voteType === "downvote" ? downvotes + 1 : downvotes - 1,
              };
            } else {
              return {
                ...img,
                upvotes: voteType === "upvote" ? upvotes + 1 : upvotes,
                downvotes: voteType === "downvote" ? downvotes + 1 : downvotes,
              };
            }
          }
          return img;
        })
      );
    } catch (error) {
      console.error("Vote error:", error);
    }
  };

  const handleDownload = async (image) => {
    try {
      const response = await fetch(image.fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${image.title}.${image.mimeType.split("/")[1]}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Download error:", error);
      alert("Failed to download image");
    }
  };

  const handleSortChange = (newSort) => {
    setSortBy(newSort);
    setPage(1);
    setImages([]);
    setHasMore(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Glitch Gallery</h1>
              <p className="text-sm text-gray-500">Explore public images</p>
            </div>

            {/* Sort Options */}
            <div className="flex gap-2">
              <button
                onClick={() => handleSortChange("recent")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  sortBy === "recent"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Recent
              </button>
              <button
                onClick={() => handleSortChange("popular")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  sortBy === "popular"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Popular
              </button>
              <button
                onClick={() => handleSortChange("trending")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  sortBy === "trending"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Trending
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Gallery Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {images.map((image) => (
            <div
              key={image.$id}
              className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
            >
              {/* Image */}
              <div className="relative aspect-square bg-gray-100">
                <img
                  src={image.thumbnailUrl || image.fileUrl}
                  alt={image.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>

              {/* Content */}
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-1 truncate">
                  {image.title}
                </h3>
                {image.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {image.description}
                  </p>
                )}

                {/* Tags */}
                {image.tags && image.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {image.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-between">
                  {/* Votes */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleVote(image.$id, "upvote")}
                      disabled={!user}
                      className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                        userVotes[image.$id] === "upvote"
                          ? "bg-green-100 text-green-600"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      } disabled:opacity-50`}
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                      </svg>
                      <span className="text-xs font-medium">{image.upvotes || 0}</span>
                    </button>

                    <button
                      onClick={() => handleVote(image.$id, "downvote")}
                      disabled={!user}
                      className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                        userVotes[image.$id] === "downvote"
                          ? "bg-red-100 text-red-600"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      } disabled:opacity-50`}
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                      </svg>
                      <span className="text-xs font-medium">{image.downvotes || 0}</span>
                    </button>
                  </div>

                  {/* Download */}
                  <button
                    onClick={() => handleDownload(image)}
                    className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
                    title="Download"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Infinite Scroll Trigger */}
        <div ref={observerTarget} className="h-10" />

        {/* No More Images */}
        {!hasMore && images.length > 0 && (
          <div className="text-center py-8 text-gray-500">
            No more images to load
          </div>
        )}

        {/* No Images */}
        {!loading && images.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">No public images yet</p>
            <p className="text-gray-400 text-sm mt-2">Be the first to upload!</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Gallery;