use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::types::{FromSql, FromSqlError, FromSqlResult, ToSqlOutput, Value, ValueRef};
use rusqlite::{Connection, OptionalExtension, Row, ToSql, Transaction, params, params_from_iter};
use serde::{Deserialize, Deserializer, Serialize};
use uuid::Uuid;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Sqlite(#[from] rusqlite::Error),
    #[error("{0} not found")]
    NotFound(&'static str),
    #[error("{0}")]
    Invalid(&'static str),
}

pub type Result<T> = std::result::Result<T, Error>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    None,
    Active,
    OnHold,
    Completed,
    Dropped,
}

impl Status {
    pub const ALL: [Status; 5] = [
        Status::None,
        Status::Active,
        Status::OnHold,
        Status::Completed,
        Status::Dropped,
    ];

    fn as_str(self) -> &'static str {
        match self {
            Status::None => "none",
            Status::Active => "active",
            Status::OnHold => "on_hold",
            Status::Completed => "completed",
            Status::Dropped => "dropped",
        }
    }
}

impl ToSql for Status {
    fn to_sql(&self) -> rusqlite::Result<ToSqlOutput<'_>> {
        Ok(self.as_str().into())
    }
}

impl FromSql for Status {
    fn column_result(value: ValueRef<'_>) -> FromSqlResult<Self> {
        let s = value.as_str()?;
        Status::ALL
            .into_iter()
            .find(|x| x.as_str() == s)
            .ok_or(FromSqlError::InvalidType)
    }
}

