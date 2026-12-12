import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";

const [, , slug, ...words] = process.argv;
if (!slug || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug) || slug === "preface") {
  console.error('请指定文章路径，例如 pnpm new first-post "第一篇文章"');
  process.exitCode = 1;
} else {
  let title = words.join(" ").trim();
  if (!title && process.stdin.isTTY) {
    const input = createInterface({ input: process.stdin, output: process.stdout });
    title = (await input.question("文章标题　")).trim();
    input.close();
  }
  const date = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" }).replace(" ", "T");
  const file = new URL(`../src/content/posts/${slug}.md`, import.meta.url);
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title || slug)}`,
    `date: ${date}+08:00`,
    "category: 随笔",
    "draft: true",
    "---",
    "",
  ];
  try {
    await writeFile(file, frontmatter.join("\n"), { flag: "wx" });
    console.log(`草稿已创建于 src/content/posts/${slug}.md`);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    console.error(`文章 ${slug} 已存在，请使用其他路径。`);
    process.exitCode = 1;
  }
}
