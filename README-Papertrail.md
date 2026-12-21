# Add Papertrail to website33
This update preserves the portfolio homepage and all original assets.

Copy the three files below into the existing repository (do not delete its original assets):
- index.html (replace existing)
- papertrail/index.html (new)
- functions/downloads/[file].js (new)

Commit and push to main, then let Cloudflare Pages redeploy.
Keep the existing site root as the build output directory and configure an R2
bucket binding named RELEASES in your Pages project. The new landing page lives
at /papertrail/ and links to /downloads/Papertrail-5.1.exe and
/downloads/Papertrail-5.1-Source.zip. Upload authorized release objects using
those exact filenames to the R2 bucket. Only distribute emulator model files
if you have redistribution permission. Until the bucket is configured and
objects uploaded, the download routes return 503 or 404. The website itself
works independently. No ChatGPT URLs are used.

If deploying static-only via GitHub Pages rather than Cloudflare Pages,
the included Pages Function will not run: use your own direct release URLs
in papertrail/index.html instead.
