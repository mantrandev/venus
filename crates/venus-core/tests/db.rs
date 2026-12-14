use std::thread::sleep;
use std::time::Duration;

use venus_core::{Db, Error, NoteFilter, NotePatch, NoteSummary, Sort, SortDir, Status, TagCount};

fn db() -> Db {
    Db::open_in_memory().unwrap()
}

fn ids(notes: &[NoteSummary]) -> Vec<String> {
    notes.iter().map(|n| n.id.clone()).collect()
}

fn titles(notes: &[NoteSummary]) -> Vec<String> {
    notes.iter().map(|n| n.title.clone()).collect()
}

fn note(db: &mut Db, notebook: Option<&str>, title: &str, body: &str) -> String {
    let id = db.create_note(notebook, false).unwrap().summary.id;
    db.update_note(
        &id,
        NotePatch { title: Some(title.into()), body: Some(body.into()), ..Default::default() },
    )
    .unwrap();
    id
}

fn search(db: &Db, q: &str) -> Vec<NoteSummary> {
    db.list_notes(&NoteFilter { query: Some(q.into()), ..Default::default() }).unwrap()
}

#[test]
fn seeds_inbox_and_welcome_note_once() {
    let dir = std::env::temp_dir().join(format!("venus-test-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("venus.db");
    let _ = std::fs::remove_file(&path);
    {
        let db = Db::open(&path).unwrap();
        let books = db.list_notebooks().unwrap();
        assert_eq!(books.len(), 1);
        assert_eq!(books[0].name, "Inbox");
        assert_eq!(books[0].note_count, 1);
        let notes = db.list_notes(&NoteFilter::default()).unwrap();
        assert_eq!(notes.len(), 1);
        assert_eq!(notes[0].notebook_id.as_deref(), Some(books[0].id.as_str()));
    }
    let db = Db::open(&path).unwrap();
    assert_eq!(db.list_notebooks().unwrap().len(), 1);
    assert_eq!(db.list_notes(&NoteFilter::default()).unwrap().len(), 1);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn note_crud() {
    let mut db = db();
    let n = db.create_note(None, false).unwrap();
    assert_eq!(n.summary.title, "");
    assert_eq!(n.body, "");
    assert_eq!(n.summary.status, Status::None);
    assert!(!n.summary.pinned);
    assert!(n.summary.tags.is_empty());
    assert_eq!(n.summary.notebook_id, None);
    assert_eq!(n.summary.deleted_at, None);

    let book = db.create_notebook("Work", None).unwrap();
    let u = db
        .update_note(
            &n.summary.id,
            NotePatch {
                title: Some("Plan".into()),
                body: Some("# Heading\n\n- **bold** item\n- [x] done [link](http://x.y)".into()),
                status: Some(Status::OnHold),
                pinned: Some(true),
                notebook_id: Some(Some(book.id.clone())),
                tags: Some(vec![" b ".into(), "a".into(), "b".into(), "".into()]),
            },
        )
        .unwrap();
    assert_eq!(u.summary.title, "Plan");
    assert_eq!(u.summary.status, Status::OnHold);
    assert!(u.summary.pinned);
    assert_eq!(u.summary.notebook_id, Some(book.id.clone()));
    assert_eq!(u.summary.tags, vec!["a", "b"]);
    assert_eq!(u.summary.snippet, "Heading bold item done link");

    let g = db.get_note(&n.summary.id).unwrap();
    assert_eq!(g.body, u.body);
    assert_eq!(g.created_at, n.created_at);

    let cleared = db
        .update_note(&n.summary.id, NotePatch { notebook_id: Some(None), ..Default::default() })
        .unwrap();
    assert_eq!(cleared.summary.notebook_id, None);
    assert_eq!(cleared.summary.title, "Plan");

    db.delete_note_forever(&n.summary.id).unwrap();
    assert!(matches!(db.get_note(&n.summary.id), Err(Error::NotFound("note"))));
}

#[test]
fn json_shapes_match_contract() {
    let mut db = db();
    let n = db.create_note(None, false).unwrap();
    let v = serde_json::to_value(&n).unwrap();
    for key in ["id", "notebookId", "title", "snippet", "status", "pinned", "tags", "updatedAt", "deletedAt", "isTemplate", "body", "createdAt"] {
        assert!(v.get(key).is_some(), "missing {key}");
    }
    let patch: NotePatch =
        serde_json::from_value(serde_json::json!({ "status": "on_hold", "notebookId": null })).unwrap();
    assert_eq!(patch.status, Some(Status::OnHold));
    assert_eq!(patch.notebook_id, Some(None));
    let patch: NotePatch = serde_json::from_value(serde_json::json!({ "title": "x" })).unwrap();
    assert_eq!(patch.notebook_id, None);
    let filter: NoteFilter =
        serde_json::from_value(serde_json::json!({ "notebookId": "a", "sort": "title", "trashed": true })).unwrap();
    assert_eq!(filter.notebook_id.as_deref(), Some("a"));
    assert!(matches!(filter.sort, Some(Sort::Title)));
    let counts = serde_json::to_value(db.get_counts().unwrap()).unwrap();
    assert_eq!(counts["byStatus"]["on_hold"], 0);
    let book = serde_json::to_value(db.create_notebook("X", None).unwrap()).unwrap();
    assert!(book.get("parentId").is_some() && book.get("noteCount").is_some());
}

#[test]
fn filters() {
    let mut db = db();
    let a = note(&mut db, None, "a", "");
    let b = note(&mut db, None, "b", "");
    let c = note(&mut db, None, "c", "");
    db.update_note(&a, NotePatch { status: Some(Status::Active), pinned: Some(true), tags: Some(vec!["x".into()]), ..Default::default() })
        .unwrap();
    db.update_note(&b, NotePatch { status: Some(Status::Dropped), tags: Some(vec!["x".into(), "y".into()]), ..Default::default() })
        .unwrap();
    db.trash_note(&c).unwrap();

    let list = |f: NoteFilter| ids(&db.list_notes(&f).unwrap());
    assert_eq!(list(NoteFilter { status: Some(Status::Active), ..Default::default() }), vec![a.clone()]);
    assert_eq!(list(NoteFilter { status: Some(Status::Dropped), ..Default::default() }), vec![b.clone()]);
    assert_eq!(list(NoteFilter { tag: Some("y".into()), ..Default::default() }), vec![b.clone()]);
    let mut x = list(NoteFilter { tag: Some("x".into()), ..Default::default() });
    x.sort();
    let mut ab = vec![a.clone(), b.clone()];
    ab.sort();
    assert_eq!(x, ab);
    assert_eq!(list(NoteFilter { pinned: Some(true), ..Default::default() }), vec![a.clone()]);
    assert!(!list(NoteFilter { pinned: Some(false), ..Default::default() }).contains(&a));
    assert_eq!(list(NoteFilter { trashed: Some(true), ..Default::default() }), vec![c.clone()]);
    assert!(!list(NoteFilter::default()).contains(&c));
    assert_eq!(list(NoteFilter { trashed: Some(true), status: Some(Status::Active), ..Default::default() }), Vec::<String>::new());
}

#[test]
fn sorting_puts_pinned_first() {
    let mut db = db();
    let first = note(&mut db, None, "Banana", "");
    sleep(Duration::from_millis(3));
    let second = note(&mut db, None, "apple", "");
    sleep(Duration::from_millis(3));
    let third = note(&mut db, None, "Cherry", "");
    db.update_note(&first, NotePatch { pinned: Some(true), ..Default::default() }).unwrap();
    sleep(Duration::from_millis(3));
    db.update_note(&second, NotePatch { body: Some("edit".into()), ..Default::default() }).unwrap();

    let sorted = |sort| db.list_notes(&NoteFilter { sort: Some(sort), ..Default::default() }).unwrap();
    let updated = ids(&sorted(Sort::Updated));
    assert_eq!(updated[0], first);
    assert_eq!(updated[1], second);
    assert_eq!(updated[2], third);
    let created = ids(&sorted(Sort::Created));
    assert_eq!(created[0], first);
    assert_eq!(created[1], third);
    assert_eq!(created[2], second);
    let by_title = titles(&sorted(Sort::Title));
    assert_eq!(by_title[..3], ["Banana", "apple", "Cherry"]);
}

#[test]
fn sort_direction() {
    let mut db = db();
    let first = note(&mut db, None, "Banana", "");
    sleep(Duration::from_millis(3));
    let second = note(&mut db, None, "apple", "");
    sleep(Duration::from_millis(3));
    let third = note(&mut db, None, "Cherry", "");
    db.update_note(&third, NotePatch { pinned: Some(true), ..Default::default() }).unwrap();

    let sorted = |sort, sort_dir| ids(&db.list_notes(&NoteFilter { sort: Some(sort), sort_dir, ..Default::default() }).unwrap());
    assert_eq!(sorted(Sort::Updated, None)[..3], [third.clone(), second.clone(), first.clone()]);
    assert_eq!(sorted(Sort::Updated, Some(SortDir::Desc))[..3], [third.clone(), second.clone(), first.clone()]);
    assert_eq!(sorted(Sort::Updated, Some(SortDir::Asc))[2..4], [first.clone(), second.clone()]);
    assert_eq!(sorted(Sort::Created, Some(SortDir::Asc))[2..4], [first.clone(), second.clone()]);
    assert_eq!(sorted(Sort::Created, None)[..3], [third.clone(), second.clone(), first.clone()]);
    let by_title = |sort_dir| titles(&db.list_notes(&NoteFilter { sort: Some(Sort::Title), sort_dir, ..Default::default() }).unwrap());
    assert_eq!(by_title(None)[..4], ["Cherry", "apple", "Banana", "Welcome to Venus"]);
    assert_eq!(by_title(Some(SortDir::Asc))[..4], ["Cherry", "apple", "Banana", "Welcome to Venus"]);
    assert_eq!(by_title(Some(SortDir::Desc))[..4], ["Cherry", "Welcome to Venus", "Banana", "apple"]);
    let filter: NoteFilter = serde_json::from_value(serde_json::json!({ "sort": "title", "sortDir": "desc" })).unwrap();
    assert_eq!(filter.sort_dir, Some(SortDir::Desc));
}

#[test]
fn notebook_filter_includes_descendants() {
    let mut db = db();
    let root = db.create_notebook("Root", None).unwrap();
    let child = db.create_notebook("Child", Some(&root.id)).unwrap();
    let grand = db.create_notebook("Grand", Some(&child.id)).unwrap();
    let other = db.create_notebook("Other", None).unwrap();
    let r = note(&mut db, Some(&root.id), "r", "");
    let c = note(&mut db, Some(&child.id), "c", "");
    let g = note(&mut db, Some(&grand.id), "g", "");
    note(&mut db, Some(&other.id), "o", "");
    assert_eq!(child.position, 0);
    assert_eq!(other.position, 2);

    let mut got = ids(&db.list_notes(&NoteFilter { notebook_id: Some(root.id.clone()), ..Default::default() }).unwrap());
    got.sort();
    let mut want = vec![r, c, g.clone()];
    want.sort();
    assert_eq!(got, want);
    assert_eq!(
        ids(&db.list_notes(&NoteFilter { notebook_id: Some(grand.id.clone()), ..Default::default() }).unwrap()),
        vec![g]
    );

    let books = db.list_notebooks().unwrap();
    let count = |id: &str| books.iter().find(|b| b.id == id).unwrap().note_count;
    assert_eq!(count(&root.id), 3);
    assert_eq!(count(&child.id), 2);
    assert_eq!(count(&grand.id), 1);
    assert_eq!(count(&other.id), 1);

    let renamed = db.rename_notebook(&child.id, "Kid").unwrap();
    assert_eq!(renamed.name, "Kid");
    assert_eq!(renamed.parent_id, Some(root.id.clone()));
    assert_eq!(renamed.note_count, 2);
}

#[test]
fn notebook_icon_set_and_clear() {
    let mut db = db();
    let book = db.create_notebook("Work", None).unwrap();
    assert_eq!(book.icon, None);
    let set = db.set_notebook_icon(&book.id, Some("briefcase")).unwrap();
    assert_eq!(set.icon.as_deref(), Some("briefcase"));
    assert_eq!(db.list_notebooks().unwrap().iter().find(|b| b.id == book.id).unwrap().icon.as_deref(), Some("briefcase"));
    assert_eq!(db.set_notebook_icon(&book.id, None).unwrap().icon, None);
    assert!(matches!(db.set_notebook_icon("missing", Some("book")), Err(Error::NotFound(_))));
}

#[test]
fn notebook_move_reparents_and_rejects_cycles() {
    let mut db = db();
    let root = db.create_notebook("Root", None).unwrap();
    let child = db.create_notebook("Child", Some(&root.id)).unwrap();
    let grand = db.create_notebook("Grand", Some(&child.id)).unwrap();
    let other = db.create_notebook("Other", None).unwrap();
    note(&mut db, Some(&grand.id), "g", "");

    let moved = db.move_notebook(&child.id, Some(&other.id)).unwrap();
    assert_eq!(moved.parent_id, Some(other.id.clone()));
    assert_eq!(moved.position, 0);
    let books = db.list_notebooks().unwrap();
    let count = |id: &str| books.iter().find(|b| b.id == id).unwrap().note_count;
    assert_eq!(count(&root.id), 0);
    assert_eq!(count(&other.id), 1);

    let top = db.move_notebook(&child.id, None).unwrap();
    assert_eq!(top.parent_id, None);
    assert_eq!(top.position, 3);

    assert!(matches!(db.move_notebook(&child.id, Some(&grand.id)), Err(Error::Invalid(_))));
    assert!(matches!(db.move_notebook(&child.id, Some(&child.id)), Err(Error::Invalid(_))));
    assert!(matches!(db.move_notebook("missing", None), Err(Error::NotFound(_))));
}

#[test]
fn notebook_delete_moves_notes_to_trash() {
    let mut db = db();
    let root = db.create_notebook("Root", None).unwrap();
    let child = db.create_notebook("Child", Some(&root.id)).unwrap();
    let grand = db.create_notebook("Grand", Some(&child.id)).unwrap();
    let keep = db.create_notebook("Keep", None).unwrap();
    let r = note(&mut db, Some(&root.id), "r", "");
    let g = note(&mut db, Some(&grand.id), "g", "");
    let k = note(&mut db, Some(&keep.id), "k", "");

    db.delete_notebook(&root.id).unwrap();
    let names: Vec<String> = db.list_notebooks().unwrap().into_iter().map(|b| b.name).collect();
    assert!(!names.iter().any(|n| n == "Root" || n == "Child" || n == "Grand"));
    assert!(names.contains(&"Keep".to_string()));

    let mut trashed = ids(&db.list_notes(&NoteFilter { trashed: Some(true), ..Default::default() }).unwrap());
    trashed.sort();
    let mut want = vec![r.clone(), g];
    want.sort();
    assert_eq!(trashed, want);
    assert!(db.get_note(&r).unwrap().summary.deleted_at.is_some());
    assert_eq!(db.get_note(&r).unwrap().summary.notebook_id, Some(root.id.clone()));
    assert_eq!(db.get_note(&k).unwrap().summary.deleted_at, None);
    assert!(matches!(db.delete_notebook(&root.id), Err(Error::NotFound(_))));
}

#[test]
fn search_prefix_diacritics_and_ranking() {
    let mut db = db();
    let vi = note(&mut db, None, "Học tiếng Việt", "Bài một");
    let body_hit = note(&mut db, None, "Groceries", "buy apples and pears");
    let title_hit = note(&mut db, None, "Apple pie", "recipe");

    assert_eq!(ids(&search(&db, "tieng")), vec![vi.clone()]);
    assert_eq!(ids(&search(&db, "tie viet")), vec![vi.clone()]);
    assert_eq!(ids(&search(&db, "TIẾNG")), vec![vi.clone()]);
    assert_eq!(ids(&search(&db, "hoc bai")), vec![vi.clone()]);
    let dong = note(&mut db, None, "Đóng gói", "đường đi");
    assert_eq!(ids(&search(&db, "dong duong")), vec![dong.clone()]);
    assert_eq!(ids(&search(&db, "đóng")), vec![dong.clone()]);
    db.delete_note_forever(&dong).unwrap();
    assert!(search(&db, "dong").is_empty());
    assert_eq!(ids(&search(&db, "appl")), vec![title_hit.clone(), body_hit.clone()]);
    assert_eq!(ids(&search(&db, "appl pear")), vec![body_hit.clone()]);
    assert!(search(&db, "nothinghere").is_empty());

    db.trash_note(&vi).unwrap();
    assert!(search(&db, "tieng").is_empty());
    let trashed = db
        .list_notes(&NoteFilter { query: Some("tieng".into()), trashed: Some(true), ..Default::default() })
        .unwrap();
    assert_eq!(ids(&trashed), vec![vi]);

    db.update_note(&title_hit, NotePatch { title: Some("Cherry pie".into()), ..Default::default() }).unwrap();
    assert_eq!(ids(&search(&db, "apple")), vec![body_hit.clone()]);
    assert_eq!(ids(&search(&db, "cherr")), vec![title_hit]);
    db.delete_note_forever(&body_hit).unwrap();
    assert!(search(&db, "apple").is_empty());
}

#[test]
fn search_special_characters_never_error() {
    let mut db = db();
    let n = note(&mut db, None, "C++ and foo-bar", "key: value \"quoted\" a*b");
    for q in [
        "\"", "\"\"", "'", "-", "--", "*", "a*", ":", "foo:", "title:foo", "NOT", "AND OR", "(", ")", "^", "+", "{", "}",
        "foo-bar", "\"quoted", "c++", "near(a b)", "a OR", "-foo", "*foo", "  ", "", "\u{0}", "~", "/", "\\",
    ] {
        db.list_notes(&NoteFilter { query: Some(q.into()), ..Default::default() })
            .unwrap_or_else(|e| panic!("query {q:?} failed: {e}"));
    }
    assert_eq!(ids(&search(&db, "foo-bar")), vec![n.clone()]);
    assert_eq!(ids(&search(&db, "key:")), vec![n.clone()]);
    assert_eq!(ids(&search(&db, "\"quot")), vec![n.clone()]);
    assert!(ids(&search(&db, "AND")).contains(&n));
    assert_eq!(search(&db, "-").len(), db.list_notes(&NoteFilter::default()).unwrap().len());
}

#[test]
fn trash_restore_delete_forever() {
    let mut db = db();
    let n = note(&mut db, None, "t", "");
    db.trash_note(&n).unwrap();
    assert!(db.get_note(&n).unwrap().summary.deleted_at.is_some());
    assert!(!ids(&db.list_notes(&NoteFilter::default()).unwrap()).contains(&n));
    db.restore_note(&n).unwrap();
    assert_eq!(db.get_note(&n).unwrap().summary.deleted_at, None);
    assert!(ids(&db.list_notes(&NoteFilter::default()).unwrap()).contains(&n));
    db.trash_note(&n).unwrap();
    db.delete_note_forever(&n).unwrap();
    assert!(db.list_notes(&NoteFilter { trashed: Some(true), ..Default::default() }).unwrap().is_empty());
    assert!(matches!(db.trash_note(&n), Err(Error::NotFound("note"))));
    assert!(matches!(db.restore_note(&n), Err(Error::NotFound("note"))));
    assert!(matches!(db.delete_note_forever(&n), Err(Error::NotFound("note"))));
}

#[test]
fn tags_are_removed_when_unused() {
    let mut db = db();
    let a = note(&mut db, None, "a", "");
    let b = note(&mut db, None, "b", "");
    db.update_note(&a, NotePatch { tags: Some(vec!["work".into(), "solo".into()]), ..Default::default() }).unwrap();
    db.update_note(&b, NotePatch { tags: Some(vec!["work".into()]), ..Default::default() }).unwrap();
    assert_eq!(
        db.list_tags().unwrap(),
        vec![TagCount { name: "solo".into(), count: 1 }, TagCount { name: "work".into(), count: 2 }]
    );

    db.update_note(&a, NotePatch { tags: Some(vec!["work".into()]), ..Default::default() }).unwrap();
    assert_eq!(db.list_tags().unwrap(), vec![TagCount { name: "work".into(), count: 2 }]);

    db.trash_note(&b).unwrap();
    assert_eq!(db.list_tags().unwrap(), vec![TagCount { name: "work".into(), count: 1 }]);

    db.delete_note_forever(&a).unwrap();
    assert!(db.list_tags().unwrap().is_empty());
    db.restore_note(&b).unwrap();
    assert_eq!(db.list_tags().unwrap(), vec![TagCount { name: "work".into(), count: 1 }]);
    db.delete_note_forever(&b).unwrap();
    assert!(db.list_tags().unwrap().is_empty());
    assert!(db.list_notes(&NoteFilter { tag: Some("work".into()), ..Default::default() }).unwrap().is_empty());
}

#[test]
fn counts() {
    let mut db = db();
    let a = note(&mut db, None, "a", "");
    let b = note(&mut db, None, "b", "");
    let c = note(&mut db, None, "c", "");
    db.update_note(&a, NotePatch { status: Some(Status::Active), pinned: Some(true), ..Default::default() }).unwrap();
    db.update_note(&b, NotePatch { status: Some(Status::OnHold), ..Default::default() }).unwrap();
    db.update_note(&c, NotePatch { status: Some(Status::OnHold), pinned: Some(true), ..Default::default() }).unwrap();
    db.trash_note(&c).unwrap();

    let counts = db.get_counts().unwrap();
    assert_eq!(counts.all, 3);
    assert_eq!(counts.pinned, 1);
    assert_eq!(counts.trash, 1);
    assert_eq!(counts.by_status[&Status::None], 1);
    assert_eq!(counts.by_status[&Status::Active], 1);
    assert_eq!(counts.by_status[&Status::OnHold], 1);
    assert_eq!(counts.by_status[&Status::Completed], 0);
    assert_eq!(counts.by_status[&Status::Dropped], 0);
}

#[test]
fn settings() {
    let mut db = db();
    assert_eq!(db.get_setting("theme").unwrap(), None);
    db.set_setting("theme", "dark").unwrap();
    assert_eq!(db.get_setting("theme").unwrap().as_deref(), Some("dark"));
    db.set_setting("theme", "light").unwrap();
    assert_eq!(db.get_setting("theme").unwrap().as_deref(), Some("light"));
}

#[test]
fn updated_at_bumps_only_on_content_changes() {
    let mut db = db();
    let n = db.create_note(None, false).unwrap();
    let id = n.summary.id.clone();
    let t0 = n.summary.updated_at;

    sleep(Duration::from_millis(5));
    let pinned = db.update_note(&id, NotePatch { pinned: Some(true), ..Default::default() }).unwrap();
    assert!(pinned.summary.pinned);
    assert_eq!(pinned.summary.updated_at, t0);

    sleep(Duration::from_millis(5));
    let same = db
        .update_note(&id, NotePatch { title: Some("".into()), body: Some("".into()), tags: Some(vec![]), ..Default::default() })
        .unwrap();
    assert_eq!(same.summary.updated_at, t0);

    let mut last = t0;
    let patches = [
        NotePatch { title: Some("t".into()), ..Default::default() },
        NotePatch { body: Some("b".into()), ..Default::default() },
        NotePatch { status: Some(Status::Completed), ..Default::default() },
        NotePatch { tags: Some(vec!["x".into()]), ..Default::default() },
        NotePatch { notebook_id: Some(Some(db.list_notebooks().unwrap()[0].id.clone())), ..Default::default() },
    ];
    for patch in patches {
        sleep(Duration::from_millis(5));
        let u = db.update_note(&id, patch).unwrap();
        assert!(u.summary.updated_at > last);
        last = u.summary.updated_at;
    }
}

#[test]
fn snippet_is_limited_to_160_chars() {
    let mut db = db();
    let body = format!("> quote\n```rust\nlet x = 1;\n```\n1. {}", "é".repeat(300));
    let n = note(&mut db, None, "s", &body);
    let s = db.get_note(&n).unwrap().summary.snippet;
    assert_eq!(s.chars().count(), 160);
    assert!(s.starts_with("quote let x = 1; éé"));
}

fn template(db: &mut Db, notebook: Option<&str>, title: &str, body: &str) -> String {
    let id = db.create_note(notebook, true).unwrap().summary.id;
    db.update_note(&id, NotePatch { title: Some(title.into()), body: Some(body.into()), ..Default::default() }).unwrap();
    id
}

#[test]
fn migrates_v1_database_in_place() {
    let dir = std::env::temp_dir().join(format!("venus-migrate-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("venus.db");
    let _ = std::fs::remove_file(&path);
    let id = {
        let mut db = Db::open(&path).unwrap();
        note(&mut db, None, "Old note", "kept body")
    };
    {
        let conn = rusqlite::Connection::open(&path).unwrap();
        conn.execute_batch("ALTER TABLE notes DROP COLUMN is_template; ALTER TABLE notes DROP COLUMN position; ALTER TABLE notebooks DROP COLUMN icon; ALTER TABLE notebooks DROP COLUMN deleted_at; DROP TABLE files; PRAGMA user_version = 1").unwrap();
    }
    let db = Db::open(&path).unwrap();
    let version: i64 = rusqlite::Connection::open(&path).unwrap().query_row("PRAGMA user_version", [], |r| r.get(0)).unwrap();
    assert_eq!(version, 6);
    let notes = db.list_notes(&NoteFilter::default()).unwrap();
    let manual = db.list_notes(&NoteFilter { sort: Some(Sort::Manual), ..Default::default() }).unwrap();
    assert_eq!(ids(&manual), ids(&notes));
    assert_eq!(notes.len(), 2);
    assert!(notes.iter().all(|n| !n.is_template));
    let n = db.get_note(&id).unwrap();
    assert_eq!(n.summary.title, "Old note");
    assert_eq!(n.body, "kept body");
    assert_eq!(db.list_notebooks().unwrap().len(), 1);
    assert!(db.list_notes(&NoteFilter { template: Some(true), ..Default::default() }).unwrap().is_empty());
    assert_eq!(ids(&search(&db, "kept")), vec![id]);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn templates_are_kept_out_of_normal_views() {
    let mut db = db();
    for n in db.list_notes(&NoteFilter::default()).unwrap() {
        db.delete_note_forever(&n.id).unwrap();
    }
    let book = db.create_notebook("Work", None).unwrap();
    let n = note(&mut db, Some(&book.id), "Meeting", "agenda");
    let t = template(&mut db, Some(&book.id), "Meeting template", "agenda");
    db.update_note(&t, NotePatch { status: Some(Status::Active), pinned: Some(true), tags: Some(vec!["tpl".into()]), ..Default::default() })
        .unwrap();
    assert!(db.get_note(&t).unwrap().summary.is_template);
    assert!(!db.get_note(&n).unwrap().summary.is_template);

    let list = |f: NoteFilter| ids(&db.list_notes(&f).unwrap());
    assert_eq!(list(NoteFilter::default()), vec![n.clone()]);
    assert_eq!(list(NoteFilter { notebook_id: Some(book.id.clone()), ..Default::default() }), vec![n.clone()]);
    assert!(list(NoteFilter { status: Some(Status::Active), ..Default::default() }).is_empty());
    assert!(list(NoteFilter { pinned: Some(true), ..Default::default() }).is_empty());
    assert!(list(NoteFilter { tag: Some("tpl".into()), ..Default::default() }).is_empty());
    assert_eq!(ids(&search(&db, "agenda")), vec![n.clone()]);

    assert_eq!(list(NoteFilter { template: Some(true), ..Default::default() }), vec![t.clone()]);
    assert_eq!(list(NoteFilter { template: Some(true), query: Some("agenda".into()), ..Default::default() }), vec![t.clone()]);

    let counts = db.get_counts().unwrap();
    assert_eq!(counts.all, 1);
    assert_eq!(counts.pinned, 0);
    assert_eq!(counts.templates, 1);
    assert_eq!(counts.by_status[&Status::Active], 0);
    assert_eq!(counts.by_status[&Status::None], 1);
    assert_eq!(db.list_notebooks().unwrap().iter().find(|b| b.id == book.id).unwrap().note_count, 1);
    assert!(db.list_tags().unwrap().is_empty());
}

#[test]
fn templates_trash_restore_and_delete() {
    let mut db = db();
    let t = template(&mut db, None, "T", "");
    db.trash_note(&t).unwrap();
    assert_eq!(db.get_counts().unwrap().templates, 0);
    assert_eq!(db.get_counts().unwrap().trash, 1);
    assert!(db.list_notes(&NoteFilter { template: Some(true), ..Default::default() }).unwrap().is_empty());
    assert_eq!(ids(&db.list_notes(&NoteFilter { trashed: Some(true), ..Default::default() }).unwrap()), vec![t.clone()]);
    db.restore_note(&t).unwrap();
    assert_eq!(ids(&db.list_notes(&NoteFilter { template: Some(true), ..Default::default() }).unwrap()), vec![t.clone()]);
    db.trash_note(&t).unwrap();
    db.delete_note_forever(&t).unwrap();
    assert!(db.list_notes(&NoteFilter { trashed: Some(true), ..Default::default() }).unwrap().is_empty());
}

#[test]
fn notebook_place_reorders_siblings_and_reparents() {
    let mut db = db();
    let a = db.create_notebook("A", None).unwrap();
    let b = db.create_notebook("B", None).unwrap();
    let c = db.create_notebook("C", None).unwrap();
    let top = |db: &Db| -> Vec<String> {
        db.list_notebooks().unwrap().into_iter().filter(|n| n.parent_id.is_none()).map(|n| n.name).collect()
    };
    assert_eq!(top(&db), ["Inbox", "A", "B", "C"]);

    assert_eq!(db.place_notebook(&c.id, None, 0).unwrap().position, 0);
    assert_eq!(top(&db), ["C", "Inbox", "A", "B"]);
    db.place_notebook(&c.id, None, 2).unwrap();
    assert_eq!(top(&db), ["Inbox", "A", "C", "B"]);
    db.place_notebook(&a.id, None, 99).unwrap();
    assert_eq!(top(&db), ["Inbox", "C", "B", "A"]);

    let child = db.create_notebook("Child", Some(&b.id)).unwrap();
    let placed = db.place_notebook(&a.id, Some(&b.id), 0).unwrap();
    assert_eq!(placed.parent_id.as_deref(), Some(b.id.as_str()));
    assert_eq!(placed.position, 0);
    let inside: Vec<String> = db
        .list_notebooks()
        .unwrap()
        .into_iter()
        .filter(|n| n.parent_id.as_deref() == Some(b.id.as_str()))
        .map(|n| n.name)
        .collect();
    assert_eq!(inside, ["A", "Child"]);
    assert_eq!(top(&db), ["Inbox", "C", "B"]);

    assert!(matches!(db.place_notebook(&b.id, Some(&child.id), 0), Err(Error::Invalid(_))));
    assert!(matches!(db.place_notebook(&b.id, Some(&b.id), 0), Err(Error::Invalid(_))));
    assert!(matches!(db.place_notebook("missing", None, 0), Err(Error::NotFound(_))));
}

#[test]
fn manual_order_and_reorder_notes() {
    let mut db = db();
    let nb = db.create_notebook("Work", None).unwrap();
    let a = note(&mut db, Some(&nb.id), "A", "");
    let b = note(&mut db, None, "B", "");
    let c = note(&mut db, Some(&nb.id), "C", "");
    let d = note(&mut db, Some(&nb.id), "D", "");
    let manual = |db: &Db, notebook: Option<&str>| {
        titles(
            &db.list_notes(&NoteFilter { notebook_id: notebook.map(String::from), sort: Some(Sort::Manual), ..Default::default() })
                .unwrap(),
        )
    };
    assert_eq!(manual(&db, None), ["D", "C", "B", "A", "Welcome to Venus"]);

    let before = db.get_note(&a).unwrap().summary.updated_at;
    db.reorder_notes(&[a.clone(), d.clone(), c.clone()]).unwrap();
    assert_eq!(manual(&db, Some(&nb.id)), ["A", "D", "C"]);
    assert_eq!(manual(&db, None), ["A", "D", "B", "C", "Welcome to Venus"]);
    assert_eq!(db.get_note(&a).unwrap().summary.updated_at, before);

    db.update_note(&c, NotePatch { pinned: Some(true), ..Default::default() }).unwrap();
    assert_eq!(manual(&db, None), ["C", "A", "D", "B", "Welcome to Venus"]);

    assert!(matches!(db.reorder_notes(&[b.clone(), "missing".into()]), Err(Error::NotFound(_))));
    assert_eq!(manual(&db, None), ["C", "A", "D", "B", "Welcome to Venus"]);
    let filter: NoteFilter = serde_json::from_value(serde_json::json!({ "sort": "manual" })).unwrap();
    assert!(matches!(filter.sort, Some(Sort::Manual)));
}

#[test]
fn files_keep_image_bytes_and_type() {
    let mut db = db();
    let png = b"\x89PNG\r\n\x1a\nrest of the image";
    let id = db.add_file(png).unwrap();
    assert_eq!(db.get_file(&id).unwrap(), ("image/png".to_string(), png.to_vec()));

    let kinds: [(&[u8], &str); 4] = [
        (b"\xff\xd8\xff\xe0jpeg", "image/jpeg"),
        (b"GIF89a....", "image/gif"),
        (b"GIF87a....", "image/gif"),
        (b"RIFF\x10\x00\x00\x00WEBPVP8 ", "image/webp"),
    ];
    for (data, mime) in kinds {
        let id = db.add_file(data).unwrap();
        assert_eq!(db.get_file(&id).unwrap().0, mime);
    }

    assert!(matches!(db.add_file(b"<svg xmlns=\"http://www.w3.org/2000/svg\"/>"), Err(Error::Invalid(_))));
    assert!(matches!(db.add_file(b"RIFF\x10\x00\x00\x00WAVE"), Err(Error::Invalid(_))));
    assert!(matches!(db.add_file(b""), Err(Error::Invalid(_))));
    assert!(matches!(db.get_file("missing"), Err(Error::NotFound(_))));
}

#[test]
fn detaching_files_points_the_text_at_a_folder() {
    let mut db = db();
    let png = db.add_file(PNG).unwrap();
    let gif = db.add_file(b"GIF89a image").unwrap();
    let body = format!("![a w:30%](venus://file/{png}) ![b](venus://file/{gif}) ![c](venus://file/{png}) ![d](venus://file/gone) [n](venus://note/{png})");
    let (text, mut files) = db.detach_files(&body, "images").unwrap();
    assert_eq!(
        text,
        format!("![a w:30%](images/{png}.png) ![b](images/{gif}.gif) ![c](images/{png}.png) ![d](venus://file/gone) [n](venus://note/{png})")
    );
    let mut expected = vec![(format!("{png}.png"), PNG.to_vec()), (format!("{gif}.gif"), b"GIF89a image".to_vec())];
    files.sort();
    expected.sort();
    assert_eq!(files, expected);
    assert_eq!(db.detach_files("plain", "images").unwrap(), ("plain".to_string(), vec![]));
}

const PNG: &[u8] = b"\x89PNG\r\n\x1a\nimage";

fn image(db: &mut Db, notebook: Option<&str>, files: &[&str]) -> String {
    let body: String = files.iter().map(|f| format!("![clipboard](venus://file/{f})\n")).collect();
    note(db, notebook, "with image", &body)
}

#[test]
fn deleting_a_note_releases_files_nothing_else_holds() {
    let mut db = db();
    let own = db.add_file(PNG).unwrap();
    let shared = db.add_file(PNG).unwrap();
    let trashed = db.add_file(PNG).unwrap();
    let loose = db.add_file(PNG).unwrap();
    let first = image(&mut db, None, &[&own, &shared, &trashed, &own]);
    let second = image(&mut db, None, &[&shared]);
    let third = image(&mut db, None, &[&trashed]);
    db.trash_note(&third).unwrap();

    db.trash_note(&first).unwrap();
    assert!(db.get_file(&own).is_ok());
    db.delete_note_forever(&first).unwrap();
    assert!(matches!(db.get_file(&own), Err(Error::NotFound(_))));
    assert!(db.get_file(&shared).is_ok());
    assert!(db.get_file(&trashed).is_ok());
    assert!(db.get_file(&loose).is_ok());

    db.delete_note_forever(&second).unwrap();
    assert!(matches!(db.get_file(&shared), Err(Error::NotFound(_))));
    db.delete_note_forever(&third).unwrap();
    assert!(matches!(db.get_file(&trashed), Err(Error::NotFound(_))));
    assert!(db.get_file(&loose).is_ok());
}

#[test]
fn opening_releases_files_no_note_holds() {
    let dir = std::env::temp_dir().join(format!("venus-files-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("venus.db");
    let _ = std::fs::remove_file(&path);
    let (held, in_trash, in_template, unlinked, loose) = {
        let mut db = Db::open(&path).unwrap();
        let held = db.add_file(PNG).unwrap();
        let in_trash = db.add_file(PNG).unwrap();
        let in_template = db.add_file(PNG).unwrap();
        let unlinked = db.add_file(PNG).unwrap();
        let loose = db.add_file(PNG).unwrap();
        image(&mut db, None, &[&held]);
        let gone = image(&mut db, None, &[&in_trash]);
        db.trash_note(&gone).unwrap();
        template(&mut db, None, "t", &format!("![a](venus://file/{in_template})"));
        let edited = image(&mut db, None, &[&unlinked]);
        db.update_note(&edited, NotePatch { body: Some("no image now".into()), ..Default::default() }).unwrap();
        assert!(db.get_file(&unlinked).is_ok());
        (held, in_trash, in_template, unlinked, loose)
    };
    let db = Db::open(&path).unwrap();
    assert!(db.get_file(&held).is_ok());
    assert!(db.get_file(&in_trash).is_ok());
    assert!(db.get_file(&in_template).is_ok());
    assert!(matches!(db.get_file(&unlinked), Err(Error::NotFound(_))));
    assert!(matches!(db.get_file(&loose), Err(Error::NotFound(_))));
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn restoring_a_note_brings_back_its_deleted_notebooks() {
    let mut db = db();
    let names = |db: &Db| -> Vec<String> {
        let mut names: Vec<String> = db.list_notebooks().unwrap().into_iter().map(|b| b.name).collect();
        names.sort();
        names
    };
    let root = db.create_notebook("Root", None).unwrap();
    let child = db.create_notebook("Child", Some(&root.id)).unwrap();
    let side = db.create_notebook("Side", Some(&root.id)).unwrap();
    let empty = db.create_notebook("Empty", None).unwrap();
    let r = note(&mut db, Some(&root.id), "r", "");
    let c = note(&mut db, Some(&child.id), "c", "");
    let s = note(&mut db, Some(&side.id), "s", "");

    db.delete_notebook(&empty.id).unwrap();
    db.delete_notebook(&root.id).unwrap();
    assert_eq!(names(&db), ["Inbox"]);

    db.restore_note(&c).unwrap();
    assert_eq!(names(&db), ["Child", "Inbox", "Root"]);
    assert_eq!(db.get_note(&c).unwrap().summary.notebook_id, Some(child.id.clone()));
    assert_eq!(db.get_note(&c).unwrap().summary.deleted_at, None);
    assert!(db.get_note(&r).unwrap().summary.deleted_at.is_some());
    let counts: Vec<i64> = db.list_notebooks().unwrap().into_iter().filter(|b| b.name != "Inbox").map(|b| b.note_count).collect();
    assert_eq!(counts, [1, 1]);

    db.restore_note(&r).unwrap();
    assert_eq!(db.get_note(&r).unwrap().summary.notebook_id, Some(root.id.clone()));
    assert_eq!(names(&db), ["Child", "Inbox", "Root"]);

    db.delete_note_forever(&s).unwrap();
    db.delete_notebook(&root.id).unwrap();
    db.restore_note(&r).unwrap();
    assert_eq!(names(&db), ["Inbox", "Root"]);
    db.delete_note_forever(&c).unwrap();
    db.restore_note(&r).unwrap();
    assert_eq!(names(&db), ["Inbox", "Root"]);
    assert!(db.create_notebook("New", Some(&root.id)).is_ok());
}

#[test]
fn empty_trash_deletes_every_trashed_note_and_what_only_they_held() {
    let mut db = db();
    let gone = db.create_notebook("Gone", None).unwrap();
    let only_trash = db.add_file(PNG).unwrap();
    let shared = db.add_file(PNG).unwrap();
    let live = image(&mut db, None, &[&shared]);
    let a = image(&mut db, Some(&gone.id), &[&only_trash, &shared]);
    let b = note(&mut db, None, "b", "");
    db.update_note(&b, NotePatch { tags: Some(vec!["temp".into()]), ..Default::default() }).unwrap();
    let template_id = template(&mut db, None, "t", "");
    db.delete_notebook(&gone.id).unwrap();
    db.trash_note(&b).unwrap();
    db.trash_note(&template_id).unwrap();

    db.empty_trash().unwrap();
    assert!(db.list_notes(&NoteFilter { trashed: Some(true), ..Default::default() }).unwrap().is_empty());
    assert!(matches!(db.get_note(&a), Err(Error::NotFound(_))));
    assert!(matches!(db.get_note(&template_id), Err(Error::NotFound(_))));
    assert!(db.get_note(&live).is_ok());
    assert!(matches!(db.get_file(&only_trash), Err(Error::NotFound(_))));
    assert!(db.get_file(&shared).is_ok());
    assert!(db.list_tags().unwrap().is_empty());
    assert_eq!(db.get_counts().unwrap().trash, 0);
    db.empty_trash().unwrap();
}
