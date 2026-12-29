# A two-part test for album-aware deduplication

Download [part 001](https://qiqi-218.github.io/zipstead/samples/takeout-demo-001.zip) and [part 002](https://qiqi-218.github.io/zipstead/samples/takeout-demo-002.zip). Keep the ZIPs intact. Choose both together in [Zipstead](https://qiqi-218.github.io/zipstead/), click **Verify & export**, then **Download map**. In desktop Chrome or Edge you can also choose a destination and inspect the files.

These synthetic ZIP64 archives contain three letter cards, four PNG entries and three JSON files. The JSON is minimal test data. The media and JSON paths are deliberately asymmetric.

|Image|In part 001|In part 002|Expected behavior|
|---|---|---|---|
|A, indigo|Photos from 2025/IMG_01.png|Kyoto/renamed.png|One media file, two source paths and two distinct sidecars|
|B, green|Photos from 2025/IMG_02.png|Only its JSON in the same logical year folder|Preserve the separate JSON even though it arrives later|
|C, red|—|Kyoto/IMG_01.png|Keep this file even though A has the same basename|

The verified map should contain **three media groups** with source counts 2, 1 and 1, plus **three original JSON files**. Deselecting the year folder leaves A and C with the Kyoto JSON. Selecting both restores the full plan.

The fixture tests source preservation. Zipstead stores JSON separately and does not decide which timestamp to apply. For an importer that writes metadata, also test stopping after 001 and resuming with 002. The duplicate A should still gain a second path, and B's late metadata should not be discarded. This is an acceptance test idea for resumable importers. Zipstead itself reads both ZIPs in one job.

Recreate the files with `node tools/samples.mjs` using the development dependencies and Google Chrome. PNG sizes may vary by browser and platform.
