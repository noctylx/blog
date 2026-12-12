import type { APIRoute } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { render } from "astro:content";
import { Feed } from "feed";
import { site } from "../../site.config";
import { excerpt, getPosts, postPath } from "../lib/posts";

export const GET: APIRoute = async () => {
  const posts = await getPosts(false);
  const feed = new Feed({
    id: site.url,
    link: site.url,
    title: site.title,
    description: site.description,
    language: "zh-CN",
    author: { name: site.name, link: site.github, email: site.email },
    feedLinks: { atom: new URL("/feed.xml", site.url).href },
    updated: posts[0]?.data.date,
    copyright: "CC BY-NC-ND 4.0 © noctyl",
  });

  const container = await AstroContainer.create();
  for (const post of posts.slice(0, 20)) {
    const link = new URL(postPath(post), site.url).href;
    const { Content } = await render(post);
    const html = await container.renderToString(Content);
    const content = html.replace(/(\s(?:src|href)=")(?![a-z]+:)([^"]+)"/gi,
      (_, attr, path) => `${attr}${new URL(path, link).href}"`);

    feed.addItem({
      id: link,
      title: post.data.title,
      date: post.data.date,
      category: [post.data.category, ...post.data.tags].map(term => ({ term })),
      description: excerpt(post),
      link,
      content,
    });
  }
  return new Response(feed.atom1(), { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
};
