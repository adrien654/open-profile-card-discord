// Same tests again with R2 turned off: files are then kept in the database, in pieces. Run: npm test
process.env.NO_R2 = '1';
await import('./api.test.mjs');
await import('./security.test.mjs');
