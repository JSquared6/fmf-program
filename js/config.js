// The book ships inside the app. Each file is saved on the phone the first time it's opened.
export const BOOK_FILES = { pdf: 'book/FMF-Program.pdf', epub: 'book/FMF-Program.epub' };

// The companion app, on its own address. It opens in a new window and offers its own install steps there.
export const CALORIE_APP = 'https://jsquared6.github.io/calorie-counter/';

export const APP_VERSION = '1.33.0';

export const SCHEMA_VERSION = 6; // bump when the saved data shape changes, and add a step to MIGRATIONS
