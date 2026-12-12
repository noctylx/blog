import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({
    base: "./src/content/posts",
    pattern: ["**/*.md", "!**/_*.md", "!**/_*/**"],
  }),
  schema: z.object({
    title: z.string().trim().min(1),
    date: z.coerce.date(),
    category: z.string().trim().min(1).default("随笔"),
    description: z.string().trim().optional(),
    tags: z.array(z.string().trim().min(1)).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
