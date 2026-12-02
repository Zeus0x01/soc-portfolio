import {
  getPublicNote,
  getPublicProfile,
  listPublicCategories,
  listPublicPosts,
  listPublicTags,
} from "../lib/cms/public";

async function main(): Promise<void> {
  const posts = await listPublicPosts();
  const categories = await listPublicCategories();
  const tags = await listPublicTags();
  const profile = await getPublicProfile();
  const first = posts[0];
  const note = first
    ? await getPublicNote(first.category, first.slug)
    : undefined;

  console.log({
    posts: posts.length,
    categories: categories.map((category) => category.slug),
    tags: tags.length,
    projects: profile.projects.length,
    experience: profile.experience.length,
    certifications: profile.certifications.length,
    training: profile.training.length,
    firstPost: first
      ? { category: first.category, slug: first.slug, title: first.title }
      : null,
    firstBodyLength: note?.body.length ?? 0,
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
