"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BlogCard from "@/components/blog/BlogCard";

const PAGE_SIZE = 12;

const CATEGORY_LABELS = {
  coworking: "Coworking",
  pricing: "Pricing",
  workspaces: "Workspaces",
  "meeting-rooms": "Meeting Rooms",
  startups: "Startups",
  lucknow: "Lucknow",
};

function formatCategoryLabel(slug) {
  return (
    CATEGORY_LABELS[slug] ||
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

export default function BlogInfiniteGrid({ posts = [] }) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(() =>
    Math.min(PAGE_SIZE, posts.length)
  );
  const sentinelRef = useRef(null);

  const categories = useMemo(() => {
    const seen = new Set();
    for (const post of posts) {
      for (const cat of post.categories || []) {
        if (cat) seen.add(cat);
      }
    }
    return Array.from(seen);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (selectedCategory === "all") return posts;
    return posts.filter((post) => (post.categories || []).includes(selectedCategory));
  }, [posts, selectedCategory]);

  const effectiveVisible = Math.min(visibleCount, filteredPosts.length);
  const hasMore = effectiveVisible < filteredPosts.length;

  const handleSelectCategory = (category) => {
    setSelectedCategory(category);
    setVisibleCount(PAGE_SIZE);
  };

  const loadMore = useCallback(() => {
    setVisibleCount((current) => Math.min(current + PAGE_SIZE, filteredPosts.length));
  }, [filteredPosts.length]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { root: null, rootMargin: "480px 0px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore, effectiveVisible]);

  const visiblePosts = filteredPosts.slice(0, effectiveVisible);

  return (
    <>
      {categories.length > 1 ? (
        <div className="neo-blog-filters" role="group" aria-label="Filter articles by topic">
          <button
            type="button"
            className={`neo-blog-filter-chip${selectedCategory === "all" ? " is-active" : ""}`}
            onClick={() => handleSelectCategory("all")}
            aria-pressed={selectedCategory === "all"}
          >
            All ({posts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`neo-blog-filter-chip${selectedCategory === cat ? " is-active" : ""}`}
              onClick={() => handleSelectCategory(cat)}
              aria-pressed={selectedCategory === cat}
            >
              {formatCategoryLabel(cat)}
            </button>
          ))}
        </div>
      ) : null}

      <div className="neo-blog-grid">
        {visiblePosts.map((post, index) => (
          <BlogCard
            key={post.id || post.slug}
            post={post}
            preload={index === 0}
          />
        ))}
      </div>

      <div className="neo-blog-load-more">
        <p className="sr-only" role="status" aria-live="polite">
          {hasMore
            ? `Showing ${effectiveVisible} of ${filteredPosts.length} articles`
            : `Showing all ${filteredPosts.length} articles`}
        </p>
        {hasMore ? (
          <>
            <div
              ref={sentinelRef}
              className="neo-blog-load-more-sentinel"
              aria-hidden="true"
            />
            <button type="button" className="neo-btn-outline" onClick={loadMore}>
              Load more articles
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}
