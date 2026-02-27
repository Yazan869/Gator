import { eq, desc, inArray } from "drizzle-orm";
import { db } from "../index.js";
import { posts, feedFollows } from "../schema.js";

export async function createPost(data: {
  title: string;
  url: string;
  description: string | null;
  publishedAt: Date;
  feedId: string;
}) {
  return await db.insert(posts)
    .values(data)
    .onConflictDoNothing()
    .returning();
}

export async function getPostsForUser(userId: string, limit: number = 2) {
  const followedFeeds = await db.select({ feedId: feedFollows.feedId })
    .from(feedFollows)
    .where(eq(feedFollows.userId, userId));

  if (followedFeeds.length === 0) return [];

  const feedIds = followedFeeds.map(f => f.feedId);

  return await db.select()
    .from(posts)
    .where(inArray(posts.feedId, feedIds))
    .orderBy(desc(posts.publishedAt))
    .limit(limit);
}
