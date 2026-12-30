# Zipstead · Google Photos Takeout space planner

**Which albums fit on your drive?** Check all your Takeout ZIPs together before unpacking them. See how much space each album actually adds, then save one copy of each distinct file with a map back to its original folders.

**[Try the live demo](https://qiqi-218.github.io/zipstead/)**　·　[Download offline HTML](https://github.com/Qiqi-218/zipstead/releases/latest/download/Zipstead.html)　·　[中文使用说明](#中文使用说明)　·　[Test results](docs/verification.md)

No account, uploads or installation. Your ZIPs stay on your device. Use desktop Chrome or Edge for folder export.

![15-second demo using sample data. A 180 GB selection contains 110 GB of distinct files. Omitting the year folder brings it down to 88 GB.](docs/walkthrough.gif)

[Watch the MP4](https://qiqi-218.github.io/zipstead/walkthrough.mp4) · [Still screenshot](docs/preview.png) · [Try two tiny test ZIPs](docs/samples/)

### Why does skipping a 92 GB folder save only 22 GB?

In the sample, 70 GB also belongs to other selected albums. Zipstead counts those files once. Click **Try 95 GB** in the web demo, then uncheck **Photos from 2025**. The selected media drops from 110 GB to 88 GB. This example uses synthetic numbers. Skipping a folder excludes files unique to it.

## Try it in a minute

1. Save **Zipstead.html** and open it in desktop Chrome or Edge. No install, login, server or network connection needed. GitHub's code viewer only displays the source.
2. To test without private photos, use [these two synthetic ZIPs](docs/samples/). They contain a renamed duplicate, a different image with the same filename, and JSON in a different part.
3. Choose or drop **all ZIPs from one Google Photos-only Takeout** at once. A new selection replaces the previous one. Check the part numbers against Google's list, especially the last part.
4. Enter the destination's free space **after** downloading the ZIPs. The table shows how much space toggling each folder would add or free. This includes that folder's JSON files. Expand a duplicate group to see its original paths.
5. Click **Verify & export** to check every supported media file and JSON in the loaded set, including unchecked folders. Inspect the updated numbers, then click **Choose folder**. A new randomly named directory is created inside the destination.

## What you get

- `media/` holds one copy per SHA-256 group in the selection. Output names start with a number and use a sanitized original stem. No EXIF changes or transcoding.
- `json/` preserves each selected JSON file separately, without guessing matches or modifying dates.
- `albums.json` maps each exported file to its selected source ZIPs and paths, sizes and SHA-256. It records folders as they appear on disk, including year folders. It cannot reconstruct cloud album IDs. Keep this private.
- **Download map** works independently of folder export. A preview map contains candidates only. A verified map records hashes. Only the final map inside the export directory includes output paths.

## Know the limits

- Preview groups by uncompressed byte length and ZIP CRC32. Verification reads the content and checks ZIP signatures before grouping by SHA-256. Selected output files are streamed a second time and checked against the first digest as they are written. There is no post-write disk readback in the product.
- Supports stored and deflated, unencrypted ZIP/ZIP64 archives. Select separate, complete ZIPs, not a split binary archive or TGZ. Only recognized media extensions and JSON are exported. See [the allowlist](src/engine.js). Unknown files are listed as skipped. Review trash, empty files and skipped items before proceeding.
- Free space is manual and decimal (1 GB = 1,000,000,000 bytes). Leave headroom for the index, filesystem allocation and temporary writes. No reduction in download size. No automatic deletion, resumable jobs or perceptual matching.
- Media bytes stream in chunks, but directory records and the map use memory proportional to file count. The reader rejects more than 500,000 supported entries, individual files above 1 TB and extreme expansion ratios. These are guardrails, not tested capacity guarantees.
- Use trusted archives. Keep originals and a second independent backup. A part-gap warning cannot prove completeness. Cancellation or disk errors may leave partial output. Check the completion message, map and a sample of media yourself. A matching digest does not prove a photo decodes correctly.
- Folder export requires [showDirectoryPicker](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker). Browsers without it can still inspect ZIPs and download a map.

## 中文使用说明

[在线试用](https://qiqi-218.github.io/zipstead/)或下载后用桌面版 Chrome 或 Edge 打开 `Zipstead.html`，右上角可切换语言。点击“试算 95 GB”或把可用空间改成 95 GB，取消第一行年份目录，观察预计占用从 110 GB 降到 88 GB。示例中的 92 GB 年份目录有 70 GB 与其他相册重合，取消后只节省 22 GB。也可以用[两份合成 ZIP](docs/samples/)测试真实读写。

实际处理时，一次选齐同一批 Google 相册 ZIP，核对缺卷提示，手动填入下载完成后目标盘的可用空间。按文件夹勾选，点击“核验并导出”，确认更新后的容量，再点“选择导出目录”。程序只在新目录写入去重后的媒体、原始 JSON 和 `albums.json` 来源索引，不修改压缩包。核验需要读取所有已加载的媒体和 JSON，大文件请耐心等待。

请给索引和磁盘开销留余量。仅处理已下载的 ZIP，不能证明云端导出完整，也不自动修复日期。请保留原件，检查完成提示并抽查导出内容。索引包含私人文件名，请勿随意公开。

## Privacy and feedback

GitHub Pages serves one HTML document with inline code. ZIP scanning, hashing and export run on the device. The app has no analytics or upload endpoint. The [reader and writer](src/engine.js) and [web demo additions](tools/pages.mjs) are available for inspection. Opening links to GitHub or fetching sample ZIPs makes a separate request. For disconnected use, download the offline HTML.

If this helped you plan a migration, star the repository to find it again. [Report a problem](https://github.com/Qiqi-218/zipstead/issues/new) with your browser, approximate ZIP count and a synthetic reproduction. Please keep personal filenames, photos, maps and logs private.

## Develop

Node.js 24 and npm. The committed build runs without Node.js.

```sh
npm ci --ignore-scripts
npm run build
npm run pages
npm test
npm run test:browser
npm run test:pages
node tests/scale.mjs
```

The browser test expects an installed Chrome. Set `BROWSER_CHANNEL=msedge` to use Edge. It runs against an isolated in-memory test origin, with the directory picker replaced by browser-private storage. Third-party license texts for zip.js and @noble/hashes are embedded in the HTML.

The Pages build adds links and a sample shortcut without changing the archive engine. Run `node tools/record.mjs` with Chrome and FFmpeg to record the walkthrough. [Why this workflow? · 30 天调研报告](docs/research.zh-CN.md)

## License

All original Zipstead code is open source under the [MIT License](LICENSE), including the offline app, Pages build, tests, sample generator, recording tools and interoperability checks. You may use, modify and redistribute the software, including commercially, with the required copyright and license notice. Dependencies retain their own licenses. The HTML includes the MIT notice and the license texts for zip.js and @noble/hashes.

Zipstead 的全部自有代码采用 [MIT 许可证](LICENSE)开源，允许商用、修改和再分发，请保留版权和许可声明。第三方依赖沿用其各自许可证。

Independent project. No affiliation with Google or LibrePhotos.
