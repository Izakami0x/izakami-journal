# Release Packaging and Verification Plan

**Status:** Proposed engineering plan for implementing approved decisions D-028 through D-030. This document does not add a new product feature or change those owner decisions. Tooling details marked as candidates are not final selections.

## 1. Purpose and binding constraints

Turn the approved portable distribution policy into a reproducible, testable release process:

- **Primary target — Windows 10:** **.zip** archive.
- Secondary target — Windows 11: **.zip** archive.
- Secondary target — Arch Linux: **.tar.gz** archive.
- Each platform release contains its own Python runtime and application dependencies; end users must not need to install Python separately.
- No traditional installer and no Electron/Tauri desktop wrapper.
- FastAPI serves the built frontend and API from one origin, bound to loopback only.
- Manual, owner-initiated updates; no update checker, background download, hosted service, telemetry, or cloud sync.
- Database, backups, and other user data live outside the extracted application folder.
- Development must continue to support running the backend from source.

The workbook remains the product source of truth. Packaging must not introduce product features or alter calculations, validation, journal semantics, or import/export behavior.

## 2. Proposed build and release pipeline

Build each release on its target operating system rather than attempting cross-platform binary production from one host.

1. Run frontend dependency installation from the lockfile and create the Vite production build.
2. Run backend lint/type checks and the complete automated test suite.
3. Package the FastAPI backend together with the built static frontend and its platform-specific Python runtime/dependencies.
4. Run the packaged application smoke tests on the build host.
5. Create the platform archive from the tested extracted-folder layout:
   - Windows 10 (primary): .zip.
   - Windows 11 (secondary): .zip.
   - Arch Linux (secondary): .tar.gz.
6. Extract the finished archive into a clean path and repeat launch, persistence, shutdown, and data-directory checks. Testing only the build output directory is insufficient.

### Runtime bundler candidate

Evaluate a **one-folder PyInstaller build** as the first implementation candidate. It is a candidate, not an approved final tool choice. The prototype must prove that it includes the interpreter and all required dependencies, starts the local FastAPI service, serves Vite assets, and works on the required OS versions without a separately installed Python runtime. Keep the one-folder layout; do not use a single-file executable for the initial distribution.

Prioritize the Windows 10 build and validation first. Build Windows artifacts on Windows and Linux artifacts on Arch Linux. Do not assume a Linux bundle is portable across arbitrary distributions or that a Windows 10 build proves compatibility with Windows 11. If PyInstaller fails a platform or runtime requirement, record the evidence and compare alternatives before changing the packaging tool.

## 3. Proposed repository layout

Keep source, packaging scripts, and generated release output separate:

~~~text
frontend/                 React + TypeScript + Vite source
backend/                  FastAPI application and domain modules
packaging/
  linux/
    build.sh
    launch.sh
  windows/
    build.ps1
    launch.cmd
  README.md               Packaging workflow and prerequisites
dist/                     Generated local build output; not source-controlled
~~~

The exact source layout may be aligned with the Phase 03 application foundation when that work begins. Do not create empty application directories solely to match this proposal.

### Extracted release folder

The release folder should contain only application/runtime files, platform launch entry point, and concise local documentation. It must not contain the live SQLite database, user backups, credentials, or mutable journal state.

A proposed one-folder layout is:

~~~text
Izakami-Journal/
  launch.sh                # Arch Linux release
  # or launch.cmd          # Windows release
  app/                     # packaged backend/runtime and static frontend assets
  README.txt               # launch, data location, backup, and Windows 10 warning
~~~

The precise PyInstaller output layout may differ; the invariant is that the extracted folder is self-contained for application execution and contains no authoritative user data.

## 4. Launcher and process lifecycle

Each launcher should:

- Resolve paths relative to its own extracted release folder; do not depend on the caller's working directory.
- Start the packaged local service as a foreground application process.
- Bind only to 127.0.0.1 (and IPv6 loopback only if separately required); never bind to 0.0.0.0 or a LAN interface.
- Serve the compiled frontend and /api from the same origin.
- Wait for a successful local health check before opening or displaying the browser URL.
- Report startup failures clearly and write diagnostic logs under the user data directory, not beside the executable.
- Shut down the service cleanly when the launcher is closed or interrupted.
- Avoid administrator/root elevation, OS service installation, autostart registration, firewall changes, and background persistence.

The port-selection and browser-opening mechanism are implementation details to settle during the application foundation. Whatever mechanism is chosen must avoid unsafe port races, must not widen the bind address, and must be tested on every target OS.

## 5. User data and filesystem boundaries

The live database, application-managed backups, migration safety copies, and logs must be outside the release folder.

Proposed default data locations:

- Linux: $XDG_DATA_HOME/izakami-journal when XDG_DATA_HOME is set; otherwise ~/.local/share/izakami-journal.
- Windows: %LOCALAPPDATA%\IzakamiJournal.

Create directories with user-only access where the platform supports it. Use platform-appropriate permissions/ACL behavior and verify it rather than assuming identical semantics.

The application must never derive its database path from the current working directory or the release folder. Moving, renaming, extracting, or deleting an application folder must not move or delete journal data. Backups exported by the owner remain subject to the approved .izj workflow and must not be silently placed inside a replaceable release directory.

The exact subdirectory names and log-retention policy can be finalized with the application configuration implementation. Do not invent a user-visible storage-setting feature.

## 6. Startup and database migration safety

