import { and, eq } from "drizzle-orm";
import { db } from "../index.js";
import { feedFollows, feeds, users } from "../schema.js";

export async function createFeedFollow(userId: string, feedId: string) {
  const [inserted] = await db.insert(feedFollows)
    .values({ userId, feedId })
    .returning();

  const [result] = await db
    .select({
      id: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,
      feedName: feeds.name,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.id, inserted!.id));

  return result;
}

export async function getFeedFollowsForUser(userName: string) {
  return await db
    .select({
      feedName: feeds.name,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .where(eq(users.name, userName));
}

export async function deleteFeedFollow(userId: string, url: string) {
  const feedResult = await db
    .select({ id: feeds.id })
    .from(feeds)
    .where(eq(feeds.url, url))
    .limit(1);

  if (feedResult.length === 0) {
    return null;
  }

  const feedId = feedResult[0]!.id;

  const deleteResult = await db
    .delete(feedFollows)
    .where(
      and(
        eq(feedFollows.userId, userId),
        eq(feedFollows.feedId, feedId)
      )
    )
    .returning();

  return deleteResult.length > 0 ? deleteResult[0] : null;
}
