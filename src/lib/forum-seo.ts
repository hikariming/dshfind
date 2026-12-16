import {
  countExternalCommercialLinks as _countExternalCommercialLinks,
  isIndexableThread as _isIndexableThread,
  isSuspectedSpamThread as _isSuspectedSpamThread,
} from "../../scripts/lib/forum-seo.mjs";

export interface ThreadSeoInput {
  plugin_full_name: string | null;
  board?: string;
  title?: string;
  body_md?: string;
  excerpt?: string;
}

export function countExternalCommercialLinks(text: string): number {
  return _countExternalCommercialLinks(text);
}

export function isSuspectedSpamThread(input: {
  title?: string;
  text?: string;
  board?: string;
}): boolean {
  return _isSuspectedSpamThread(input);
}

export function isIndexableThread(thread: ThreadSeoInput): boolean {
  return _isIndexableThread(thread);
}
