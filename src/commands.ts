import { readConfig, setUser } from "./config.js";
import { createUser, getUserByName, deleteAllUsers, getUsers } from "./db/queries/users.js";
import { createFeed, getAllFeeds, getFeedByUrl, getNextFeedToFetch, markFeedFetched } from "./db/queries/feeds.js";
import { createFeedFollow, getFeedFollowsForUser, deleteFeedFollow } from "./db/queries/feed_follows.js";
import { createPost, getPostsForUser } from "./db/queries/posts.js";
import { fetchFeed } from "./rss.js";
import type { User } from "./db/schema.js";


export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
export type UserCommandHandler = (cmdName: string, user: User, ...args: string[]) => Promise<void>;
export type CommandsRegistry = { handlers: Record<string, CommandHandler>; };

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const config = await readConfig();
    if (!config.currentUserName) throw new Error("You must be logged in.");
    const user = await getUserByName(config.currentUserName);
    if (!user) throw new Error("Current user not found.");
    return await handler(cmdName, user, ...args);
  };
}


export async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) throw new Error("Username required.");
  const user = await getUserByName(args[0]!);
  if (!user) throw new Error("User does not exist.");
  await setUser(args[0]!);
  console.log(`User set to: ${args[0]}`);
}

export async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length === 0) throw new Error("Username required.");
  const existing = await getUserByName(args[0]!);
  if (existing) throw new Error("User already exists.");
  await createUser(args[0]!);
  await setUser(args[0]!);
  console.log("User registered.");
}

export async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
  await deleteAllUsers();
  console.log("Database reset.");
}

export async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
  const config = await readConfig();
  const all = await getUsers();
  for (const u of all) {
    console.log(`* ${u.name}${u.name === config.currentUserName ? " (current)" : ""}`);
  }
}

export async function handlerListFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const all = await getAllFeeds();
  for (const f of all) {
    console.log(`* Name: ${f.feedName}, URL: ${f.url}, Created By: ${f.userName}`);
  }
}

export async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length < 1) throw new Error("Usage: agg <time_between_reqs>");
  const timeBetweenRequests = parseDuration(args[0]!);
  console.log(`Aggregator started: collecting feeds every ${args[0]}`);

  const runScrape = async () => {
    const feed = await getNextFeedToFetch();
    if (!feed) return;
    await markFeedFetched(feed.id);
    const data = await fetchFeed(feed.url);
    
    let count = 0;
    for (const item of data.channel.items) {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      const result = await createPost({
        title: item.title,
        url: item.link,
        description: item.description,
        publishedAt: isNaN(pubDate.getTime()) ? new Date() : pubDate,
        feedId: feed.id
      });
      if (result && result.length > 0) count++;
    }
    console.log(`Found ${data.channel.items.length} items on ${feed.name}. Saved ${count} new posts.`);
  };

  await runScrape();
  const interval = setInterval(() => runScrape().catch(console.error), timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("\nStopping aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}


export async function handlerAddFeed(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length < 2) throw new Error("Usage: addfeed <name> <url>");
  const feed = await createFeed(args[0]!, args[1]!, user.id);
  await createFeedFollow(user.id, feed.id);
  console.log("Feed added and followed.");
}

export async function handlerFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length < 1) throw new Error("Usage: follow <url>");
  const feed = await getFeedByUrl(args[0]!);
  if (!feed) throw new Error("Feed not found.");
  await createFeedFollow(user.id, feed.id);
  console.log(`Following: ${feed.name}`);
}

export async function handlerFollowing(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const follows = await getFeedFollowsForUser(user.name);
  console.log(`${user.name} is following:`);
  for (const f of follows) console.log(`* ${f.feedName}`);
}

export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  if (args.length < 1) throw new Error("Usage: unfollow <url>");
  await deleteFeedFollow(user.id, args[0]!);
  console.log("Unfollowed.");
}

export async function handlerBrowse(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const limit = args.length > 0 ? parseInt(args[0]!) : 2;
  const posts = await getPostsForUser(user.id, isNaN(limit) ? 2 : limit);

  if (posts.length === 0) {
    console.log("No posts found. Try running 'agg' in another terminal.");
    return;
  }

  console.log(`--- Showing last ${posts.length} posts for ${user.name} ---`);
  for (const post of posts) {
    console.log(`\n* ${post.title}`);
    console.log(`  Published: ${post.publishedAt.toLocaleString()}`);
    console.log(`  Link:      ${post.url}`);
  }
}


function parseDuration(d: string): number {
  const match = d.match(/^(\d+)(ms|s|m|h)$/);
  if (!match) throw new Error("Invalid duration format.");
  const val = parseInt(match[1]!);
  const unit = match[2];
  if (unit === "ms") return val;
  if (unit === "s") return val * 1000;
  if (unit === "m") return val * 60000;
  return val * 3600000;
}

export function registerCommand(r: CommandsRegistry, n: string, h: CommandHandler) { r.handlers[n] = h; }

export async function runCommand(r: CommandsRegistry, n: string, ...a: string[]) {
  const h = r.handlers[n];
  if (!h) throw new Error(`Unknown: ${n}`);
  await h(n, ...a);
}
