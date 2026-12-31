import type { MDXProps } from 'mdx/types';

export type CategorySlug =
  | 'getting-started'
  | 'inventory'
  | 'automate'
  | 'buyers';

export type Marketplace = 'depop' | 'vinted' | 'ebay';

export type StatusState = 'ok' | 'degraded' | 'down';

export type ArticleMetadata = {
  title: string;
  description?: string;
  category: CategorySlug;
  slug: string;
  updated: string;
  tags?: string[];
  marketplaces?: Marketplace[];
  status?: 'published' | 'stub';
};

export type ArticleModule = {
  metadata: ArticleMetadata;
  default: React.ComponentType;
};

export type ChangelogEntryMetadata = {
  title: string;
  date: string;
  summary: string;
  tags?: string[];
};

export type ChangelogModule = {
  metadata: ChangelogEntryMetadata;
  default: React.ComponentType<MDXProps>;
};

export type MarketplaceStatus = {
  marketplace: Marketplace;
  state: StatusState;
  note?: string;
  updatedAt: string;
};
