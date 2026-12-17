export const metrics = {
  views: "Tayangan",
  likes: "Suka",
  replies: "Balasan",
  reposts: "Repost",
  quotes: "Kutipan",
};
export function totals(posts) {
  return Object.fromEntries(
    Object.keys(metrics).map((key) => [
      key,
      posts.length && posts.every((p) => Number.isFinite(p[key]))
        ? posts.reduce((n, p) => n + p[key], 0)
        : null,
    ]),
  );
}
export function sentPosts(data) {
  return data.posts
    .filter((p) => p.state === 2)
    .sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
}
