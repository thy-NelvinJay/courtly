# 14: Profile photo

**What to build:** a Player uploads a profile photo; it shows on their profile and wherever their avatar appears.

**Blocked by:** 13

**Status:** resolved

- [x] Browser resizes to about 512px JPEG before upload
- [x] Server Action validates type and size (under the 1MB Server Action default), uploads with the admin client, stores `photoFileId`, deletes the previous file
- [x] Displayed with a plain `<img>` on the file `view` URL; no proxy, no Next image optimisation
- [x] Players without a photo get a fallback avatar
- [x] Core tests cover validation and old-photo deletion (in-memory Storage fake)
- [x] Hand-check at phone width (no browser in the agent session): add a photo on the Profile tab from a phone camera shot (upright, about 512px, under 1MB on the live bucket), then change it (the old file is gone from the `photos` bucket in the Console); the photo shows in the profile header, the feed, a Court's here-now list and a roster; a transparent PNG gets a white background

## Comments

2026-12-08, implementation:

- Core: `replacePhoto(viewer, file)` returns `invalid-input` unless the file is declared `image/jpeg`, starts with the JPEG signature bytes (the declared type is the client's word) and is at most 1,000,000 bytes (under the 1MB Server Action body limit, leaving room for the rest of the form). It uploads under a fresh ID as `photo.jpg` (so the bucket's extension rule never sees the client's name), saves `photoFileId`, then deletes the previous file; a failed delete is logged, not raised, since the new photo is already saved.
- `Player` now carries `photoUrl` (null without a photo), built from the injected `fileViewUrl(bucketId, fileId)`: the file's `view` URL with `project` in the query, because a plain `<img>` sends no headers. Every Player (profile, Activity, here-now, rosters) goes through one mapping, so the photo shows wherever `Avatar` does; without one, `Avatar` keeps the initial.
- The browser scales the picked image to at most 512px on its longest side and encodes a JPEG at 0.85 quality, on a white background. `createImageBitmap` applies EXIF orientation.
- The in-memory fake has Storage `createFile`/`deleteFile`, enforcing the bucket's size and extension rules from `appwrite.config.json`, and `view(url)` returns the file a browser would get.
- Not handled: two uploads at once can leave one orphaned file; a failed row update after the upload leaves the new file orphaned. Deleting the Demo Player's photo on reset is ticket 26.

2026-12-08: hand-check passed. Resolved.
