# Verification · 2026-12-29

A clean dependency install and build ran on Windows with Node.js 24.15.0. Commands below completed with exit code 0. Tests use synthetic content only.

|Check|Observed result|
|---|---|
|`npm test`|12 passed, 0 failed, 0 skipped. Includes every subset of the demo folders, same-name collisions, false preview grouping, missing ZIP parts, corrupt media, abort and changes during export.|
|`npm run test:browser`|Chrome 159.0.8154.112 and Edge 159.0.4402.78 passed. Checked English and Chinese, desktop and 390 px layout, budget suggestions, tabs, help, preview, verification, export and map download. No unexpected network requests or console warnings/errors in the test.|
|Output readback|Two ZIPs with 5 media entries totaling 32 bytes, 2 JSON, one ignored text file and a missing part number produced 3 distinct media files totaling 18 bytes and 2 JSON files totaling 9 bytes. The test read all five outputs back through the final map and compared their contents.|
|Streaming|An 8 MiB + 123 byte synthetic ZIP64 member emitted multiple chunks. Its digest matched Node's independent SHA-256 result.|
|`node tests/scale.mjs`|5,000 tiny stored entries in 50 folders, 3,500 unique. Final local run took 60 ms to scan, 3 ms to plan and 729 ms to verify and replan. A separate 100,000-row in-memory model across 1,000 folders took 15–39 ms per toggle in ten trials. These are Node timings, not browser or disk throughput estimates.|
|`npm audit`|0 reported vulnerabilities at check time.|

## Scope

The browser suite serves the compiled HTML through a mocked test origin. It substitutes the native directory prompt with a real origin-private filesystem handle. It does not exercise opening a local file through the OS, the native permission prompt, external disks, unplugging a drive or real family archives. ZIP64 structure was tested with small members. No multi-gigabyte or terabyte archive was processed.

The app does not upload files, charge users, collect usage data or certify that cloud data can be deleted. Browser console results apply only to the exercised paths. The sample numbers demonstrate overlap arithmetic and are unrelated to measured performance.
