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

## Optional LibrePhotos interoperability check

From the Zipstead root, use Python 3.14 with an independently reviewed, trusted checkout. The script imports and executes code from that checkout. It copies only the synthetic ZIPs to temporary directories, leaves automatic source deletion off and runs each import step in a fresh process.

```sh
python3.14 -I tools/check_librephotos.py /path/to/librephotos
```

This is a diagnostic for a separate project. It exits nonzero if a sidecar is missing or reads back with different bytes. It checks both layouts, original filenames, timestamped copies and reversed arrival. The original demo names have no timestamp and may be treated as separate export series. Use the timestamped results for the same-series comparison.

On [fork commit 9fb5488df](https://github.com/carlkidcrypto/librephotos/tree/9fb5488df59c60d324fa65f73b57e1220810d384), all three media payloads and four source paths survived. For the timestamped pair, three sidecar records pointed at two files. Reversing arrival changed which description survived for A. The test compares physical contents as well as record counts. It does not test the Django scanner or database. See [the upstream discussion](https://github.com/LibrePhotos/librephotos/issues/3581).
