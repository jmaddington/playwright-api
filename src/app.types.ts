import { BrowserContext, Page } from 'playwright-core';

export type SessionPublic = {
  id: string;
  name: string;
  lastUrl: string;
};

export type Session = SessionPublic & {
  context: BrowserContext;
  page: Page;
};

export type DOMSearchMethod = 'css' | 'xpath' | 'text' | 'role' | 'testid';

export interface DOMSearchQuery {
  method: DOMSearchMethod;
  selector: string;
  // Optional parameters for more specific searches
  exact?: boolean;       // For exact text matching
  timeout?: number;      // Custom timeout for waiting
  all?: boolean;         // Whether to return all matches or just the first one
  innerText?: boolean;   // Whether to return the innerText of matches
  innerHTML?: boolean;   // Whether to return the innerHTML of matches
  attributes?: string[]; // List of attributes to return
}
