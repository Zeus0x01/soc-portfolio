"use client";

import { markdown } from "@codemirror/lang-markdown";
import { EditorView } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import GithubSlugger from "github-slugger";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { useActionState, useMemo, useState } from "react";
import {
  deletePostAction,
  savePostAction,
} from "@/app/admin/actions/posts";
import type { PostAdminRow, PostStatus } from "@/lib/cms/types";
import { slugify, toDateTimeInput } from "@/lib/cms/validation";
import { ConfirmForm } from "./ConfirmForm";
import { Field } from "./Field";
import { MediaUpload } from "./MediaUpload";
import { SubmitButton } from "./SubmitButton";

type CategoryOption = { id: string; title: string; slug: string };

export function PostEditor({
  post,
  categories,
}: {
  post?: PostAdminRow;
  categories: CategoryOption[];
}) {
  const [state, formAction] = useActionState(savePostAction, {});

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [autoSlug, setAutoSlug] = useState(!post);
  const [body, setBody] = useState(post?.body ?? "");
  const [coverImage, setCoverImage] = useState(post?.cover_image ?? "");
  const [status, setStatus] = useState<PostStatus>(post?.status ?? "draft");
  const [publishedAt, setPublishedAt] = useState(
    toDateTimeInput(post?.published_at),
  );
  const [scheduledFor, setScheduledFor] = useState(
    toDateTimeInput(post?.scheduled_for),
  );
  const [publishedIso, setPublishedIso] = useState(post?.published_at ?? "");
  const [scheduledIso, setScheduledIso] = useState(post?.scheduled_for ?? "");

  const theme = useMemo(
    () =>
      EditorView.theme({
        "&": { backgroundColor: "#ffffff", color: "#282828" },
        ".cm-content": {
          caretColor: "#282828",
          fontFamily: "var(--font-mono)",
          padding: "0.5rem 0",
        },
        ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#282828" },
        "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
          { backgroundColor: "#ffe7c7" },
        ".cm-activeLine": { backgroundColor: "#fff8ef" },
        ".cm-activeLineGutter": { backgroundColor: "#fff8ef" },
        ".cm-gutters": {
          backgroundColor: "#fff8ef",
          color: "#8b8378",
          border: "none",
        },
        ".cm-lineNumbers .cm-gutterElement": { padding: "0 0.5rem" },
      }),
    [],
  );

  const extensions = useMemo(
    () => [markdown(), EditorView.lineWrapping, theme],
    [theme],
  );

  const toc = useMemo(() => {
    const slugger = new GithubSlugger();
    const entries: { id: string; text: string; depth: number }[] = [];

    for (const line of body.split(/\r?\n/)) {
      const match = /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line);
      if (!match) continue;

      const depth = match[1]?.length ?? 1;
      const text = (match[2] ?? "").replace(/[*_`~[\]]/g, "").trim();
      if (!text) continue;

      entries.push({ id: slugger.slug(text), text, depth });
    }

    return entries;
  }, [body]);

  const preview = useMemo(
    () => (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, rehypeHighlight]}
      >
        {body || "_Nothing to preview yet._"}
      </ReactMarkdown>
    ),
    [body],
  );

  return (
    <div className="admin-form">
      {categories.length === 0 ? (
        <p className="admin-flash admin-flash--error">
          Create a category before writing a post.
        </p>
      ) : null}

      <form action={formAction} className="admin-form">
        {state.error ? (
          <p className="admin-flash admin-flash--error" role="alert">
            {state.error}
          </p>
        ) : null}

        <input type="hidden" name="id" value={post?.id ?? ""} />
        <input type="hidden" name="body" value={body} />
        <input type="hidden" name="published_at" value={publishedIso} />
        <input type="hidden" name="scheduled_for" value={scheduledIso} />

        <div className="admin-grid admin-grid--2">
          <Field label="Title" name="title">
            <input
              className="admin-field__input"
              id="title"
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (autoSlug) setSlug(slugify(event.target.value));
              }}
              required
            />
          </Field>

          <Field
            label="Slug"
            name="slug"
            hint="The public URL is /blog/<category>/<slug>."
          >
            <div className="admin-actions">
              <input
                className="admin-field__input"
                id="slug"
                name="slug"
                value={slug}
                onChange={(event) => {
                  setSlug(event.target.value);
                  setAutoSlug(false);
                }}
              />
              <button
                className="admin-btn admin-btn--sm"
                type="button"
                onClick={() => {
                  setAutoSlug(true);
                  setSlug(slugify(title));
                }}
              >
                auto
              </button>
            </div>
          </Field>
        </div>

        <div className="admin-grid admin-grid--3">
          <Field label="Category" name="category_id">
            <select
              className="admin-field__input"
              id="category_id"
              name="category_id"
              defaultValue={post?.category_id ?? categories[0]?.id}
              required
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.title}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status" name="status">
            <select
              className="admin-field__input"
              id="status"
              name="status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as PostStatus)
              }
            >
              <option value="draft">draft</option>
              <option value="published">published</option>
              <option value="scheduled">scheduled</option>
            </select>
          </Field>

          <Field label="Direction" name="dir">
            <select
              className="admin-field__input"
              id="dir"
              name="dir"
              defaultValue={post?.dir ?? "auto"}
            >
              <option value="auto">auto</option>
              <option value="ltr">ltr</option>
              <option value="rtl">rtl</option>
            </select>
          </Field>
        </div>

        <Field label="Excerpt" name="excerpt" hint="Used on cards and as the meta description.">
          <textarea
            className="admin-field__input"
            id="excerpt"
            name="excerpt"
            defaultValue={post?.excerpt ?? ""}
            rows={3}
          />
        </Field>

        <Field label="Tags" name="tags" hint="Comma separated. New tags are created automatically.">
          <input
            className="admin-field__input"
            id="tags"
            name="tags"
            defaultValue={post?.tags.join(", ") ?? ""}
            placeholder="windows, dfir, sigma"
          />
        </Field>

        <div className="admin-grid admin-grid--2">
          <Field
            label="Cover image"
            name="cover_image"
            hint="Paste a URL or upload to the media bucket."
          >
            <div className="admin-cover">
              <input
                className="admin-field__input"
                id="cover_image"
                name="cover_image"
                value={coverImage}
                onChange={(event) => setCoverImage(event.target.value)}
                placeholder="/api/media/..."
              />
              <MediaUpload
                label="upload cover"
                onUploaded={(media) => setCoverImage(media.url)}
              />
            </div>
            {coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverImage} alt="" />
            ) : null}
          </Field>

          <div className="admin-grid">
            <Field
              label="Published at"
              name="published_at_local"
              hint="Leave empty to use the current time when publishing."
            >
              <input
                className="admin-field__input"
                id="published_at_local"
                name="published_at_local"
                type="datetime-local"
                value={publishedAt}
                onChange={(event) => {
                  const value = event.target.value;
                  setPublishedAt(value);
                  setPublishedIso(value ? new Date(value).toISOString() : "");
                }}
              />
            </Field>

            <Field
              label="Scheduled for"
              name="scheduled_for_local"
              hint="Used when the status is scheduled."
            >
              <input
                className="admin-field__input"
                id="scheduled_for_local"
                name="scheduled_for_local"
                type="datetime-local"
                value={scheduledFor}
                onChange={(event) => {
                  const value = event.target.value;
                  setScheduledFor(value);
                  setScheduledIso(value ? new Date(value).toISOString() : "");
                }}
              />
            </Field>
          </div>
        </div>

        <div className="admin-grid admin-grid--2">
          <Field label="SEO title" name="seo_title">
            <input
              className="admin-field__input"
              id="seo_title"
              name="seo_title"
              defaultValue={post?.seo_title ?? ""}
            />
          </Field>

          <Field label="SEO description" name="seo_description">
            <textarea
              className="admin-field__input"
              id="seo_description"
              name="seo_description"
              defaultValue={post?.seo_description ?? ""}
              rows={3}
            />
          </Field>
        </div>

        <div className="admin-card">
          <div className="admin-editor__bar">
            <p className="admin-card__title">markdown</p>
            <p>
              {body.length.toLocaleString()} chars · about{" "}
              {Math.max(
                1,
                Math.round(body.trim().split(/\s+/).filter(Boolean).length / 200),
              )}{" "}
              min read
            </p>
          </div>

          <div className="admin-split">
            <div className="admin-code">
              <CodeMirror
                value={body}
                height="560px"
                theme={theme}
                extensions={extensions}
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: false,
                  highlightActiveLine: true,
                  autocompletion: false,
                  bracketMatching: true,
                  closeBrackets: true,
                }}
                onChange={(value) => setBody(value)}
              />
            </div>

            <div>
              <div className="admin-toc">
                <p className="admin-toc__label">on this page</p>
                {toc.length === 0 ? (
                  <p className="admin-muted">No headings yet.</p>
                ) : (
                  <ol>
                    {toc.map((entry) => (
                      <li key={entry.id} data-depth={entry.depth}>
                        <a href={`#${entry.id}`}>{entry.text}</a>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="admin-preview">
                <div className="prose">{preview}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-actions">
          <SubmitButton pendingLabel="saving…">
            {post ? "save changes" : "create post"}
          </SubmitButton>
          <a className="admin-btn admin-btn--ghost" href="/admin/posts">
            cancel
          </a>
          {post ? (
            <a
              className="admin-btn"
              href={`/blog/${post.category_slug}/${post.slug}`}
              target="_blank"
              rel="noreferrer"
            >
              view public page ↗
            </a>
          ) : null}
        </div>
      </form>

      {post ? (
        <ConfirmForm
          action={deletePostAction}
          message="Delete this post permanently? This cannot be undone."
          className="admin-actions"
        >
          <input type="hidden" name="id" value={post.id} />
          <button className="admin-btn admin-btn--danger admin-btn--sm" type="submit">
            delete post
          </button>
        </ConfirmForm>
      ) : null}
    </div>
  );
}
