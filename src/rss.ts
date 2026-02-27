import { XMLParser } from "fast-xml-parser";

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    items: RSSItem[];
  };
};

export async function fetchFeed(url: string): Promise<RSSFeed> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "gator",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.statusText}`);
  }

  const xmlString = await response.text();
  const parser = new XMLParser();
  const rawData = parser.parse(xmlString);

  const channel = rawData.rss?.channel;
  if (!channel) {
    throw new Error("Invalid RSS feed: missing channel field.");
  }

  const feed: RSSFeed = {
    channel: {
      title: channel.title || "",
      link: channel.link || "",
      description: channel.description || "",
      items: [],
    },
  };

  let rawItems = channel.item || [];
  if (!Array.isArray(rawItems)) {
    rawItems = [rawItems];
  }

  for (const item of rawItems) {
    if (item.title && item.link) {
      feed.channel.items.push({
        title: item.title,
        link: item.link,
        description: item.description || "",
        pubDate: item.pubDate || "",
      });
    }
  }

  return feed;
}
