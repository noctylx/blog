import type { APIRoute } from "astro";
import { formatDate, getPosts, postPath } from "../lib/posts";

export interface SearchEntry {
  title: string;
  date: string;
  href: string;
  text: string;
}

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  return Response.json(posts.map((post): SearchEntry => ({
    title: post.data.title,
    date: formatDate(post.data.date),
    href: postPath(post),
    text: [post.data.title, post.data.category, ...post.data.tags, post.data.description, post.body]
      .join("\n").toLowerCase(),
  })));
};
