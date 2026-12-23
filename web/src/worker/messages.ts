/** What the page asks the worker and what comes back. */
export type Question =
  | {
      readonly kind: 'http';
      readonly method: string;
      readonly path: string;
      readonly body?: string;
      readonly teacher?: string;
    }
  | { readonly kind: 'compare'; readonly texts: readonly [string, string] }
  | { readonly kind: 'warm-up' }
  | { readonly kind: 'clear-crowd' };

export interface HttpAnswer {
  readonly status: number;
  readonly body: unknown;
}

export type FromWorker =
  | { readonly id: number; readonly answer: unknown }
  | { readonly id: number; readonly error: string }
  | { readonly loaded: number };