#[derive(Debug, Clone, Copy, Default, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Sort {
    #[default]
    Updated,
    Created,
    Title,
    Manual,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SortDir {
    Asc,
    Desc,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Notebook {
    pub id: String,
    pub name: String,
    pub parent_id: Option<String>,
    pub position: i64,
    pub icon: Option<String>,
    pub note_count: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NoteSummary {
    pub id: String,
    pub notebook_id: Option<String>,
    pub title: String,
    pub snippet: String,
    pub status: Status,
    pub pinned: bool,
    pub tags: Vec<String>,
    pub updated_at: i64,
    pub deleted_at: Option<i64>,
    pub is_template: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    #[serde(flatten)]
    pub summary: NoteSummary,
    pub body: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NoteFilter {
    pub notebook_id: Option<String>,
    pub status: Option<Status>,
    pub tag: Option<String>,
    pub pinned: Option<bool>,
    pub trashed: Option<bool>,
    pub template: Option<bool>,
    pub query: Option<String>,
    pub sort: Option<Sort>,
    pub sort_dir: Option<SortDir>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotePatch {
    pub title: Option<String>,
    pub body: Option<String>,
    pub status: Option<Status>,
    pub pinned: Option<bool>,
    #[serde(default, deserialize_with = "present")]
    pub notebook_id: Option<Option<String>>,
    pub tags: Option<Vec<String>>,
}

fn present<'de, D: Deserializer<'de>>(d: D) -> std::result::Result<Option<Option<String>>, D::Error> {
    Option::deserialize(d).map(Some)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct TagCount {
    pub name: String,
    pub count: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Counts {
    pub all: i64,
    pub pinned: i64,
    pub trash: i64,
    pub templates: i64,
    pub by_status: HashMap<Status, i64>,
}

const SCHEMA_V1: &str = "
CREATE TABLE notebooks(
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES notebooks(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE notes(
  id TEXT PRIMARY KEY,
  notebook_id TEXT REFERENCES notebooks(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL,
  pinned INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX notes_notebook ON notes(notebook_id);
CREATE TABLE tags(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE note_tags(
  note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY(note_id, tag_id)
);
CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, body, content='notes', content_rowid='rowid', tokenize='unicode61 remove_diacritics 2'
);
CREATE TRIGGER notes_ai AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, replace(replace(new.title, 'đ', 'd'), 'Đ', 'D'), replace(replace(new.body, 'đ', 'd'), 'Đ', 'D'));
END;
CREATE TRIGGER notes_ad AFTER DELETE ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, replace(replace(old.title, 'đ', 'd'), 'Đ', 'D'), replace(replace(old.body, 'đ', 'd'), 'Đ', 'D'));
END;
CREATE TRIGGER notes_au AFTER UPDATE OF title, body ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, replace(replace(old.title, 'đ', 'd'), 'Đ', 'D'), replace(replace(old.body, 'đ', 'd'), 'Đ', 'D'));
  INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, replace(replace(new.title, 'đ', 'd'), 'Đ', 'D'), replace(replace(new.body, 'đ', 'd'), 'Đ', 'D'));
END;
";

const SCHEMA_V2: &str = "ALTER TABLE notes ADD COLUMN is_template INTEGER NOT NULL DEFAULT 0;";

const SCHEMA_V3: &str = "ALTER TABLE notebooks ADD COLUMN icon TEXT;";

const SCHEMA_V4: &str = "
ALTER TABLE notes ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
UPDATE notes SET position = r.p
  FROM (SELECT id, row_number() OVER (ORDER BY updated_at DESC) AS p FROM notes) r
  WHERE r.id = notes.id;
";

const SCHEMA_V5: &str = "CREATE TABLE files(id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, created_at INTEGER NOT NULL);";

const SCHEMA_V6: &str = "ALTER TABLE notebooks ADD COLUMN deleted_at INTEGER;";

const WELCOME_TITLE: &str = "Welcome to Venus";
const WELCOME_BODY: &str = "Venus keeps your notes in Markdown on this computer.

## Getting started

- Press **Mod+N** to create a note.
- Press **Mod+K** to open the command palette.
- Press **Mod+E** to switch between edit, split and preview.

## First steps

- [x] Open Venus
- [ ] Write your first note
";

const DESCENDANTS: &str =
    "WITH RECURSIVE d(id) AS (SELECT ? UNION SELECT b.id FROM notebooks b JOIN d ON b.parent_id = d.id) SELECT id FROM d";

fn note_select(body: &str) -> String {
    format!(
        "SELECT n.id, n.notebook_id, n.title, {body}, n.status, n.pinned, n.created_at, n.updated_at, n.deleted_at,
         (SELECT group_concat(t.name, char(31) ORDER BY t.name) FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = n.id),
         n.is_template
         FROM notes n"
    )
}

fn note_from_row(row: &Row) -> rusqlite::Result<Note> {
    let body: String = row.get(3)?;
    let tags: Option<String> = row.get(9)?;
    Ok(Note {
        summary: NoteSummary {
            id: row.get(0)?,
            notebook_id: row.get(1)?,
            title: row.get(2)?,
            snippet: snippet(&body),
            status: row.get(4)?,
            pinned: row.get(5)?,
            tags: tags
                .map(|t| t.split('\u{1f}').map(String::from).collect())
                .unwrap_or_default(),
            updated_at: row.get(7)?,
            deleted_at: row.get(8)?,
            is_template: row.get(10)?,
        },
        body,
        created_at: row.get(6)?,
    })
}

fn snippet(body: &str) -> String {
    let mut out = String::new();
    for line in body.lines() {
        let mut l = line.trim();
        if l.starts_with("```") || l.starts_with("~~~") {
            continue;
        }
        l = l.trim_start_matches(['#', '>']).trim_start();
        if let Some(rest) = l.strip_prefix("- ").or(l.strip_prefix("* ")).or(l.strip_prefix("+ ")) {
            l = rest;
        } else if let Some((num, rest)) = l.split_once(". ").or(l.split_once(") "))
            && !num.is_empty()
            && num.chars().all(|c| c.is_ascii_digit())
        {
            l = rest;
        }
        for task in ["[ ] ", "[x] ", "[X] "] {
            if let Some(rest) = l.strip_prefix(task) {
                l = rest;
            }
        }
        let chars: Vec<char> = l.chars().collect();
        let mut i = 0;
        while i < chars.len() {
            match chars[i] {
                '*' | '`' | '~' | '[' => {}
                '!' if chars.get(i + 1) == Some(&'[') => {}
                ']' if chars.get(i + 1) == Some(&'(') => {
                    while i < chars.len() && chars[i] != ')' {
                        i += 1;
                    }
                }
                ']' => {}
                c if c.is_whitespace() => {
                    if !out.is_empty() && !out.ends_with(' ') {
                        out.push(' ');
                    }
                }
                c => out.push(c),
            }
            i += 1;
        }
        if !out.is_empty() && !out.ends_with(' ') {
            out.push(' ');
        }
    }
    out.trim_end().chars().take(160).collect()
}

fn fts_query(query: &str) -> String {
    query
        .split_whitespace()
        .filter(|w| w.chars().any(char::is_alphanumeric))
        .map(|w| format!("\"{}\"*", w.replace('"', "\"\"").replace('đ', "d").replace('Đ', "D")))
        .collect::<Vec<_>>()
        .join(" ")
}

fn normalize_tags(tags: Vec<String>) -> Vec<String> {
    let mut out: Vec<String> = tags
        .into_iter()
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
        .collect();
    out.sort();
    out.dedup();
    out
}

fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or_default()
}

fn new_id() -> String {
    Uuid::new_v4().to_string()
}

fn insert_note(tx: &Transaction, notebook_id: Option<&str>, title: &str, body: &str, template: bool) -> Result<String> {
    let id = new_id();
    let t = now();
    tx.execute(
        "INSERT INTO notes(id, notebook_id, title, body, status, pinned, created_at, updated_at, is_template, position)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?6, ?7, (SELECT coalesce(min(position) - 1, 0) FROM notes))",
        params![id, notebook_id, title, body, Status::None, t, template],
    )?;
    Ok(id)
}

fn insert_notebook(tx: &Transaction, name: &str, parent_id: Option<&str>) -> Result<String> {
    let id = new_id();
    let t = now();
    tx.execute(
        "INSERT INTO notebooks(id, name, parent_id, position, created_at, updated_at)
         VALUES (?1, ?2, ?3, (SELECT coalesce(max(position) + 1, 0) FROM notebooks WHERE parent_id IS ?3), ?4, ?4)",
        params![id, name, parent_id, t],
    )?;
    Ok(id)
}

fn image_mime(data: &[u8]) -> Option<&'static str> {
    if data.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("image/png")
    } else if data.starts_with(b"\xff\xd8\xff") {
        Some("image/jpeg")
    } else if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        Some("image/gif")
    } else if data.len() >= 12 && &data[..4] == b"RIFF" && &data[8..12] == b"WEBP" {
        Some("image/webp")
    } else {
        None
    }
}

const FILE_URI: &str = "venus://file/";

fn file_ids(body: &str) -> impl Iterator<Item = &str> {
    body.split(FILE_URI).skip(1).filter_map(|rest| {
        let end = rest.find(|c: char| !c.is_ascii_alphanumeric() && c != '-').unwrap_or(rest.len());
        (end > 0).then(|| &rest[..end])
    })
}

fn delete_unused_files(conn: &Connection) -> Result<()> {
    let mut used = HashSet::new();
    let mut bodies = conn.prepare("SELECT body FROM notes WHERE instr(body, ?) > 0")?;
    for body in bodies.query_map([FILE_URI], |r| r.get::<_, String>(0))? {
        used.extend(file_ids(&body?).map(String::from));
    }
    let mut files = conn.prepare("SELECT id FROM files")?;
    let ids = files.query_map([], |r| r.get::<_, String>(0))?.collect::<rusqlite::Result<Vec<_>>>()?;
    for id in ids.iter().filter(|id| !used.contains(*id)) {
        conn.execute("DELETE FROM files WHERE id = ?", [id])?;
    }
    Ok(())
}

fn delete_empty_deleted_notebooks(tx: &Transaction) -> Result<()> {
    while tx.execute(
        "DELETE FROM notebooks WHERE deleted_at IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM notes n WHERE n.notebook_id = notebooks.id)
           AND NOT EXISTS (SELECT 1 FROM notebooks c WHERE c.parent_id = notebooks.id)",
        [],
    )? > 0
    {}
    Ok(())
}

fn delete_note(tx: &Transaction, id: &str) -> Result<()> {
    let body: String = tx
        .query_row("SELECT body FROM notes WHERE id = ?", [id], |r| r.get(0))
        .optional()?
        .ok_or(Error::NotFound("note"))?;
    tx.execute("DELETE FROM notes WHERE id = ?", [id])?;
    for file in file_ids(&body) {
        tx.execute(
            "DELETE FROM files WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM notes WHERE instr(body, ?2) > 0)",
            params![file, format!("{FILE_URI}{file}")],
        )?;
    }
    Ok(())
}

fn delete_unused_tags(tx: &Transaction) -> Result<()> {
    tx.execute("DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM note_tags)", [])?;
    Ok(())
}

pub struct Db {
    conn: Connection,
}

impl Db {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        Self::init(Connection::open(path)?)
    }

    pub fn open_in_memory() -> Result<Self> {
        Self::init(Connection::open_in_memory()?)
    }

    fn init(mut conn: Connection) -> Result<Self> {
        conn.query_row("PRAGMA journal_mode = WAL", [], |_| Ok(()))?;
        conn.execute_batch("PRAGMA foreign_keys = ON")?;
        let version: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0))?;
        if version < 6 {
            let tx = conn.transaction()?;
            if version < 1 {
                tx.execute_batch(SCHEMA_V1)?;
            }
            if version < 2 {
                tx.execute_batch(SCHEMA_V2)?;
            }
            if version < 3 {
                tx.execute_batch(SCHEMA_V3)?;
            }
            if version < 4 {
                tx.execute_batch(SCHEMA_V4)?;
            }
            if version < 5 {
                tx.execute_batch(SCHEMA_V5)?;
            }
            tx.execute_batch(SCHEMA_V6)?;
            if version < 1 {
                let inbox = insert_notebook(&tx, "Inbox", None)?;
                insert_note(&tx, Some(&inbox), WELCOME_TITLE, WELCOME_BODY, false)?;
            }
            tx.execute_batch("PRAGMA user_version = 6")?;
            tx.commit()?;
        }
        delete_unused_files(&conn)?;
        Ok(Self { conn })
    }

    pub fn list_notebooks(&self) -> Result<Vec<Notebook>> {
        let mut stmt = self.conn.prepare(
            "WITH RECURSIVE tree(root, id) AS (
               SELECT id, id FROM notebooks
               UNION ALL SELECT tree.root, b.id FROM tree JOIN notebooks b ON b.parent_id = tree.id
             )
             SELECT b.id, b.name, b.parent_id, b.position, b.icon,
               (SELECT count(*) FROM tree JOIN notes n ON n.notebook_id = tree.id WHERE tree.root = b.id AND n.deleted_at IS NULL AND NOT n.is_template)
             FROM notebooks b WHERE b.deleted_at IS NULL ORDER BY b.position, b.name",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(Notebook {
                id: r.get(0)?,
                name: r.get(1)?,
                parent_id: r.get(2)?,
                position: r.get(3)?,
                icon: r.get(4)?,
                note_count: r.get(5)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    fn notebook(&self, id: &str) -> Result<Notebook> {
        self.list_notebooks()?
            .into_iter()
            .find(|b| b.id == id)
            .ok_or(Error::NotFound("notebook"))
    }

    pub fn create_notebook(&mut self, name: &str, parent_id: Option<&str>) -> Result<Notebook> {
        let tx = self.conn.transaction()?;
        let id = insert_notebook(&tx, name, parent_id)?;
        tx.commit()?;
        self.notebook(&id)
    }

    pub fn rename_notebook(&mut self, id: &str, name: &str) -> Result<Notebook> {
        let n = self.conn.execute(
            "UPDATE notebooks SET name = ?1, updated_at = ?2 WHERE id = ?3",
            params![name, now(), id],
        )?;
        if n == 0 {
            return Err(Error::NotFound("notebook"));
        }
        self.notebook(id)
    }

    pub fn set_notebook_icon(&mut self, id: &str, icon: Option<&str>) -> Result<Notebook> {
        let n = self.conn.execute(
            "UPDATE notebooks SET icon = ?1, updated_at = ?2 WHERE id = ?3",
            params![icon, now(), id],
        )?;
        if n == 0 {
            return Err(Error::NotFound("notebook"));
        }
        self.notebook(id)
    }

    pub fn move_notebook(&mut self, id: &str, parent_id: Option<&str>) -> Result<Notebook> {
        let tx = self.conn.transaction()?;
        if let Some(parent) = parent_id {
            let inside: bool = tx.query_row(
                &format!("SELECT ?1 IN ({DESCENDANTS})"),
                params![parent, id],
                |r| r.get(0),
            )?;
            if inside {
                return Err(Error::Invalid("cannot move a notebook into itself"));
            }
        }
        let n = tx.execute(
            "UPDATE notebooks SET parent_id = ?1,
               position = (SELECT coalesce(max(position) + 1, 0) FROM notebooks WHERE parent_id IS ?1 AND id != ?3),
               updated_at = ?2
             WHERE id = ?3",
            params![parent_id, now(), id],
        )?;
        if n == 0 {
            return Err(Error::NotFound("notebook"));
        }
        tx.commit()?;
        self.notebook(id)
    }

    pub fn place_notebook(&mut self, id: &str, parent_id: Option<&str>, index: usize) -> Result<Notebook> {
        let tx = self.conn.transaction()?;
        if let Some(parent) = parent_id {
            let inside: bool = tx.query_row(
                &format!("SELECT ?1 IN ({DESCENDANTS})"),
                params![parent, id],
                |r| r.get(0),
            )?;
            if inside {
                return Err(Error::Invalid("cannot move a notebook into itself"));
            }
        }
        let n = tx.execute(
            "UPDATE notebooks SET parent_id = ?1, updated_at = ?2 WHERE id = ?3",
            params![parent_id, now(), id],
        )?;
        if n == 0 {
            return Err(Error::NotFound("notebook"));
        }
        let mut order: Vec<String> = tx
            .prepare("SELECT id FROM notebooks WHERE parent_id IS ?1 AND id != ?2 ORDER BY position, name")?
            .query_map(params![parent_id, id], |r| r.get(0))?
            .collect::<rusqlite::Result<_>>()?;
        order.insert(index.min(order.len()), id.to_string());
        for (position, sibling) in order.iter().enumerate() {
            tx.execute(
                "UPDATE notebooks SET position = ?1 WHERE id = ?2",
                params![position as i64, sibling],
            )?;
        }
        tx.commit()?;
        self.notebook(id)
    }

    pub fn delete_notebook(&mut self, id: &str) -> Result<()> {
        let tx = self.conn.transaction()?;
        tx.execute(
            &format!("UPDATE notes SET deleted_at = ? WHERE deleted_at IS NULL AND notebook_id IN ({DESCENDANTS})"),
            params![now(), id],
        )?;
        if tx.execute("UPDATE notebooks SET deleted_at = ?1 WHERE id = ?2 AND deleted_at IS NULL", params![now(), id])? == 0 {
            return Err(Error::NotFound("notebook"));
        }
        tx.execute(
            &format!("UPDATE notebooks SET deleted_at = ?1 WHERE deleted_at IS NULL AND id IN ({DESCENDANTS})"),
            params![now(), id],
        )?;
        delete_empty_deleted_notebooks(&tx)?;
        tx.commit()?;
        Ok(())
    }

    pub fn list_notes(&self, filter: &NoteFilter) -> Result<Vec<NoteSummary>> {
        let mut sql = note_select("substr(n.body, 1, 2000)");
        let mut conds = Vec::new();
        let mut args: Vec<Value> = Vec::new();
        let query = filter.query.as_deref().map(fts_query).filter(|q| !q.is_empty());
        if let Some(q) = &query {
            sql.push_str(" JOIN notes_fts ON notes_fts.rowid = n.rowid");
            conds.push("notes_fts MATCH ?".to_string());
            args.push(q.clone().into());
        }
        conds.push(if filter.trashed == Some(true) {
            "n.deleted_at IS NOT NULL".to_string()
        } else {
            "n.deleted_at IS NULL".to_string()
        });
        if filter.trashed != Some(true) || filter.template.is_some() {
            conds.push("n.is_template = ?".to_string());
            args.push((filter.template.unwrap_or(false) as i64).into());
        }
        if let Some(id) = &filter.notebook_id {
            conds.push(format!("n.notebook_id IN ({DESCENDANTS})"));
            args.push(id.clone().into());
        }
        if let Some(status) = filter.status {
            conds.push("n.status = ?".to_string());
            args.push(status.as_str().to_string().into());
        }
        if let Some(tag) = &filter.tag {
            conds.push(
                "EXISTS (SELECT 1 FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = n.id AND t.name = ?)"
                    .to_string(),
            );
            args.push(tag.clone().into());
        }
        if let Some(pinned) = filter.pinned {
            conds.push("n.pinned = ?".to_string());
            args.push((pinned as i64).into());
        }
        sql.push_str(" WHERE ");
        sql.push_str(&conds.join(" AND "));
        let sort = filter.sort.unwrap_or_default();
        let dir = match filter.sort_dir.unwrap_or(if matches!(sort, Sort::Title) { SortDir::Asc } else { SortDir::Desc }) {
            SortDir::Asc => "ASC",
            SortDir::Desc => "DESC",
        };
        sql.push_str(&match (&query, sort) {
            (Some(_), _) => " ORDER BY bm25(notes_fts, 10.0, 1.0)".to_string(),
            (None, Sort::Updated) => format!(" ORDER BY n.pinned DESC, n.updated_at {dir}"),
            (None, Sort::Created) => format!(" ORDER BY n.pinned DESC, n.created_at {dir}"),
            (None, Sort::Manual) => " ORDER BY n.pinned DESC, n.position".to_string(),
            (None, Sort::Title) => format!(" ORDER BY n.pinned DESC, n.title COLLATE NOCASE {dir}, n.updated_at DESC"),
        });
        let mut stmt = self.conn.prepare(&sql)?;
        let rows = stmt.query_map(params_from_iter(args), |r| note_from_row(r).map(|n| n.summary))?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn get_note(&self, id: &str) -> Result<Note> {
        self.conn
            .query_row(&format!("{} WHERE n.id = ?", note_select("n.body")), [id], note_from_row)
            .optional()?
            .ok_or(Error::NotFound("note"))
    }

    pub fn create_note(&mut self, notebook_id: Option<&str>, template: bool) -> Result<Note> {
        let tx = self.conn.transaction()?;
        let id = insert_note(&tx, notebook_id, "", "", template)?;
        tx.commit()?;
        self.get_note(&id)
    }

    pub fn update_note(&mut self, id: &str, patch: NotePatch) -> Result<Note> {
        let cur = self.get_note(id)?;
        let s = &cur.summary;
        let title = patch.title.unwrap_or_else(|| s.title.clone());
        let body = patch.body.unwrap_or_else(|| cur.body.clone());
        let status = patch.status.unwrap_or(s.status);
        let pinned = patch.pinned.unwrap_or(s.pinned);
        let notebook_id = patch.notebook_id.unwrap_or_else(|| s.notebook_id.clone());
        let tags = patch.tags.map(normalize_tags).filter(|t| *t != s.tags);
        let changed = title != s.title
            || body != cur.body
            || status != s.status
            || notebook_id != s.notebook_id
            || tags.is_some();
        let updated_at = if changed { now() } else { s.updated_at };
        let tx = self.conn.transaction()?;
        tx.execute(
            "UPDATE notes SET title = ?1, body = ?2, status = ?3, pinned = ?4, notebook_id = ?5, updated_at = ?6 WHERE id = ?7",
            params![title, body, status, pinned, notebook_id, updated_at, id],
        )?;
        if let Some(tags) = tags {
            tx.execute("DELETE FROM note_tags WHERE note_id = ?", [id])?;
            for tag in &tags {
                tx.execute("INSERT OR IGNORE INTO tags(name) VALUES (?)", [tag])?;
                tx.execute(
                    "INSERT INTO note_tags(note_id, tag_id) SELECT ?1, id FROM tags WHERE name = ?2",
                    params![id, tag],
                )?;
            }
            delete_unused_tags(&tx)?;
        }
        tx.commit()?;
        self.get_note(id)
    }

    pub fn reorder_notes(&mut self, ids: &[String]) -> Result<()> {
        let tx = self.conn.transaction()?;
        let mut positions = Vec::with_capacity(ids.len());
        for id in ids {
            let position: i64 = tx
                .query_row("SELECT position FROM notes WHERE id = ?", [id], |r| r.get(0))
                .optional()?
                .ok_or(Error::NotFound("note"))?;
            positions.push(position);
        }
        positions.sort_unstable();
        for (id, position) in ids.iter().zip(positions) {
            tx.execute("UPDATE notes SET position = ?1 WHERE id = ?2", params![position, id])?;
        }
        tx.commit()?;
        Ok(())
    }

    fn set_deleted_at(&self, id: &str, deleted_at: Option<i64>) -> Result<()> {
        if self
            .conn
            .execute("UPDATE notes SET deleted_at = ?1 WHERE id = ?2", params![deleted_at, id])?
            == 0
        {
            return Err(Error::NotFound("note"));
        }
        Ok(())
    }

    pub fn trash_note(&mut self, id: &str) -> Result<()> {
        self.set_deleted_at(id, Some(now()))
    }

    pub fn restore_note(&mut self, id: &str) -> Result<()> {
        self.set_deleted_at(id, None)?;
        self.conn.execute(
            "WITH RECURSIVE up(id) AS (
               SELECT notebook_id FROM notes WHERE id = ?
               UNION SELECT b.parent_id FROM notebooks b JOIN up ON b.id = up.id
             )
             UPDATE notebooks SET deleted_at = NULL WHERE id IN (SELECT id FROM up)",
            [id],
        )?;
        Ok(())
    }

    pub fn delete_note_forever(&mut self, id: &str) -> Result<()> {
        let tx = self.conn.transaction()?;
        delete_note(&tx, id)?;
        delete_unused_tags(&tx)?;
        delete_empty_deleted_notebooks(&tx)?;
        tx.commit()?;
        Ok(())
    }

    pub fn empty_trash(&mut self) -> Result<()> {
        let tx = self.conn.transaction()?;
        let ids: Vec<String> = tx
            .prepare("SELECT id FROM notes WHERE deleted_at IS NOT NULL")?
            .query_map([], |r| r.get(0))?
            .collect::<rusqlite::Result<_>>()?;
        for id in &ids {
            delete_note(&tx, id)?;
        }
        delete_unused_tags(&tx)?;
        delete_empty_deleted_notebooks(&tx)?;
        tx.commit()?;
        Ok(())
    }

    pub fn list_tags(&self) -> Result<Vec<TagCount>> {
        let mut stmt = self.conn.prepare(
            "SELECT t.name, count(*) FROM tags t
             JOIN note_tags nt ON nt.tag_id = t.id
             JOIN notes n ON n.id = nt.note_id AND n.deleted_at IS NULL AND NOT n.is_template
             GROUP BY t.id ORDER BY t.name COLLATE NOCASE",
        )?;
        let rows = stmt.query_map([], |r| Ok(TagCount { name: r.get(0)?, count: r.get(1)? }))?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn get_counts(&self) -> Result<Counts> {
        let (all, pinned, trash, templates) = self.conn.query_row(
            "SELECT count(*) FILTER (WHERE deleted_at IS NULL AND NOT is_template),
                    count(*) FILTER (WHERE deleted_at IS NULL AND NOT is_template AND pinned),
                    count(*) FILTER (WHERE deleted_at IS NOT NULL),
                    count(*) FILTER (WHERE deleted_at IS NULL AND is_template)
             FROM notes",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )?;
        let mut by_status: HashMap<Status, i64> = Status::ALL.into_iter().map(|s| (s, 0)).collect();
        let mut stmt = self
            .conn
            .prepare("SELECT status, count(*) FROM notes WHERE deleted_at IS NULL AND NOT is_template GROUP BY status")?;
        for row in stmt.query_map([], |r| Ok((r.get::<_, Status>(0)?, r.get::<_, i64>(1)?)))? {
            let (status, count) = row?;
            by_status.insert(status, count);
        }
        Ok(Counts { all, pinned, trash, templates, by_status })
    }

    pub fn add_file(&mut self, data: &[u8]) -> Result<String> {
        let mime = image_mime(data).ok_or(Error::Invalid("unsupported image type"))?;
        let id = new_id();
        self.conn.execute(
            "INSERT INTO files(id, mime, data, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![id, mime, data, now()],
        )?;
        Ok(id)
    }

    pub fn get_file(&self, id: &str) -> Result<(String, Vec<u8>)> {
        self.conn
            .query_row("SELECT mime, data FROM files WHERE id = ?", [id], |r| Ok((r.get(0)?, r.get(1)?)))
            .optional()?
            .ok_or(Error::NotFound("file"))
    }

    pub fn detach_files(&self, body: &str, folder: &str) -> Result<(String, Vec<(String, Vec<u8>)>)> {
        let ids: HashSet<&str> = file_ids(body).collect();
        let mut text = body.to_string();
        let mut files = Vec::new();
        for id in ids {
            let (mime, data) = match self.get_file(id) {
                Err(Error::NotFound(_)) => continue,
                found => found?,
            };
            let name = format!("{id}.{}", mime.trim_start_matches("image/"));
            text = text.replace(&format!("{FILE_URI}{id}"), &format!("{folder}/{name}"));
            files.push((name, data));
        }
        Ok((text, files))
    }

    pub fn get_setting(&self, key: &str) -> Result<Option<String>> {
        Ok(self
            .conn
            .query_row("SELECT value FROM settings WHERE key = ?", [key], |r| r.get(0))
            .optional()?)
    }

    pub fn set_setting(&mut self, key: &str, value: &str) -> Result<()> {
        self.conn.execute(
            "INSERT INTO settings(key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, value],
        )?;
        Ok(())
    }
}
