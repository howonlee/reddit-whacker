(() => {
  "use strict";

  const POST_SELECTOR = [
    "shreddit-post",
    "article[data-testid='post-container']",
    "div[data-testid='post-container']",
    ".thing.link"
  ].join(",");

  const MEDIA_POST_TYPES = new Set([
    "gif",
    "gallery",
    "image",
    "rich_video",
    "video"
  ]);

  // These selectors target post content, not avatars or subreddit icons.
  const MEDIA_SELECTORS = [
    "[data-testid='post-content'] video",
    "[data-testid='post-content'] img",
    "[data-testid='media-content']",
    "[slot='post-media-container']",
    "[slot='post-media-container'] video",
    "[slot='post-media-container'] img",
    "gallery-carousel",
    "reddit-video-player",
    "shreddit-gallery",
    "shreddit-player",
    ".media-preview-content img",
    ".media-preview-content video",
    ".expando video",
    ".expando img"
  ];

  const MEDIA_URL = /(?:\.(?:avif|gif|gifv|jpe?g|m4v|mov|mp4|png|webm|webp)(?:[?#]|$)|(?:^|\.)v\.redd\.it$|(?:^|\.)i\.redd\.it$|reddit\.com\/gallery\/)/i;

  function hasMedia(post) {
    const postType = (post.getAttribute("post-type") || "").toLowerCase();
    if (MEDIA_POST_TYPES.has(postType)) {
      return true;
    }

    if (MEDIA_SELECTORS.some((selector) => post.querySelector(selector))) {
      return true;
    }

    // Old Reddit exposes the submitted URL as data-url. Modern Reddit may use
    // content-href while its media component is still being mounted.
    const candidateUrl =
      post.getAttribute("data-url") ||
      post.getAttribute("content-href") ||
      "";

    if (MEDIA_URL.test(candidateUrl)) {
      return true;
    }

    try {
      const hostname = new URL(candidateUrl, location.href).hostname;
      return MEDIA_URL.test(hostname);
    } catch {
      return false;
    }
  }

  function filterPost(post) {
    if (
      post instanceof Element &&
      !post.classList.contains("reddit-media-whacker-hidden") &&
      hasMedia(post)
    ) {
      post.classList.add("reddit-media-whacker-hidden");
      post.setAttribute("aria-hidden", "true");
    }
  }

  function scan(root) {
    if (!(root instanceof Element || root instanceof Document)) {
      return;
    }

    if (root instanceof Element && root.matches(POST_SELECTOR)) {
      filterPost(root);
    }

    root.querySelectorAll(POST_SELECTOR).forEach(filterPost);

    // A mutation can add media inside an already-rendered post.
    if (root instanceof Element) {
      const parentPost = root.closest(POST_SELECTOR);
      if (parentPost) {
        filterPost(parentPost);
      }
    }
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        scan(node);
      }

      if (mutation.type === "attributes") {
        const post = mutation.target.closest?.(POST_SELECTOR);
        if (post) {
          filterPost(post);
        }
      }
    }
  });

  function start() {
    scan(document);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["content-href", "data-url", "post-type"],
      childList: true,
      subtree: true
    });
  }

  if (document.documentElement) {
    start();
  } else {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  }
})();
