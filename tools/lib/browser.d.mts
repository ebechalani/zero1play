import type { Browser, Page } from '@playwright/test';

export declare const LAUNCH_ARGS: string[];
export declare const CHANNEL: string;
export declare function picturesReady(page: Page, options?: { full?: boolean; timeout?: number }): Promise<void>;
export declare function withBrowser<T>(run: (browser: Browser) => Promise<T>): Promise<T>;