Startup must distinguish a new empty installation from an existing database that is missing, unreadable, or requires migration. It must never silently replace an existing unreadable database with a fresh empty journal.

Proposed startup sequence:

1. Resolve and validate the user data directory.
2. Open the existing database without destructive initialization.
3. If a schema migration is required, create a verified SQLite safety copy outside the release folder before applying it.
4. Apply the Alembic migration.
5. Run required SQLite integrity and foreign-key checks, plus application schema/version checks.
6. Start serving the application only after migration and validation succeed.
7. If migration or verification fails, preserve the original database/safety copy, stop startup, and show an actionable recovery error. Never silently continue against a newly created empty database.

Migration tests must cover clean databases, realistic populated fixtures, every supported prior schema version, interrupted/failed migrations, foreign-key integrity, and preservation of trade UUIDs, values, sequence order, configuration references, and evidence links. The retention policy for migration safety copies is an implementation detail that must be explicitly documented before it is enabled; it must not conflict with D-024 backup/recovery retention rules.

## 7. Manual update workflow

1. The owner downloads the release archive for the target operating system.
2. The owner extracts it into a new, separate application folder.
3. The owner launches the new folder; the existing folder and user data remain untouched by extraction.
4. The new version validates the existing database and applies only tested migrations.
5. The owner confirms the new version opens and the journal is intact before choosing to remove an older application folder.

Do not add automatic update checks or background downloads. Do not claim that launching an older binary against a database already migrated by a newer version is a safe rollback. A tested pre-migration database safety copy and a documented recovery path are required for migration failure. Any future downgrade/rollback feature would need a separate design and approval.

## 8. Platform verification matrix

Track each OS independently in docs/TEST_RESULTS.md. A pass on one platform does not imply a pass on another.

| Area | Windows 10 (primary) | Windows 11 (secondary) | Arch Linux (secondary) |
|---|---|---|---|
| Archive | Extract .tar.gz to a clean path | Extract .zip to a clean path | Extract .zip to a clean path |
| Runtime independence | Launch without system Python | Launch without system Python | Launch without system Python; record exact edition/build |
| Frontend/API | Static assets and API same-origin | Same | Same |
| Network boundary | Confirm loopback-only listener | Confirm loopback-only listener | Confirm loopback-only listener |
| Process lifecycle | Start, health check, browser URL, clean stop | Same, including console/window behavior | Same |
| Data location | XDG/default path, permissions, not in release folder | %LOCALAPPDATA%, not in release folder | %LOCALAPPDATA%, not in release folder |
| Persistence | Create/restart/reopen journal data | Same | Same |
| Migrations | Upgrade fixture and failure recovery | Same | Same |
| Backup/recovery | .izj export/import and D-024 safety behavior | Same | Same |
| Update | Extract new folder; verify data retained | Same | Same |
| Clean extraction | Run from path containing spaces and non-ASCII characters where supported | Same | Same |

For every run record OS edition/version/build, architecture, runtime bundle version, commit SHA, archive name/hash if available, exact commands/scenarios, actual outcome, and limitations. Windows 10 results must explicitly state that Windows 10 reached end of support on 2025-10-14; compatibility testing is not a security endorsement.

## 9. Release acceptance checklist

A release candidate is not ready until all applicable checks pass:

- [ ] Frontend production assets are included and served locally.
- [ ] The platform-specific runtime and dependencies are bundled; no system Python is required.
- [ ] Archive extracts cleanly and launches from a path unrelated to the source checkout.
- [ ] Launcher uses a loopback-only address and does not install a service or require elevation.
- [ ] Browser access, API health, clean shutdown, and clear startup errors work.
- [ ] Database and backups are stored outside the release folder.
- [ ] Existing data survives application-folder replacement.
- [ ] Migrations have pre-migration safety copies, failure handling, and populated-database regression coverage.
- [ ] .izj export/import and recovery tests pass.
- [ ] Independent platform results are recorded in TEST_RESULTS.md.
- [ ] Windows 10 limitations and end-of-support warning are visible in release documentation.
- [ ] Release notes and manual update instructions are complete.

## 10. Open implementation details

These are not settled by D-030 and should be decided from a working Phase 03 prototype and test evidence:

1. Final runtime bundler and Python version, prioritizing Windows 10 compatibility.
2. Exact backend executable/resource layout and static-asset lookup mechanism.
3. Local port allocation, health-check, and browser-opening behavior.
4. Final data subdirectory names, log rotation, and migration-safety-copy retention.
5. Whether release archives receive published SHA-256 sidecar files and how release provenance is recorded.

Do not silently convert these candidates into approved decisions. If an implementation choice materially changes the approved architecture or user-visible behavior, record it for owner review before proceeding.

## 11. Implementation order and dependencies

1. Complete Phase 00–02 exit criteria and evidence required by the roadmap; do not bypass the existing gate.
2. Build the Phase 03 source-based application foundation and reproducible development/test commands.
3. Implement the backend static-asset serving and OS-specific data-directory abstraction.
4. Add database migration safety and tests before relying on startup migrations.
5. Run the first native packaging spike on Windows 10 to evaluate the runtime-bundler candidate; assess Windows 11 and Arch Linux as secondary targets afterward.
6. Implement launchers and archive creation only after the spike passes.
7. Execute the platform matrix and record actual outcomes before release.

No packaging code or release artifact is implied by this plan.
