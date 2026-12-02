"use client";

import { useEffect, useMemo, useState } from "react";
import type { Category, PostMeta, TagCount } from "@/lib/content";
import { PostCard } from "./PostCard";

type Props = {
  posts: PostMeta[];
  categories: Category[];
  tags: TagCount[];
};

type SearchRow = { key: string; text: string };

export function BlogIndex({ posts, categories, tags }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [bodies, setBodies] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;

    fetch("/search-index.json")
      .then((response) => (response.ok ? response.json() : []))
      .then((rows: SearchRow[]) => {
        if (!alive || !Array.isArray(rows)) return;
        const map: Record<string, string> = {};
        for (const row of rows) map[row.key] = row.text;
        setBodies(map);
      })
      .catch(() => {
        // Search still works on titles and excerpts without the body index.
      });

    return () => {
      alive = false;
    };
  }, []);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return posts.filter((post) => {
      if (category !== null && post.category !== category) return false;
      if (tag !== null && !post.tags.includes(tag)) return false;
      if (needle === "") return true;

      const haystack = [
        post.title,
        post.note,
        post.categoryTitle,
        ...post.tags,
        bodies[`${post.category}/${post.slug}`] ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(needle);
    });
  }, [posts, query, category, tag, bodies]);

  const isFiltered = query.trim() !== "" || category !== null || tag !== null;

  return (
    <div className="blog">
      <div className="blog__controls">
        <label className="field">
          <span className="field__label">search</span>
          <input
            className="field__input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="title, tag or category…"
            autoComplete="off"
          />
        </label>

        <div className="filter">
          <span className="filter__label">category</span>
          <div className="filter__row">
            <button
              type="button"
              className="filter__btn"
              aria-pressed={category === null}
              onClick={() => setCategory(null)}
            >
              all
            </button>
            {categories.map((item) => (
              <button
                type="button"
                className="filter__btn"
                key={item.slug}
                aria-pressed={category === item.slug}
                onClick={() => setCategory(item.slug)}
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>

        {tags.length > 0 ? (
          <div className="filter">
            <span className="filter__label">tag</span>
            <div className="filter__row">
              <button
                type="button"
                className="filter__btn"
                aria-pressed={tag === null}
                onClick={() => setTag(null)}
              >
                all
              </button>
              {tags.map((item) => (
                <button
                  type="button"
                  className="filter__btn"
                  key={item.slug}
                  aria-pressed={tag === item.tag}
                  onClick={() => setTag(item.tag)}
                >
                  {item.tag}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <p className="blog__count" aria-live="polite">
        {results.length} of {posts.length}{" "}
        {posts.length === 1 ? "article" : "articles"}
        {isFiltered ? " · filtered" : ""}
      </p>

      {results.length === 0 ? (
        <p className="empty">Nothing matches that filter.</p>
      ) : (
        <div className="post-grid">
          {results.map((post) => (
            <PostCard key={`${post.category}/${post.slug}`} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
