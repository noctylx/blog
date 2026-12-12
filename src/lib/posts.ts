import { getCollection, type CollectionEntry } from "astro:content";
import { site } from "../../site.config";

export type Post = CollectionEntry<"posts">;

export async function getPosts(includeDrafts = import.meta.env.DEV) {
  const posts = await getCollection("posts", post => includeDrafts || !post.data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

// The opening note already had a public URL before it joined the archive.
export function postPath(post: Post) {
  return post.id === "preface" ? "/preface" : `/posts/${post.id}`;
}

const dates = new Intl.DateTimeFormat("en-CA", {
  timeZone: site.timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDate(date: Date) {
  return dates.format(date).replaceAll("-", ".");
}

export function excerpt(post: Post) {
  if (post.data.description) return post.data.description;
  const text = (post.body ?? "")
    .replace(/```.*?```/gs, "")
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}
