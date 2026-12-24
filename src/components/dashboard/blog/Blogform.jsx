"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { Controller, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { yupResolver } from "@hookform/resolvers/yup";
import { blogYupSchema } from "@/yup/blogYupSchema";
import { blogMetaTitle } from "@/utility/blogMetaTitle";
import { BLOG_LIMITS, isDraft, titleToSlug } from "@/utility/blogRules";

const Editor = dynamic(() => import("@/components/dashboard/editor/Editor"), {
  ssr: false,
  loading: () => <div className="h-105 animate-pulse bg-slate-50" />,
});

const TEXT_FIELDS = [
  "title",
  "slug",
  "metaTitle",
  "metaDescription",
  "shortDescription",
  "content",
  "imageAlt",
];
// A draft may be incomplete, so only these are checked before saving one.
const DRAFT_FIELDS = ["title", "slug", "metaTitle", "metaDescription"];

const labelClass = "text-xs font-bold text-slate-800 uppercase tracking-wider block";
const buttonClass =
  "px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-2xs disabled:opacity-50 flex items-center gap-2";
const lightButton = `${buttonClass} border border-slate-300 text-slate-700 bg-white hover:bg-slate-50`;
const inputClass = (error) =>
  `w-full px-4 py-3 text-xs bg-white border ${
    error ? "border-rose-500 bg-rose-50/20" : "border-slate-300 hover:border-slate-400"
  } rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1d2f64]/15 focus:border-[#1d2f64] text-slate-900 placeholder:text-slate-400 font-medium transition-all shadow-2xs`;

function Field({ id, label, required, error, hint, count, max, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label} {required && <span className="text-[#ed0505]">*</span>}
      </label>
      {children}
      <div className="flex items-start justify-between gap-4">
        {error ? (
          <p role="alert" className="text-xs font-semibold text-rose-500 pl-0.5">
            {error.message}
          </p>
        ) : (
          <p className="text-[11px] text-slate-500 pl-0.5">{hint}</p>
        )}
        {max && (
          <span
            className={`text-[11px] font-mono shrink-0 ${
              count > max ? "text-rose-500 font-bold" : "text-slate-500"
            }`}
          >
            {count} / {max}
          </span>
        )}
      </div>
    </div>
  );
}

