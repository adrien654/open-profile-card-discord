-- Files when R2 is not turned on: base64 text in pieces (a D1 value is limited to 2 MB).
CREATE TABLE IF NOT EXISTS media_chunks (
  key TEXT NOT NULL,
  i INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (key, i)
);

-- Values the site creates for itself, such as the salt used to count views anonymously.
CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
