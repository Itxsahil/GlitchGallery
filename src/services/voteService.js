import { databases, ID, Query } from "../lib/appwrite";
import { DATABASE_ID, COLLECTION_VOTES } from "../lib/constants";
import { imageService } from "./imageService";

export const voteService = {
  /**
   * Vote on an image or collection
   */
  async vote(userId, targetType, targetId, voteType) {
    try {
      // Check if user already voted
      const existingVote = await this.getUserVote(userId, targetId);

      if (existingVote) {
        // If same vote type, remove vote (toggle off)
        if (existingVote.voteType === voteType) {
          await this.removeVote(userId, targetId, targetType);
          return { action: "removed", voteType };
        } else {
          // If different vote type, update vote
          await this.updateVote(existingVote.$id, voteType, targetType, targetId);
          return { action: "updated", voteType };
        }
      } else {
        // Create new vote
        await databases.createDocument(
          DATABASE_ID,
          COLLECTION_VOTES,
          ID.unique(),
          {
            userId,
            targetType,
            targetId,
            voteType,
          }
        );

        // Update target's vote count
        await this.updateVoteCount(targetType, targetId, voteType, 1);
        return { action: "created", voteType };
      }
    } catch (error) {
      console.error("Vote error:", error);
      throw error;
    }
  },

  /**
   * Get user's vote on a target
   */
  async getUserVote(userId, targetId) {
    try {
      const result = await databases.listDocuments(DATABASE_ID, COLLECTION_VOTES, [
        Query.equal("userId", userId),
        Query.equal("targetId", targetId),
        Query.limit(1),
      ]);

      return result.documents[0] || null;
    } catch (error) {
      console.error("Get user vote error:", error);
      return null;
    }
  },

  /**
   * Remove vote
   */
  async removeVote(userId, targetId, targetType) {
    try {
      const vote = await this.getUserVote(userId, targetId);
      if (!vote) return;

      // Delete vote document
      await databases.deleteDocument(DATABASE_ID, COLLECTION_VOTES, vote.$id);

      // Update target's vote count
      await this.updateVoteCount(targetType, targetId, vote.voteType, -1);
    } catch (error) {
      console.error("Remove vote error:", error);
      throw error;
    }
  },

  /**
   * Update existing vote
   */
  async updateVote(voteId, newVoteType, targetType, targetId) {
    try {
      const vote = await databases.getDocument(DATABASE_ID, COLLECTION_VOTES, voteId);
      const oldVoteType = vote.voteType;

      // Update vote document
      await databases.updateDocument(DATABASE_ID, COLLECTION_VOTES, voteId, {
        voteType: newVoteType,
      });

      // Decrement old vote type
      await this.updateVoteCount(targetType, targetId, oldVoteType, -1);
      // Increment new vote type
      await this.updateVoteCount(targetType, targetId, newVoteType, 1);
    } catch (error) {
      console.error("Update vote error:", error);
      throw error;
    }
  },

  /**
   * Update vote count on target
   */
  async updateVoteCount(targetType, targetId, voteType, increment) {
    try {
      if (targetType === "image") {
        const image = await imageService.getImage(targetId);
        const field = voteType === "upvote" ? "upvotes" : "downvotes";
        const newCount = Math.max(0, (image[field] || 0) + increment);

        await imageService.updateImage(targetId, { [field]: newCount });
      }
      // Add collection vote count update here if needed
    } catch (error) {
      console.error("Update vote count error:", error);
    }
  },

  /**
   * Get vote counts for a target
   */
  async getVoteCounts(targetId) {
    try {
      const votes = await databases.listDocuments(DATABASE_ID, COLLECTION_VOTES, [
        Query.equal("targetId", targetId),
      ]);

      const upvotes = votes.documents.filter((v) => v.voteType === "upvote").length;
      const downvotes = votes.documents.filter((v) => v.voteType === "downvote").length;

      return { upvotes, downvotes };
    } catch (error) {
      console.error("Get vote counts error:", error);
      return { upvotes: 0, downvotes: 0 };
    }
  },
};