export default function BlogForm({ blog }) {
  const [saved, setSaved] = useState(blog);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
  const isLive = Boolean(saved) && !isDraft(saved);

  const {
    reset,
    control,
    register,
    trigger,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, blog?.[name] || ""])),
      image: [],
    },
    resolver: yupResolver(
      blogYupSchema({ hasImage: Boolean(saved?.image), currentSlug: saved?.slug }),
    ),
  });

  const values = useWatch({ control });
  const length = (name) => (values[name] || "").trim().length;
  const slug = values.slug || titleToSlug(values.title);

  // Asks before the tab is closed or reloaded with unsaved text.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const confirmLeave = (event) => {
    if (isDirty && !confirm("You have unsaved changes. Leave without saving?")) {
      event.preventDefault();
    }
  };

  // Returns the saved article, or null after showing the error.
  const save = async (status) => {
    const current = getValues();
    const formData = new FormData();
    TEXT_FIELDS.forEach((name) => formData.append(name, current[name] || ""));
    if (current.image?.[0]) formData.append("image", current.image[0]);
    if (status) formData.append("status", status);

    setSaving(true);
    try {
      const res = await fetch(saved ? `/api/blog/${saved._id}` : "/api/blog", {
        method: saved ? "PUT" : "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "The article could not be saved");
      return data;
    } catch (error) {
      toast.error(error.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = async () => {
    if (!(await trigger(DRAFT_FIELDS, { shouldFocus: true }))) return null;
    const draft = await save("draft");
    if (!draft) return null;
    toast.success("Draft saved");
    if (saved) {
      setSaved(draft);
      // Marks the form as saved and keeps anything typed in the meantime.
      reset({ ...getValues(), slug: draft.slug, image: [] });
    } else {
      router.replace(`/dashboard/blog/edit/${draft._id}`);
    }
    return draft;
  };

  const previewDraft = async () => {
    // Browsers only allow a new tab directly on the click, so open it first.
    const tab = window.open("", "_blank");
    const draft = await saveDraft();
    if (!draft) tab?.close();
    else if (tab) tab.location.href = `/dashboard/blog/preview/${draft._id}`;
    else toast.error("Your browser blocked the preview tab. Allow pop-ups and try again.");
  };

  const publish = async () => {
    const article = await save(isLive ? null : "published");
    if (!article) return;
    toast.success(isLive ? "Article updated" : "Article published");
    router.push("/dashboard/blog");
  };

  const busy = saving || uploading;

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-inter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-jetbrains tracking-tight">
            {!saved ? "Create New Article" : isLive ? "Edit Article" : "Edit Draft"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isLive
              ? "This article is live. Changes show on the site as soon as you update it."
              : "Only admins can see this article until you publish it."}
          </p>
        </div>
        <Link className={`${lightButton} w-fit`} href="/dashboard/blog" onClick={confirmLeave}>
          <Icon icon="lucide:arrow-left" className="w-4 h-4" />
          <span>Back to Articles</span>
        </Link>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSubmit(publish)} className="space-y-6">
          <Field id="title" label="Article Title" required error={errors.title}>
            <input
              id="title"
              type="text"
              className={inputClass(errors.title)}
              placeholder="e.g., Commercial Office Sanitization Guidelines for NYC Buildings"
              {...register("title")}
            />
          </Field>

          <Field
            id="slug"
            label="Page URL"
            error={errors.slug}
            hint={`nyccleantinc.com/blogs/${slug}${values.slug ? "" : " (made from the title)"}`}
            count={length("slug")}
            max={BLOG_LIMITS.slug}
          >
            <input
              id="slug"
              type="text"
              className={inputClass(errors.slug)}
              placeholder="Leave empty to make it from the title"
              {...register("slug", {
                onBlur: (e) => {
                  if (e.target.value.trim() && e.target.value !== saved?.slug) {
                    setValue("slug", titleToSlug(e.target.value), {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
          </Field>
          {isLive && values.slug !== saved.slug && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              You are changing the address of a live article. The old address,{" "}
              <strong>/blogs/{saved.slug}</strong>, will redirect to the new one.
            </p>
          )}

          <Field
            id="shortDescription"
            label="Short Description / Excerpt"
            required
            error={errors.shortDescription}
            hint="Shown on the article cards."
            count={length("shortDescription")}
            max={BLOG_LIMITS.shortDescription}
          >
            <textarea
              id="shortDescription"
              className={`${inputClass(errors.shortDescription)} min-h-24`}
              placeholder="Brief summary for the article cards..."
              {...register("shortDescription")}
            />
          </Field>

          <div className="space-y-1.5">
            <span className={labelClass}>
              Article Content & Body <span className="text-[#ed0505]">*</span>
            </span>
            <div
              className={`bg-white rounded-xl border overflow-hidden shadow-2xs ${
                errors.content ? "border-rose-500" : "border-slate-300"
              }`}
            >
              <Controller
                name="content"
                control={control}
                render={({ field }) => (
                  <Editor
                    value={field.value}
                    onChange={field.onChange}
                    onUploadingChange={setUploading}
                  />
                )}
              />
            </div>
            {errors.content && (
              <p role="alert" className="text-xs font-semibold text-rose-500 pl-0.5">
                {errors.content.message}
              </p>
            )}
          </div>

          <Field
            id="image"
            label="Featured Image"
            required
            error={errors.image}
            hint={
              saved?.image
                ? "This article has an image. Choose a file only to replace it."
                : "JPG, PNG, WebP, GIF or AVIF, up to 8 MB. Smaller files load faster."
            }
          >
            <input
              id="image"
              type="file"
              accept="image/jpeg, image/png, image/webp, image/gif, image/avif"
              className={`${inputClass(errors.image)} cursor-pointer`}
              {...register("image")}
            />
          </Field>

          <Field
            id="imageAlt"
            label="Image Alt Text"
            error={errors.imageAlt}
            hint="Describe the image for Google and screen readers. Leave empty to use the title."
            count={length("imageAlt")}
            max={BLOG_LIMITS.imageAlt}
          >
            <input
              id="imageAlt"
              type="text"
              maxLength={BLOG_LIMITS.imageAlt}
              className={inputClass(errors.imageAlt)}
              placeholder="e.g., Cleaner disinfecting an office desk in Manhattan"
              {...register("imageAlt")}
            />
          </Field>

          <fieldset className="space-y-6 pt-6 border-t border-slate-100">
            <legend className="sr-only">Google search result</legend>
            <Field
              id="metaTitle"
              label="SEO Title"
              error={errors.metaTitle}
              hint="The title in Google and the browser tab. Leave empty to use the article title."
              count={length("metaTitle")}
              max={BLOG_LIMITS.metaTitle}
            >
              <input
                id="metaTitle"
                type="text"
                className={inputClass(errors.metaTitle)}
                {...register("metaTitle")}
              />
            </Field>
            <Field
              id="metaDescription"
              label="Meta Description"
              error={errors.metaDescription}
              hint="The text under the title in Google. Leave empty to use the short description."
              count={length("metaDescription")}
              max={BLOG_LIMITS.metaDescription}
            >
              <textarea
                id="metaDescription"
                className={`${inputClass(errors.metaDescription)} min-h-20`}
                {...register("metaDescription")}
              />
            </Field>
            <div className="rounded-xl border border-slate-200 p-4 font-[Arial,sans-serif]">
              <p className="text-[11px] text-slate-500 mb-2">
                Google preview. Google may choose to show other text.
              </p>
              <p className="text-xs text-slate-600 break-all">nyccleantinc.com › blogs › {slug}</p>
              <p className="text-xl leading-snug text-[#1a0dab]">
                {values.metaTitle?.trim() || blogMetaTitle(values.title || "Article title")}
              </p>
              <p className="text-sm text-slate-600">
                {values.metaDescription?.trim() ||
                  values.shortDescription ||
                  "The description shows here."}
              </p>
            </div>
          </fieldset>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
            <Link href="/dashboard/blog" className={lightButton} onClick={confirmLeave}>
              Cancel
            </Link>
            {isLive ? (
              <Link href={`/blogs/${saved.slug}`} target="_blank" className={lightButton}>
                <Icon icon="lucide:external-link" className="w-4 h-4" />
                <span>View live</span>
              </Link>
            ) : (
              <>
                <button type="button" disabled={busy} onClick={saveDraft} className={lightButton}>
                  <Icon icon="lucide:save" className="w-4 h-4" />
                  <span>Save draft</span>
                </button>
                <button type="button" disabled={busy} onClick={previewDraft} className={lightButton}>
                  <Icon icon="lucide:eye" className="w-4 h-4" />
                  <span>Preview</span>
                </button>
              </>
            )}
            <button
              type="submit"
              disabled={busy}
              className={`${buttonClass} text-white bg-[#ed0505] hover:bg-red-700`}
            >
              <Icon icon={isLive ? "lucide:save" : "lucide:send"} className="w-4 h-4" />
              <span>
                {uploading ? "Uploading image..." : saving ? "Saving..." : isLive ? "Update" : "Publish"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
