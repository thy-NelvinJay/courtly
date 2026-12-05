# 14: Profile photo

**What to build:** a Player uploads a profile photo; it shows on their profile and wherever their avatar appears.

**Blocked by:** 13

**Status:** ready-for-agent

- [ ] Browser resizes to about 512px JPEG before upload
- [ ] Server Action validates type and size (under the 1MB Server Action default), uploads with the admin client, stores `photoFileId`, deletes the previous file
- [ ] Displayed with a plain `<img>` on the file `view` URL; no proxy, no Next image optimisation
- [ ] Players without a photo get a fallback avatar
- [ ] Core tests cover validation and old-photo deletion (in-memory Storage fake)
